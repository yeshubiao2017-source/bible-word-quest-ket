#!/usr/bin/env node
/**
 * Audit the source metadata, runtime wording, and context metadata of every
 * Cambridge A2 question variant without rewriting any curriculum content.
 */

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  parseFullSelection,
  type FullSelectionRow,
} from "../../lib/content/selection";
import { WORDS, type WordEntry } from "../../lib/content/words";

type SourceManifest = Readonly<{
  id: string;
  sha256: string;
  pageCount: number;
}>;

type SourceEntry = Readonly<{
  stableId: string;
  headwordDisplay: string;
  headwordNormalized: string;
  posRaw: string;
  posCodes: readonly string[];
  sourcePage: number;
  sourceColumn: string;
  sourceRowText: string;
}>;

type SourceMaster = Readonly<{
  source: SourceManifest;
  entries: readonly SourceEntry[];
}>;

type ContentOverride = Readonly<{
  sense: string;
  meaningZh: string;
}>;

type AuditReviewStatus =
  | "approved-source-literal-exception"
  | "applied-content-change"
  | "confirmed-no-change";

type ReviewDecision = Readonly<{
  reviewStatus: AuditReviewStatus;
  reviewConclusion: string;
}>;

type PriorityGroup = Readonly<{
  id: string;
  severity: "P0" | "P1";
  reason: string;
  reviewStatus: AuditReviewStatus;
  reviewConclusion: string;
  questionIds: readonly string[];
}>;

type PriorityFile = Readonly<{
  schemaVersion: 2;
  groups: readonly PriorityGroup[];
  questionDecisions: Readonly<Record<string, ReviewDecision>>;
}>;

type SourceLiteralException = Readonly<{
  questionId: string;
  sourceStableId: string;
  sourcePage: number;
  sourceLiteral: string;
  pedagogicalPartOfSpeech: string;
  conclusion: string;
}>;

export const SOURCE_LITERAL_EXCEPTIONS: readonly SourceLiteralException[] = [
  {
    questionId: "a2-unhappy",
    sourceStableId: "unhappy::n",
    sourcePage: 22,
    sourceLiteral: "unhappy (n)",
    pedagogicalPartOfSpeech: "adj",
    conclusion: "用户已确认：保留 sourceStableId `unhappy::n`，教学 POS 按 adjective 解释，不改写官方来源字面 POS。",
  },
];

export type AuditMatrixRow = Readonly<{
  questionId: string;
  cardId: string;
  levelId: number;
  sourceStableId: string;
  headword: string;
  sourcePage: number;
  sourceColumn: string;
  sourceRowText: string;
  sourcePartOfSpeech: string;
  stablePartOfSpeech: string | null;
  normalizedSourcePartOfSpeech: string;
  runtimePartOfSpeech: string;
  sense: string;
  meaningZh: string;
  contextSentence: string;
  contextKind: WordEntry["contextKind"];
  storyId: string;
  reference: string;
  contextContainsWord: boolean;
  hasContentOverride: boolean;
  priorityGroups: readonly string[];
  mechanicalIssues: readonly string[];
}>;

export type AuditCandidate = Readonly<{
  priority: number;
  severity: "P0" | "P1";
  status: AuditReviewStatus;
  group: string;
  groupReason: string;
  questionId: string;
  cardId: string;
  levelId: number;
  headword: string;
  sourceStableId: string;
  sourcePage: number;
  sourceColumn: string;
  sourceRowText: string;
  sourcePartOfSpeech: string;
  stablePartOfSpeech: string | null;
  runtimePartOfSpeech: string;
  sense: string;
  meaningZh: string;
  contextSentence: string;
  contextKind: WordEntry["contextKind"];
  reference: string;
  finding: string;
  recommendedNextStep: string;
}>;

export type SourceMetadataAudit = Readonly<{
  schemaVersion: 1;
  source: Readonly<{
    manifestId: string;
    expectedSha256: string;
    masterSha256: string;
    pageCount: number;
    pdfSha256: string | null;
    pdfMatchesManifest: boolean | null;
  }>;
  counts: Readonly<{
    sourceEntries: number;
    selectionRows: number;
    runtimeWords: number;
    cardIds: number;
    sourcePosNotationNormalizations: number;
    priorityCandidates: number;
    contentOverrides: number;
  }>;
  mechanicalIssues: readonly string[];
  matrix: readonly AuditMatrixRow[];
  candidates: readonly AuditCandidate[];
}>;

type RepositoryAuditOptions = Readonly<{
  cwd?: string;
  pdfPath?: string;
}>;

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function sha256(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function stablePartOfSpeech(sourceStableId: string): string | null {
  const parts = sourceStableId.split("::");
  return parts.length >= 2 && parts[1] ? parts[1] : null;
}

export function normalizeSourcePartOfSpeech(posRaw: string): string {
  const source = posRaw
    .toLocaleLowerCase("en")
    .replace(/\s+–.*$/u, "")
    .trim();
  if (source === "n pl") return "n-pl";
  if (source === "unc n") return "unc-n";
  if (source === "phr v") return "phr-v";
  if (source === "prep phr") return "prep-phr";

  const aliases = new Map<string, string>([
    ["mv", "modal-v"],
    ["av", "auxiliary-v"],
  ]);
  return source
    .replace(/[,&]/gu, " ")
    .split(/\s+/u)
    .filter(Boolean)
    .map((part) => aliases.get(part) ?? part)
    .join("+");
}

function contextContainsWord(word: WordEntry): boolean {
  return word.contextSentence
    .toLocaleLowerCase("en")
    .includes(word.word.toLocaleLowerCase("en"));
}

function contextIssues(word: WordEntry): string[] {
  const issues: string[] = [];
  if (!contextContainsWord(word)) {
    issues.push("RUNTIME_CONTEXT_MISSING_TARGET_WORD");
  }
  if (word.contextKind === "bible-story" && !word.reference.endsWith(" · simplified")) {
    issues.push("BIBLE_STORY_REFERENCE_MISMATCH");
  }
  if (
    word.contextKind === "christian-life" &&
    (
      word.storyId !== `christian-life-level-${word.levelId}` ||
      word.reference !== "Christian-life context · original"
    )
  ) {
    issues.push("CHRISTIAN_LIFE_REFERENCE_MISMATCH");
  }
  if (
    word.contextKind === "faith-life" &&
    word.reference !== "Faith-life context · original"
  ) {
    issues.push("FAITH_LIFE_REFERENCE_MISMATCH");
  }
  return issues;
}

function ensureUnique<T>(
  values: readonly T[],
  keyFor: (value: T) => string,
  code: string,
  issues: string[],
): Map<string, T> {
  const result = new Map<string, T>();
  for (const value of values) {
    const key = keyFor(value);
    if (result.has(key)) {
      issues.push(`${code}:${key}`);
    } else {
      result.set(key, value);
    }
  }
  return result;
}

function isAuditReviewStatus(value: unknown): value is AuditReviewStatus {
  return value === "approved-source-literal-exception" ||
    value === "applied-content-change" ||
    value === "confirmed-no-change";
}

function parsePriorityFile(value: unknown): PriorityFile {
  if (
    !value ||
    typeof value !== "object" ||
    !Array.isArray((value as { groups?: unknown }).groups) ||
    !(value as { questionDecisions?: unknown }).questionDecisions ||
    typeof (value as { questionDecisions?: unknown }).questionDecisions !== "object"
  ) {
    throw new Error("INVALID_AUDIT_PRIORITY_FILE");
  }
  const candidate = value as Partial<PriorityFile>;
  if (candidate.schemaVersion !== 2 || !candidate.groups || !candidate.questionDecisions) {
    throw new Error("INVALID_AUDIT_PRIORITY_SCHEMA");
  }
  for (const group of candidate.groups) {
    if (
      !group ||
      typeof group.id !== "string" ||
      (group.severity !== "P0" && group.severity !== "P1") ||
      typeof group.reason !== "string" ||
      !isAuditReviewStatus(group.reviewStatus) ||
      typeof group.reviewConclusion !== "string" ||
      !Array.isArray(group.questionIds)
    ) {
      throw new Error("INVALID_AUDIT_PRIORITY_GROUP");
    }
  }
  for (const decision of Object.values(candidate.questionDecisions)) {
    if (
      !decision ||
      !isAuditReviewStatus(decision.reviewStatus) ||
      typeof decision.reviewConclusion !== "string"
    ) {
      throw new Error("INVALID_AUDIT_PRIORITY_DECISION");
    }
  }
  return candidate as PriorityFile;
}

function assertSourceMaster(value: unknown): SourceMaster {
  if (!value || typeof value !== "object") {
    throw new Error("INVALID_PRIVATE_SOURCE_MASTER");
  }
  const candidate = value as Partial<SourceMaster>;
  if (
    !candidate.source ||
    !Array.isArray(candidate.entries) ||
    typeof candidate.source.sha256 !== "string" ||
    typeof candidate.source.id !== "string" ||
    !Number.isInteger(candidate.source.pageCount)
  ) {
    throw new Error("INVALID_PRIVATE_SOURCE_MASTER");
  }
  return candidate as SourceMaster;
}

function sourceLiteralExceptionFor(
  questionId: string,
): SourceLiteralException | undefined {
  return SOURCE_LITERAL_EXCEPTIONS.find(
    (exception) => exception.questionId === questionId,
  );
}

export function auditSourceMetadata(input: Readonly<{
  manifest: SourceManifest;
  master: SourceMaster;
  selection: readonly FullSelectionRow[];
  runtimeWords: readonly WordEntry[];
  contentOverrides: Readonly<Record<string, ContentOverride>>;
  priority: PriorityFile;
  pdfPath?: string;
}>): SourceMetadataAudit {
  const mechanicalIssues: string[] = [];
  const selectionByQuestionId = ensureUnique(
    input.selection,
    (row) => row.gameQuestionId,
    "DUPLICATE_QUESTION_ID",
    mechanicalIssues,
  );
  const selectionByStableId = ensureUnique(
    input.selection,
    (row) => row.sourceStableId,
    "DUPLICATE_SELECTION_SOURCE_ID",
    mechanicalIssues,
  );
  const sourceByStableId = ensureUnique(
    input.master.entries,
    (entry) => entry.stableId,
    "DUPLICATE_MASTER_SOURCE_ID",
    mechanicalIssues,
  );
  const runtimeByQuestionId = ensureUnique(
    input.runtimeWords,
    (word) => word.id,
    "DUPLICATE_RUNTIME_QUESTION_ID",
    mechanicalIssues,
  );
  const runtimeByStableId = ensureUnique(
    input.runtimeWords,
    (word) => word.sourceStableId,
    "DUPLICATE_RUNTIME_SOURCE_ID",
    mechanicalIssues,
  );

  if (input.master.source.sha256 !== input.manifest.sha256) {
    mechanicalIssues.push("MASTER_MANIFEST_SHA256_MISMATCH");
  }
  if (input.master.entries.length !== 1727) {
    mechanicalIssues.push(`MASTER_ENTRY_COUNT:${input.master.entries.length}`);
  }
  if (input.selection.length !== 1727) {
    mechanicalIssues.push(`SELECTION_ROW_COUNT:${input.selection.length}`);
  }
  if (input.runtimeWords.length !== 1727) {
    mechanicalIssues.push(`RUNTIME_WORD_COUNT:${input.runtimeWords.length}`);
  }
  if (new Set(input.selection.map((row) => row.gameCardId)).size !== 1722) {
    mechanicalIssues.push("SELECTION_CARD_ID_COUNT");
  }
  if (selectionByStableId.size !== sourceByStableId.size) {
    mechanicalIssues.push("SOURCE_SELECTION_CARDINALITY_MISMATCH");
  }
  if (selectionByQuestionId.size !== runtimeByQuestionId.size) {
    mechanicalIssues.push("SELECTION_RUNTIME_CARDINALITY_MISMATCH");
  }

  const priorityByQuestionId = new Map<string, PriorityGroup[]>();
  for (const group of input.priority.groups) {
    for (const questionId of group.questionIds) {
      const groups = priorityByQuestionId.get(questionId) ?? [];
      groups.push(group);
      priorityByQuestionId.set(questionId, groups);
    }
  }
  if (priorityByQuestionId.size !== 44) {
    mechanicalIssues.push(`PRIORITY_CANDIDATE_COUNT:${priorityByQuestionId.size}`);
  }
  if (input.priority.groups[0]?.questionIds[0] !== "a2-unhappy") {
    mechanicalIssues.push("UNHAPPY_MUST_REMAIN_FIRST_PRIORITY");
  }
  for (const questionId of Object.keys(input.priority.questionDecisions)) {
    if (!priorityByQuestionId.has(questionId)) {
      mechanicalIssues.push(`DECISION_QUESTION_NOT_IN_PRIORITY:${questionId}`);
    }
  }

  const matrix: AuditMatrixRow[] = [];
  for (const row of input.selection) {
    const rowIssues: string[] = [];
    const source = sourceByStableId.get(row.sourceStableId);
    const runtime = runtimeByQuestionId.get(row.gameQuestionId);
    if (!source) {
      rowIssues.push("SELECTION_SOURCE_NOT_FOUND");
    } else {
      if (source.headwordDisplay !== row.headwordDisplay) {
        rowIssues.push("SOURCE_HEADWORD_MISMATCH");
      }
      if (source.posRaw !== row.posRaw) {
        rowIssues.push("SOURCE_POS_MISMATCH");
      }
      if (source.sourcePage !== row.sourcePage) {
        rowIssues.push("SOURCE_PAGE_MISMATCH");
      }
      if (
        normalizeSourcePartOfSpeech(source.posRaw) !==
        stablePartOfSpeech(source.stableId)
      ) {
        rowIssues.push("SOURCE_STABLE_POS_MISMATCH");
      }
    }
    if (!runtime) {
      rowIssues.push("RUNTIME_QUESTION_NOT_FOUND");
    } else {
      if (runtime.cardId !== row.gameCardId) rowIssues.push("RUNTIME_CARD_ID_MISMATCH");
      if (runtime.word !== row.spokenWord) rowIssues.push("RUNTIME_WORD_MISMATCH");
      if (runtime.partOfSpeech !== row.posRaw) rowIssues.push("RUNTIME_POS_MISMATCH");
      if (runtime.sourceStableId !== row.sourceStableId) {
        rowIssues.push("RUNTIME_SOURCE_ID_MISMATCH");
      }
      rowIssues.push(...contextIssues(runtime));
    }
    if (rowIssues.length > 0) {
      mechanicalIssues.push(...rowIssues.map((issue) => `${issue}:${row.gameQuestionId}`));
    }
    matrix.push({
      questionId: row.gameQuestionId,
      cardId: row.gameCardId,
      levelId: row.levelId,
      sourceStableId: row.sourceStableId,
      headword: row.headwordDisplay,
      sourcePage: source?.sourcePage ?? row.sourcePage,
      sourceColumn: source?.sourceColumn ?? "unknown",
      sourceRowText: source?.sourceRowText ?? "",
      sourcePartOfSpeech: source?.posRaw ?? row.posRaw,
      stablePartOfSpeech: stablePartOfSpeech(row.sourceStableId),
      normalizedSourcePartOfSpeech: normalizeSourcePartOfSpeech(
        source?.posRaw ?? row.posRaw,
      ),
      runtimePartOfSpeech: runtime?.partOfSpeech ?? "",
      sense: runtime?.sense ?? "",
      meaningZh: runtime?.meaningZh ?? "",
      contextSentence: runtime?.contextSentence ?? "",
      contextKind: runtime?.contextKind ?? "faith-life",
      storyId: runtime?.storyId ?? "",
      reference: runtime?.reference ?? "",
      contextContainsWord: runtime ? contextContainsWord(runtime) : false,
      hasContentOverride: Object.hasOwn(input.contentOverrides, row.sourceStableId),
      priorityGroups: Object.freeze(
        (priorityByQuestionId.get(row.gameQuestionId) ?? []).map(({ id }) => id),
      ),
      mechanicalIssues: Object.freeze(rowIssues),
    });
  }

  for (const [sourceStableId, override] of Object.entries(input.contentOverrides)) {
    const runtime = runtimeByStableId.get(sourceStableId);
    if (!runtime) {
      mechanicalIssues.push(`OVERRIDE_SOURCE_NOT_IN_RUNTIME:${sourceStableId}`);
      continue;
    }
    if (runtime.sense !== override.sense) {
      mechanicalIssues.push(`OVERRIDE_SENSE_MISMATCH:${sourceStableId}`);
    }
    if (runtime.meaningZh !== override.meaningZh) {
      mechanicalIssues.push(`OVERRIDE_MEANING_ZH_MISMATCH:${sourceStableId}`);
    }
  }

  const matrixByQuestionId = new Map(matrix.map((row) => [row.questionId, row]));
  const candidates: AuditCandidate[] = [];
  let priority = 0;
  for (const group of input.priority.groups) {
    for (const questionId of group.questionIds) {
      priority += 1;
      const row = matrixByQuestionId.get(questionId);
      if (!row) {
        mechanicalIssues.push(`PRIORITY_QUESTION_NOT_FOUND:${questionId}`);
        continue;
      }
      const exception = sourceLiteralExceptionFor(questionId);
      const decision = input.priority.questionDecisions[questionId] ?? {
        reviewStatus: group.reviewStatus,
        reviewConclusion: group.reviewConclusion,
      };
      candidates.push({
        priority,
        severity: group.severity,
        status: decision.reviewStatus,
        group: group.id,
        groupReason: group.reason,
        questionId,
        cardId: row.cardId,
        levelId: row.levelId,
        headword: row.headword,
        sourceStableId: row.sourceStableId,
        sourcePage: row.sourcePage,
        sourceColumn: row.sourceColumn,
        sourceRowText: row.sourceRowText,
        sourcePartOfSpeech: row.sourcePartOfSpeech,
        stablePartOfSpeech: row.stablePartOfSpeech,
        runtimePartOfSpeech: row.runtimePartOfSpeech,
        sense: row.sense,
        meaningZh: row.meaningZh,
        contextSentence: row.contextSentence,
        contextKind: row.contextKind,
        reference: row.reference,
        finding: exception
          ? `官方 PDF 第 ${exception.sourcePage} 页字面为 ${exception.sourceLiteral}；教学义应按 ${exception.pedagogicalPartOfSpeech} 复核。`
          : decision.reviewStatus === "applied-content-change"
            ? "已按用户确认完成内容对齐，并复核来源、词义、中文义和运行时情境。"
            : "人工已完成来源、词义、中文义和运行时情境复核。",
        recommendedNextStep: exception?.conclusion ?? decision.reviewConclusion,
      });
    }
  }

  const pdfSha256 = input.pdfPath && existsSync(input.pdfPath)
    ? sha256(input.pdfPath)
    : null;
  if (input.pdfPath && !pdfSha256) {
    mechanicalIssues.push("OFFICIAL_PDF_NOT_FOUND");
  }
  if (pdfSha256 && pdfSha256 !== input.manifest.sha256) {
    mechanicalIssues.push("OFFICIAL_PDF_SHA256_MISMATCH");
  }

  return {
    schemaVersion: 1,
    source: {
      manifestId: input.manifest.id,
      expectedSha256: input.manifest.sha256,
      masterSha256: input.master.source.sha256,
      pageCount: input.manifest.pageCount,
      pdfSha256,
      pdfMatchesManifest: pdfSha256 === null ? null : pdfSha256 === input.manifest.sha256,
    },
    counts: {
      sourceEntries: input.master.entries.length,
      selectionRows: input.selection.length,
      runtimeWords: input.runtimeWords.length,
      cardIds: new Set(input.selection.map((row) => row.gameCardId)).size,
      sourcePosNotationNormalizations: matrix.filter(
        (row) => row.stablePartOfSpeech !== row.sourcePartOfSpeech,
      ).length,
      priorityCandidates: candidates.length,
      contentOverrides: Object.keys(input.contentOverrides).length,
    },
    mechanicalIssues: Object.freeze(mechanicalIssues),
    matrix: Object.freeze(matrix),
    candidates: Object.freeze(candidates),
  };
}

export function auditRepository(
  options: RepositoryAuditOptions = {},
): SourceMetadataAudit {
  const cwd = resolve(options.cwd ?? process.cwd());
  const manifest = readJson<SourceManifest>(
    resolve(cwd, "data/sources/cambridge-a2-2025.json"),
  );
  const master = assertSourceMaster(readJson<unknown>(
    resolve(cwd, "data/derived/private/cambridge-a2-2025-entries.json"),
  ));
  const selection = parseFullSelection(readJson<unknown>(
    resolve(cwd, "data/game/cambridge-a2-full-selection.json"),
  ));
  const contentOverrides = readJson<Record<string, ContentOverride>>(
    resolve(cwd, "data/game/cambridge-a2-content-overrides.json"),
  );
  const priority = parsePriorityFile(readJson<unknown>(
    resolve(cwd, "data/game/source-metadata-audit-priority.json"),
  ));
  return auditSourceMetadata({
    manifest,
    master,
    selection,
    runtimeWords: WORDS,
    contentOverrides,
    priority,
    ...(options.pdfPath ? { pdfPath: resolve(options.pdfPath) } : {}),
  });
}

function tabular(value: string | number | null): string {
  return String(value ?? "").replace(/[\t\r\n]+/gu, " ");
}

export function candidatesToTsv(candidates: readonly AuditCandidate[]): string {
  const fields = [
    "priority",
    "severity",
    "status",
    "group",
    "questionId",
    "cardId",
    "levelId",
    "headword",
    "sourceStableId",
    "sourcePage",
    "sourceColumn",
    "sourceRowText",
    "sourcePartOfSpeech",
    "stablePartOfSpeech",
    "runtimePartOfSpeech",
    "sense",
    "meaningZh",
    "contextSentence",
    "contextKind",
    "reference",
    "finding",
    "recommendedNextStep",
  ] as const;
  const rows = candidates.map((candidate) =>
    fields.map((field) => tabular(candidate[field])).join("\t"),
  );
  return `${fields.join("\t")}\n${rows.join("\n")}\n`;
}

function writeOutput(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, "utf8");
}

type CliOptions = Readonly<{
  check: boolean;
  privateOutput?: string;
  candidateOutput?: string;
  pdfPath?: string;
}>;

function parseArgs(args: readonly string[]): CliOptions {
  let check = false;
  let privateOutput: string | undefined;
  let candidateOutput: string | undefined;
  let pdfPath: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--check") {
      check = true;
      continue;
    }
    const value = args[index + 1];
    if (!value) throw new Error(`MISSING_VALUE:${argument}`);
    if (argument === "--private-output") privateOutput = value;
    else if (argument === "--candidate-output") candidateOutput = value;
    else if (argument === "--pdf") pdfPath = value;
    else throw new Error(`UNKNOWN_ARGUMENT:${argument}`);
    index += 1;
  }
  return { check, privateOutput, candidateOutput, pdfPath };
}

export function main(args: readonly string[]): number {
  const options = parseArgs(args);
  const audit = auditRepository({ pdfPath: options.pdfPath });
  if (options.privateOutput) {
    writeOutput(resolve(options.privateOutput), `${JSON.stringify(audit, null, 2)}\n`);
  }
  if (options.candidateOutput) {
    writeOutput(resolve(options.candidateOutput), candidatesToTsv(audit.candidates));
  }
  process.stdout.write(`${JSON.stringify({
    counts: audit.counts,
    mechanicalIssueCount: audit.mechanicalIssues.length,
    source: audit.source,
  })}\n`);
  return audit.mechanicalIssues.length === 0 ? 0 : 1;
}

const executedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (executedPath === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  }
}

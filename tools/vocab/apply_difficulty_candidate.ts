#!/usr/bin/env node
/** Apply the approved review-only difficulty candidate to the runtime course. */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { ALL_WORD_SEEDS } from "../../lib/content/word-seeds";
import type { WordSeed } from "../../lib/content/word-seeds/types";

type SelectionRow = Readonly<{
  gameCardId: string;
  gameQuestionId: string;
  posRaw: string;
  levelId: number;
  bandId: number;
  placementRepresentative: boolean;
  [key: string]: unknown;
}>;

type CandidateCard = Readonly<{
  gameCardId: string;
  gameQuestionIds: readonly string[];
  candidateLevel: number;
  candidateBand: number;
  candidatePosition: number;
}>;

type Candidate = Readonly<{
  status: string;
  checks: Readonly<Record<string, boolean>>;
  cards: readonly CandidateCard[];
}>;

const selectionPath = resolve("data/game/cambridge-a2-full-selection.json");
const candidatePath = resolve("data/derived/level-difficulty-candidate.json");

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

function requireRecord(value: unknown, error: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(error);
  }
  return value as Record<string, unknown>;
}

function requireCanonicalString(value: unknown, error: string): string {
  if (typeof value !== "string" || value.length === 0 || value !== value.trim()) {
    throw new Error(error);
  }
  return value;
}

function requireLevel(value: unknown, error: string): number {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 49) {
    throw new Error(error);
  }
  return value as number;
}

function parseCandidate(value: unknown): Candidate {
  const record = requireRecord(value, "INVALID_DIFFICULTY_CANDIDATE");
  if (record.status !== "review-only") {
    throw new Error("INVALID_DIFFICULTY_CANDIDATE_STATUS");
  }
  const checks = requireRecord(record.checks, "INVALID_DIFFICULTY_CANDIDATE_CHECKS");
  const parsedChecks = Object.fromEntries(
    Object.entries(checks).map(([name, passed]) => {
      if (passed !== true) throw new Error(`FAILED_DIFFICULTY_CANDIDATE_CHECK:${name}`);
      return [name, true] as const;
    }),
  );
  if (Object.keys(parsedChecks).length === 0) {
    throw new Error("EMPTY_DIFFICULTY_CANDIDATE_CHECKS");
  }
  if (!Object.values(parsedChecks).every((passed) => passed === true)) {
    throw new Error("FAILED_DIFFICULTY_CANDIDATE_CHECKS");
  }
  if (!Array.isArray(record.cards) || record.cards.length !== 1722) {
    throw new Error("INVALID_DIFFICULTY_CANDIDATE_CARDS");
  }
  const cards = record.cards.map((rawCard, index) => {
    const card = requireRecord(rawCard, `INVALID_DIFFICULTY_CARD:${index}`);
    const gameCardId = requireCanonicalString(
      card.gameCardId,
      `INVALID_DIFFICULTY_CARD_ID:${index}`,
    );
    if (!Array.isArray(card.gameQuestionIds) || card.gameQuestionIds.length === 0) {
      throw new Error(`INVALID_DIFFICULTY_CARD_QUESTIONS:${gameCardId}`);
    }
    const gameQuestionIds = card.gameQuestionIds.map((questionId, questionIndex) =>
      requireCanonicalString(
        questionId,
        `INVALID_DIFFICULTY_QUESTION_ID:${gameCardId}:${questionIndex}`,
      )
    );
    const candidateLevel = requireLevel(
      card.candidateLevel,
      `INVALID_DIFFICULTY_CARD_LEVEL:${gameCardId}`,
    );
    const candidateBand = Math.floor((candidateLevel - 1) / 10) + 1;
    if (card.candidateBand !== candidateBand) {
      throw new Error(`INVALID_DIFFICULTY_CARD_BAND:${gameCardId}`);
    }
    if (
      !Number.isInteger(card.candidatePosition) ||
      (card.candidatePosition as number) < 1
    ) {
      throw new Error(`INVALID_DIFFICULTY_CARD_POSITION:${gameCardId}`);
    }
    return Object.freeze({
      gameCardId,
      gameQuestionIds: Object.freeze(gameQuestionIds),
      candidateLevel,
      candidateBand,
      candidatePosition: card.candidatePosition as number,
    });
  });
  if (new Set(cards.map(({ gameCardId }) => gameCardId)).size !== cards.length) {
    throw new Error("DUPLICATE_DIFFICULTY_CARD_ID");
  }
  return Object.freeze({
    status: "review-only",
    checks: Object.freeze(parsedChecks),
    cards: Object.freeze(cards),
  });
}

function parseSelection(value: unknown): readonly SelectionRow[] {
  if (!Array.isArray(value) || value.length !== 1727) {
    throw new Error("INVALID_RUNTIME_SELECTION");
  }
  const rows = value.map((rawRow, index) => {
    const row = requireRecord(rawRow, `INVALID_RUNTIME_SELECTION_ROW:${index}`);
    return Object.freeze({
      ...row,
      gameCardId: requireCanonicalString(row.gameCardId, `INVALID_RUNTIME_CARD:${index}`),
      gameQuestionId: requireCanonicalString(row.gameQuestionId, `INVALID_RUNTIME_QUESTION:${index}`),
      posRaw: requireCanonicalString(row.posRaw, `INVALID_RUNTIME_POS:${index}`),
      levelId: requireLevel(row.levelId, `INVALID_RUNTIME_LEVEL:${index}`),
      bandId: requireLevel(row.bandId, `INVALID_RUNTIME_BAND:${index}`),
      placementRepresentative: row.placementRepresentative === true,
    }) as SelectionRow;
  });
  if (new Set(rows.map(({ gameQuestionId }) => gameQuestionId)).size !== rows.length) {
    throw new Error("DUPLICATE_RUNTIME_QUESTION");
  }
  return Object.freeze(rows);
}

function representativeQuestionIds(candidate: Candidate): ReadonlySet<string> {
  const selected = new Set<string>();
  for (let bandId = 1; bandId <= 5; bandId += 1) {
    const cards = candidate.cards
      .filter((card) => card.candidateBand === bandId)
      .sort(
        (left, right) =>
          left.candidateLevel - right.candidateLevel ||
          left.candidatePosition - right.candidatePosition ||
          left.gameCardId.localeCompare(right.gameCardId),
      );
    if (cards.length < 10) throw new Error(`PLACEMENT_BAND_TOO_SMALL:${bandId}`);
    for (let index = 0; index < 10; index += 1) {
      const position = Math.round(index * (cards.length - 1) / 9);
      const questionId = cards[position]?.gameQuestionIds[0];
      if (!questionId || selected.has(questionId)) {
        throw new Error(`INVALID_PLACEMENT_REPRESENTATIVE:${bandId}:${index}`);
      }
      selected.add(questionId);
    }
  }
  if (selected.size !== 50) throw new Error("INVALID_PLACEMENT_REPRESENTATIVE_COUNT");
  return selected;
}

function renderSelection(
  selection: readonly SelectionRow[],
  candidate: Candidate,
): string {
  const candidateByCard = new Map(
    candidate.cards.map((card) => [card.gameCardId, card]),
  );
  const representatives = representativeQuestionIds(candidate);
  const seenQuestionIds = new Set<string>();
  const updated = selection.map((row) => {
    const card = candidateByCard.get(row.gameCardId);
    if (!card || !card.gameQuestionIds.includes(row.gameQuestionId)) {
      throw new Error(`CANDIDATE_SELECTION_MISMATCH:${row.gameQuestionId}`);
    }
    seenQuestionIds.add(row.gameQuestionId);
    return {
      ...row,
      levelId: card.candidateLevel,
      bandId: card.candidateBand,
      placementRepresentative: representatives.has(row.gameQuestionId),
    };
  });
  const candidateQuestionIds = new Set(
    candidate.cards.flatMap((card) => card.gameQuestionIds),
  );
  if (
    seenQuestionIds.size !== candidateQuestionIds.size ||
    ![...seenQuestionIds].every((questionId) => candidateQuestionIds.has(questionId))
  ) {
    throw new Error("CANDIDATE_SELECTION_QUESTION_SET_MISMATCH");
  }
  return `${JSON.stringify(updated, null, 2)}\n`;
}

function seedTuple(seed: WordSeed, partOfSpeech: string): readonly unknown[] {
  return [
    seed.id,
    seed.cardId,
    seed.word,
    partOfSpeech,
    seed.sense,
    seed.meaningZh,
    seed.contextSentence,
    seed.contextKind,
    seed.storyId,
    seed.reference,
    ...(seed.storyGlosses && seed.storyGlosses.length > 0
      ? [seed.storyGlosses]
      : []),
  ];
}

function modulePath(levelId: number): string {
  return resolve(`lib/content/word-seeds/level-${String(levelId).padStart(2, "0")}.ts`);
}

function renderLevelModules(
  candidate: Candidate,
  selection: readonly SelectionRow[],
): ReadonlyMap<string, string> {
  const seedById = new Map(ALL_WORD_SEEDS.map((seed) => [seed.id, seed]));
  const selectionByQuestionId = new Map(
    selection.map((row) => [row.gameQuestionId, row]),
  );
  if (seedById.size !== 1727) throw new Error("INVALID_RUNTIME_SEEDS");
  const modules = new Map<string, string>();
  for (let levelId = 1; levelId <= 49; levelId += 1) {
    const cards = candidate.cards
      .filter((card) => card.candidateLevel === levelId)
      .sort(
        (left, right) =>
          left.candidatePosition - right.candidatePosition ||
          left.gameCardId.localeCompare(right.gameCardId),
      );
    const expectedCards = levelId <= 10
      ? 25
      : levelId <= 20
      ? 30
      : levelId <= 30
      ? 35
      : levelId <= 40
      ? 40
      : levelId <= 48
      ? 50
      : 22;
    if (cards.length !== expectedCards) {
      throw new Error(`CANDIDATE_LEVEL_CAPACITY:${levelId}:${cards.length}:${expectedCards}`);
    }
    const seeds = cards.flatMap((card) =>
      card.gameQuestionIds.map((questionId) => {
        const seed = seedById.get(questionId);
        if (!seed || seed.cardId !== card.gameCardId) {
          throw new Error(`CANDIDATE_SEED_MISMATCH:${questionId}`);
        }
        const selectionRow = selectionByQuestionId.get(questionId);
        if (!selectionRow) {
          throw new Error(`CANDIDATE_SELECTION_SEED_MISMATCH:${questionId}`);
        }
        return { seed, partOfSpeech: selectionRow.posRaw };
      })
    );
    const rows = seeds
      .map(({ seed, partOfSpeech }) =>
        `  ${JSON.stringify(seedTuple(seed, partOfSpeech))},`
      )
      .join("\n");
    const content = [
      'import { defineFullLevelSeeds } from "./define";',
      "",
      `export const LEVEL_${String(levelId).padStart(2, "0")}_SEEDS = defineFullLevelSeeds(${levelId}, ${expectedCards}, [`,
      rows,
      "] as const);",
      "",
    ].join("\n");
    modules.set(modulePath(levelId), content);
  }
  return modules;
}

function writeOrCheck(path: string, content: string, check: boolean): void {
  if (check) {
    if (readFileSync(path, "utf8") !== content) {
      throw new Error(`STALE_DIFFICULTY_RUNTIME_ARTIFACT:${path}`);
    }
    return;
  }
  writeFileSync(path, content, "utf8");
}

function main(): void {
  const check = process.argv.slice(2).includes("--check");
  if (process.argv.slice(2).some((argument) => argument !== "--check")) {
    throw new Error("USAGE:apply_difficulty_candidate.ts [--check]");
  }
  const candidate = parseCandidate(readJson(candidatePath));
  const selection = parseSelection(readJson(selectionPath));
  const nextSelection = renderSelection(selection, candidate);
  const nextModules = renderLevelModules(candidate, selection);
  writeOrCheck(selectionPath, nextSelection, check);
  for (const [path, content] of nextModules) {
    writeOrCheck(path, content, check);
  }
}

main();

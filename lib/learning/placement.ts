import type {
  LevelDefinition,
  PlacementCandidate,
} from "../content/levels";
import { BANDS, type BandDefinition } from "./bands";

export const PLACEMENT_TOTAL_QUESTIONS = 80;
export const PLACEMENT_BLOCK_QUESTIONS = 20;
export const PLACEMENT_BLOCK_COUNT = 4;
export const PLACEMENT_BAND_QUESTION_COUNTS = Object.freeze(
  [12, 12, 16, 20, 20] as const,
);
export const PLACEMENT_BLOCK_BAND_QUESTION_COUNTS = Object.freeze(
  [3, 3, 4, 5, 5] as const,
);
export const PLACEMENT_MASTERY_SCORES = Object.freeze(
  [10, 10, 13, 16, 16] as const,
);

const PLACEMENT_ANCHORS_PER_BAND = 10;
const PLACEMENT_BLOCK_BAND_ORDER = Object.freeze(
  [0, 3, 1, 4, 2, 3, 4, 0, 2, 3, 1, 4, 2, 3, 4, 0, 3, 1, 4, 2] as const,
);

export type BandScores = readonly [number, number, number, number, number];
export type BlockScores = readonly [number, number, number, number];

export type PlacementSession = Readonly<{
  version: 5;
  wordIds: readonly string[];
  index: number;
  bandScores: BandScores;
  blockScores: BlockScores;
}>;

export type PlacementSummary = Readonly<{
  version: 5;
  totalScore: number;
  bandScores: BandScores;
  blockScores: BlockScores;
  recommendedBandId: BandDefinition["id"];
  recommendedLevelId: number;
  completedAt: string;
}>;

export type PreviousPlacementSummary = Readonly<{
  version: 3;
  totalScore: number;
  bandScores: readonly [number, number, number, number, number];
  recommendedBandId: BandDefinition["id"];
  recommendedLevelId: number;
  completedAt: string;
}>;

export type LegacyPlacementSummary = Readonly<{
  totalScore: number;
  levelScores: readonly number[];
  recommendedLevelId: number;
  completedAt: string;
}>;

export type BandMasteryLabel =
  | "起步中"
  | "发展中"
  | "接近掌握"
  | "本次达到掌握线";

function isCanonicalString(value: unknown): value is string {
  return (
    typeof value === "string" && value.length > 0 && value === value.trim()
  );
}

function hasOwnValidArrayEntries(
  value: unknown,
  expectedLength: number,
  validator: (entry: unknown, index: number) => boolean,
): value is readonly unknown[] {
  if (!Array.isArray(value) || value.length !== expectedLength) return false;
  for (let index = 0; index < expectedLength; index += 1) {
    if (!Object.hasOwn(value, index) || !validator(value[index], index)) {
      return false;
    }
  }
  return true;
}

function isValidWordIds(value: unknown): value is readonly string[] {
  return (
    hasOwnValidArrayEntries(
      value,
      PLACEMENT_TOTAL_QUESTIONS,
      isCanonicalString,
    ) &&
    new Set(value).size === PLACEMENT_TOTAL_QUESTIONS
  );
}

function isDenseCanonicalStringArray(
  value: unknown,
): value is readonly string[] {
  if (!Array.isArray(value)) return false;
  for (let index = 0; index < value.length; index += 1) {
    if (!Object.hasOwn(value, index) || !isCanonicalString(value[index])) {
      return false;
    }
  }
  return true;
}

function isValidBandIndex(value: unknown): value is 0 | 1 | 2 | 3 | 4 {
  return Number.isSafeInteger(value) && (value as number) >= 0 &&
    (value as number) < BANDS.length;
}

function isValidBandScore(
  value: unknown,
  bandIndex: number,
): value is number {
  return (
    isValidBandIndex(bandIndex) &&
    Number.isSafeInteger(value) &&
    (value as number) >= 0 &&
    (value as number) <= PLACEMENT_BAND_QUESTION_COUNTS[bandIndex]
  );
}

function isValidBandScores(value: unknown): value is BandScores {
  return hasOwnValidArrayEntries(
    value,
    BANDS.length,
    (score, bandIndex) => isValidBandScore(score, bandIndex),
  );
}

function isValidBlockScore(value: unknown): value is number {
  return (
    Number.isSafeInteger(value) &&
    (value as number) >= 0 &&
    (value as number) <= PLACEMENT_BLOCK_QUESTIONS
  );
}

function isValidBlockScores(value: unknown): value is BlockScores {
  return hasOwnValidArrayEntries(
    value,
    PLACEMENT_BLOCK_COUNT,
    isValidBlockScore,
  );
}

function placementBandIndexForQuestionIndex(questionIndex: number): number {
  return PLACEMENT_BLOCK_BAND_ORDER[
    questionIndex % PLACEMENT_BLOCK_QUESTIONS
  ];
}

export function placementBandIdForQuestionIndex(
  questionIndex: number,
): BandDefinition["id"] {
  if (
    !Number.isSafeInteger(questionIndex) ||
    questionIndex < 0 ||
    questionIndex >= PLACEMENT_TOTAL_QUESTIONS
  ) {
    throw new Error("INVALID_PLACEMENT_INDEX");
  }
  return (placementBandIndexForQuestionIndex(questionIndex) +
    1) as BandDefinition["id"];
}

function answeredQuestionCounts(index: number): Readonly<{
  bandCounts: BandScores;
  blockCounts: BlockScores;
}> {
  const bandCounts = [0, 0, 0, 0, 0] as [
    number,
    number,
    number,
    number,
    number,
  ];
  const blockCounts = [0, 0, 0, 0] as [number, number, number, number];
  for (let questionIndex = 0; questionIndex < index; questionIndex += 1) {
    bandCounts[placementBandIndexForQuestionIndex(questionIndex)] += 1;
    blockCounts[Math.floor(questionIndex / PLACEMENT_BLOCK_QUESTIONS)] += 1;
  }
  return {
    bandCounts: Object.freeze(bandCounts) as BandScores,
    blockCounts: Object.freeze(blockCounts) as BlockScores,
  };
}

function hasPossibleScoreProgress(
  index: number,
  bandScores: BandScores,
  blockScores: BlockScores,
): boolean {
  const { bandCounts, blockCounts } = answeredQuestionCounts(index);
  const bandTotal = bandScores.reduce((sum, score) => sum + score, 0);
  const blockTotal = blockScores.reduce((sum, score) => sum + score, 0);
  return (
    bandTotal === blockTotal &&
    bandScores.every((score, bandIndex) => score <= bandCounts[bandIndex]!) &&
    blockScores.every(
      (score, blockIndex) => score <= blockCounts[blockIndex]!,
    )
  );
}

function freezeSession(
  wordIds: readonly string[],
  index: number,
  bandScores: BandScores,
  blockScores: BlockScores,
): PlacementSession {
  return Object.freeze({
    version: 5 as const,
    wordIds: Object.freeze([...wordIds]),
    index,
    bandScores: Object.freeze([...bandScores]) as BandScores,
    blockScores: Object.freeze([...blockScores]) as BlockScores,
  });
}

export function parsePlacementSession(value: unknown): PlacementSession | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return null;
    }
    const candidate = value as Record<string, unknown>;
    if (
      !Object.hasOwn(candidate, "wordIds") ||
      !Object.hasOwn(candidate, "index") ||
      !Object.hasOwn(candidate, "version") ||
      !Object.hasOwn(candidate, "bandScores") ||
      !Object.hasOwn(candidate, "blockScores")
    ) {
      return null;
    }
    const version = candidate.version;
    const wordIds = candidate.wordIds;
    const index = candidate.index;
    const bandScores = candidate.bandScores;
    const blockScores = candidate.blockScores;
    if (
      version !== 5 ||
      !isValidWordIds(wordIds) ||
      !Number.isSafeInteger(index) ||
      (index as number) < 0 ||
      (index as number) >= PLACEMENT_TOTAL_QUESTIONS ||
      !isValidBandScores(bandScores) ||
      !isValidBlockScores(blockScores) ||
      !hasPossibleScoreProgress(index as number, bandScores, blockScores)
    ) {
      return null;
    }
    return freezeSession(
      wordIds,
      index as number,
      bandScores,
      blockScores,
    );
  } catch {
    return null;
  }
}

export function isPlacementSessionCompatible(
  session: unknown,
  expectedWordIds: readonly string[],
): boolean {
  if (!isValidWordIds(expectedWordIds)) {
    throw new Error("INVALID_PLACEMENT_WORD_IDS");
  }
  const parsed = parsePlacementSession(session);
  if (parsed === null) return false;
  return parsed.wordIds.every(
    (wordId, index) => wordId === expectedWordIds[index],
  );
}

function validateSession(session: unknown): PlacementSession {
  const parsed = parsePlacementSession(session);
  if (parsed === null) throw new Error("INVALID_PLACEMENT_SESSION");
  return parsed;
}

function isPlacementCandidate(value: unknown): value is PlacementCandidate {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.hasOwn(value, "cardId") &&
    Object.hasOwn(value, "questionId") &&
    isCanonicalString((value as PlacementCandidate).cardId) &&
    isCanonicalString((value as PlacementCandidate).questionId)
  );
}

function isDensePlacementCandidateArray(
  value: unknown,
): value is readonly PlacementCandidate[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  for (let index = 0; index < value.length; index += 1) {
    if (!Object.hasOwn(value, index) || !isPlacementCandidate(value[index])) {
      return false;
    }
  }
  return true;
}

function validatePlacementLevels(
  levels: readonly LevelDefinition[],
): void {
  if (!Array.isArray(levels) || levels.length !== 49) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }
  const allCardIds = new Set<string>();
  const allQuestionIds = new Set<string>();
  for (let index = 0; index < levels.length; index += 1) {
    const level = levels[index];
    if (
      !level ||
      level.id !== index + 1 ||
      !isDenseCanonicalStringArray(level.wordIds) ||
      level.wordIds.length === 0 ||
      new Set(level.wordIds).size !== level.wordIds.length ||
      !isDenseCanonicalStringArray(level.placementWordIds) ||
      !isDensePlacementCandidateArray(level.placementCandidates)
    ) {
      throw new Error("INVALID_PLACEMENT_LEVELS");
    }
    const levelCardIds = new Set<string>(level.wordIds);
    const levelQuestionIds = new Set<string>();
    const candidateCardIds = new Set<string>();
    for (const candidate of level.placementCandidates) {
      if (
        !levelCardIds.has(candidate.cardId) ||
        levelQuestionIds.has(candidate.questionId) ||
        allQuestionIds.has(candidate.questionId)
      ) {
        throw new Error("INVALID_PLACEMENT_LEVELS");
      }
      levelQuestionIds.add(candidate.questionId);
      candidateCardIds.add(candidate.cardId);
      allQuestionIds.add(candidate.questionId);
    }
    if (
      candidateCardIds.size !== levelCardIds.size ||
      !level.wordIds.every((cardId: string) => candidateCardIds.has(cardId)) ||
      !level.placementWordIds.every((questionId: string) =>
        levelQuestionIds.has(questionId)
      )
    ) {
      throw new Error("INVALID_PLACEMENT_LEVELS");
    }
    for (const cardId of levelCardIds) {
      if (allCardIds.has(cardId)) {
        throw new Error("INVALID_PLACEMENT_LEVELS");
      }
      allCardIds.add(cardId);
    }
  }
}

function selectBandQuestionIds(
  levels: readonly LevelDefinition[],
  bandIndex: number,
): readonly string[] {
  if (!isValidBandIndex(bandIndex)) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }
  const levelIds = BANDS[bandIndex].levelIds;
  const questionCount = PLACEMENT_BAND_QUESTION_COUNTS[bandIndex];
  const additionCount = questionCount - PLACEMENT_ANCHORS_PER_BAND;
  const bandLevels = levelIds.map((levelId) => levels[levelId - 1]!);
  const candidates = bandLevels.flatMap((level) => level.placementCandidates);
  const anchors = bandLevels.flatMap((level) => level.placementWordIds);
  const byQuestionId = new Map(
    candidates.map((candidate, index) => [
      candidate.questionId,
      { ...candidate, index },
    ]),
  );
  const anchorCards = new Set<string>();
  for (const anchorId of anchors) {
    const candidate = byQuestionId.get(anchorId);
    if (!candidate || anchorCards.has(candidate.cardId)) {
      throw new Error("INVALID_PLACEMENT_LEVELS");
    }
    anchorCards.add(candidate.cardId);
  }
  if (
    anchors.length !== PLACEMENT_ANCHORS_PER_BAND ||
    new Set(anchors).size !== PLACEMENT_ANCHORS_PER_BAND
  ) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }

  const available: Array<PlacementCandidate & { index: number }> = [];
  const seenAvailableCards = new Set<string>();
  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index]!;
    if (
      anchorCards.has(candidate.cardId) ||
      seenAvailableCards.has(candidate.cardId)
    ) {
      continue;
    }
    seenAvailableCards.add(candidate.cardId);
    available.push({ ...candidate, index });
  }
  if (available.length < additionCount) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }

  const additions = Array.from(
    { length: additionCount },
    (_, index) =>
      available[
        Math.floor(
          ((index + 1) * available.length) /
            (additionCount + 1),
        )
      ]!,
  );
  const selected = [
    ...anchors.map((questionId) => byQuestionId.get(questionId)!),
    ...additions,
  ].sort((left, right) => left.index - right.index);
  if (
    selected.length !== questionCount ||
    new Set(selected.map(({ cardId }) => cardId)).size !==
      questionCount
  ) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }
  return Object.freeze(selected.map(({ questionId }) => questionId));
}

function distributeBandQuestionIds(
  questionIds: readonly string[],
  bandIndex: number,
): readonly (readonly string[])[] {
  if (
    !isValidBandIndex(bandIndex) ||
    questionIds.length !== PLACEMENT_BAND_QUESTION_COUNTS[bandIndex]
  ) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }
  const perBlock = PLACEMENT_BLOCK_BAND_QUESTION_COUNTS[bandIndex];
  const indexBlocks = Array.from(
    { length: PLACEMENT_BLOCK_COUNT },
    () => [] as number[],
  );
  let low = 0;
  let high = questionIds.length - 1;
  for (let pair = 0; pair < Math.floor(perBlock / 2); pair += 1) {
    for (let blockIndex = 0; blockIndex < PLACEMENT_BLOCK_COUNT; blockIndex += 1) {
      indexBlocks[blockIndex]!.push(low, high);
      low += 1;
      high -= 1;
    }
  }
  if (perBlock % 2 === 1) {
    if (high - low + 1 !== PLACEMENT_BLOCK_COUNT) {
      throw new Error("INVALID_PLACEMENT_LEVELS");
    }
    for (let blockIndex = 0; blockIndex < PLACEMENT_BLOCK_COUNT; blockIndex += 1) {
      const offset = bandIndex % 2 === 0
        ? blockIndex
        : PLACEMENT_BLOCK_COUNT - 1 - blockIndex;
      indexBlocks[blockIndex]!.push(low + offset);
    }
    low += PLACEMENT_BLOCK_COUNT;
  }
  if (low !== high + 1) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }
  return Object.freeze(
    indexBlocks.map((indices) =>
      Object.freeze(
        indices
          .sort((left, right) => left - right)
          .map((index) => questionIds[index]!),
      )
    ),
  );
}

export function buildPlacementWordIds(
  levels: readonly LevelDefinition[],
): readonly string[] {
  validatePlacementLevels(levels);
  const bandQuestionIds = BANDS.map((_, bandIndex) =>
    selectBandQuestionIds(levels, bandIndex)
  );
  const distributed = bandQuestionIds.map((questionIds, bandIndex) =>
    distributeBandQuestionIds(questionIds, bandIndex)
  );
  const wordIds: string[] = [];
  for (let blockIndex = 0; blockIndex < PLACEMENT_BLOCK_COUNT; blockIndex += 1) {
    const cursors = [0, 0, 0, 0, 0];
    for (const bandIndex of PLACEMENT_BLOCK_BAND_ORDER) {
      const questionId = distributed[bandIndex]![blockIndex]![cursors[bandIndex]!];
      if (!questionId) throw new Error("INVALID_PLACEMENT_LEVELS");
      wordIds.push(questionId);
      cursors[bandIndex] += 1;
    }
    if (
      !cursors.every(
        (count, bandIndex) =>
          count === PLACEMENT_BLOCK_BAND_QUESTION_COUNTS[bandIndex],
      )
    ) {
      throw new Error("INVALID_PLACEMENT_LEVELS");
    }
  }
  if (
    wordIds.length !== PLACEMENT_TOTAL_QUESTIONS ||
    new Set(wordIds).size !== PLACEMENT_TOTAL_QUESTIONS
  ) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }
  return Object.freeze(wordIds);
}

export function startPlacement(
  levels: readonly LevelDefinition[],
): PlacementSession {
  return freezeSession(
    buildPlacementWordIds(levels),
    0,
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0],
  );
}

export function currentPlacementWordId(session: PlacementSession): string {
  const validated = validateSession(session);
  return validated.wordIds[validated.index]!;
}

function bandIndexFromId(bandId: unknown): 0 | 1 | 2 | 3 | 4 {
  if (
    !Number.isSafeInteger(bandId) ||
    (bandId as number) < 1 ||
    (bandId as number) > BANDS.length
  ) {
    throw new Error("INVALID_PLACEMENT_BAND");
  }
  const bandIndex = (bandId as number) - 1;
  if (!isValidBandIndex(bandIndex)) {
    throw new Error("INVALID_PLACEMENT_BAND");
  }
  return bandIndex;
}

export function bandMasteryLabel(
  score: number,
  bandId: BandDefinition["id"],
): BandMasteryLabel {
  const bandIndex = bandIndexFromId(bandId);
  if (!isValidBandScore(score, bandIndex)) {
    throw new Error("INVALID_BAND_SCORE");
  }
  const questionCount = PLACEMENT_BAND_QUESTION_COUNTS[bandIndex];
  const masteryScore = PLACEMENT_MASTERY_SCORES[bandIndex];
  if (score <= Math.floor(questionCount * 0.4)) return "起步中";
  if (score < masteryScore - 1) return "发展中";
  if (score === masteryScore - 1) return "接近掌握";
  return "本次达到掌握线";
}

export function masteredPlacementBandCount(
  bandScores: readonly number[],
): number {
  if (!isValidBandScores(bandScores)) {
    throw new Error("INVALID_BAND_SCORES");
  }
  let mastered = 0;
  for (let bandIndex = 0; bandIndex < bandScores.length; bandIndex += 1) {
    if (bandScores[bandIndex]! < PLACEMENT_MASTERY_SCORES[bandIndex]) {
      break;
    }
    mastered += 1;
  }
  return mastered;
}

export function placementPercent(totalScore: number): number {
  if (
    !Number.isSafeInteger(totalScore) ||
    totalScore < 0 ||
    totalScore > PLACEMENT_TOTAL_QUESTIONS
  ) {
    throw new Error("INVALID_PLACEMENT_SCORE");
  }
  return Math.round((totalScore / PLACEMENT_TOTAL_QUESTIONS) * 100);
}

export function isPlacementBreakIndex(index: number): boolean {
  return (
    Number.isSafeInteger(index) &&
    index > 0 &&
    index < PLACEMENT_TOTAL_QUESTIONS &&
    index % PLACEMENT_BLOCK_QUESTIONS === 0
  );
}

export function hasPlacementFatigueFlag(
  blockScores: readonly number[],
): boolean {
  if (!isValidBlockScores(blockScores)) {
    throw new Error("INVALID_BLOCK_SCORES");
  }
  const firstHalf = blockScores[0] + blockScores[1];
  const secondHalf = blockScores[2] + blockScores[3];
  return firstHalf - secondHalf >= 8;
}

export function recommendPlacement(
  bandScores: readonly number[],
): Readonly<{
  recommendedBandId: BandDefinition["id"];
  recommendedLevelId: number;
}> {
  if (!isValidBandScores(bandScores)) {
    throw new Error("INVALID_BAND_SCORES");
  }
  for (let index = 0; index < bandScores.length; index += 1) {
    const score = bandScores[index]!;
    const masteryScore = PLACEMENT_MASTERY_SCORES[index]!;
    if (score < masteryScore) {
      const recommendedBandId = (index + 1) as BandDefinition["id"];
      const firstLevelId = BANDS[index]!.levelIds[0]!;
      const foundationMaximum = Math.floor(
        PLACEMENT_BAND_QUESTION_COUNTS[index]! * 0.4,
      );
      const anchorOffset = score === masteryScore - 1
        ? 6
        : score > foundationMaximum
        ? 3
        : 0;
      return Object.freeze({
        recommendedBandId,
        recommendedLevelId: firstLevelId + anchorOffset,
      });
    }
  }
  return Object.freeze({ recommendedBandId: 5, recommendedLevelId: 41 });
}

export function advancePlacement(
  session: PlacementSession,
  correct: boolean,
):
  | Readonly<{ done: false; session: PlacementSession }>
  | Readonly<{
      done: true;
      bandScores: BandScores;
      blockScores: BlockScores;
      recommendedBandId: BandDefinition["id"];
      recommendedLevelId: number;
    }> {
  const validated = validateSession(session);
  if (typeof correct !== "boolean") {
    throw new Error("INVALID_PLACEMENT_ANSWER");
  }

  const bandScores = [...validated.bandScores] as [
    number,
    number,
    number,
    number,
    number,
  ];
  const blockScores = [...validated.blockScores] as [
    number,
    number,
    number,
    number,
  ];
  if (correct) {
    const bandIndex = placementBandIndexForQuestionIndex(validated.index);
    const blockIndex = Math.floor(
      validated.index / PLACEMENT_BLOCK_QUESTIONS,
    );
    bandScores[bandIndex] += 1;
    blockScores[blockIndex] += 1;
  }
  const frozenBandScores = Object.freeze(bandScores) as BandScores;
  const frozenBlockScores = Object.freeze(blockScores) as BlockScores;
  if (validated.index === validated.wordIds.length - 1) {
    const recommendation = recommendPlacement(frozenBandScores);
    return Object.freeze({
      done: true as const,
      bandScores: frozenBandScores,
      blockScores: frozenBlockScores,
      ...recommendation,
    });
  }
  return Object.freeze({
    done: false as const,
    session: freezeSession(
      validated.wordIds,
      validated.index + 1,
      frozenBandScores,
      frozenBlockScores,
    ),
  });
}

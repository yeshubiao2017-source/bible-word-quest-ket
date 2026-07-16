import type { LevelDefinition } from "../content/levels";
import { BANDS, type BandDefinition } from "./bands";

export type BandScores = readonly [number, number, number, number, number];

export type PlacementSession = Readonly<{
  version: 2;
  wordIds: readonly string[];
  index: number;
  bandScores: BandScores;
}>;

export type PlacementSummary = Readonly<{
  version: 2;
  totalScore: number;
  bandScores: BandScores;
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

function isCanonicalString(value: unknown): value is string {
  return (
    typeof value === "string" && value.length > 0 && value === value.trim()
  );
}

function hasOwnValidArrayEntries(
  value: unknown,
  expectedLength: number,
  validator: (entry: unknown) => boolean,
): value is readonly unknown[] {
  if (!Array.isArray(value) || value.length !== expectedLength) return false;
  for (let index = 0; index < expectedLength; index += 1) {
    if (!Object.hasOwn(value, index) || !validator(value[index])) return false;
  }
  return true;
}

function isValidWordIds(value: unknown): value is readonly string[] {
  return (
    hasOwnValidArrayEntries(value, 50, isCanonicalString) &&
    new Set(value).size === 50
  );
}

function isDenseCanonicalStringArray(value: unknown): value is readonly string[] {
  if (!Array.isArray(value)) return false;
  for (let index = 0; index < value.length; index += 1) {
    if (!Object.hasOwn(value, index) || !isCanonicalString(value[index])) {
      return false;
    }
  }
  return true;
}

function isValidScores(value: unknown): value is BandScores {
  return hasOwnValidArrayEntries(
    value,
    5,
    (score) =>
      Number.isSafeInteger(score) &&
      (score as number) >= 0 &&
      (score as number) <= 10,
  );
}

function hasPossibleScoreProgress(
  index: number,
  bandScores: BandScores,
): boolean {
  return bandScores.every((score, bandIndex) => {
    const completedInBand = Math.min(
      10,
      Math.max(0, index - bandIndex * 10),
    );
    return score <= completedInBand;
  });
}

function freezeSession(
  wordIds: readonly string[],
  index: number,
  bandScores: BandScores,
): PlacementSession {
  return Object.freeze({
    version: 2 as const,
    wordIds: Object.freeze([...wordIds]),
    index,
    bandScores: Object.freeze([...bandScores]) as BandScores,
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
      !Object.hasOwn(candidate, "bandScores")
    ) {
      return null;
    }
    const version = candidate.version;
    const wordIds = candidate.wordIds;
    const index = candidate.index;
    const bandScores = candidate.bandScores;
    if (
      version !== 2 ||
      !isValidWordIds(wordIds) ||
      !Number.isSafeInteger(index) ||
      (index as number) < 0 ||
      (index as number) >= 50 ||
      !isValidScores(bandScores) ||
      !hasPossibleScoreProgress(index as number, bandScores)
    ) {
      return null;
    }
    return freezeSession(wordIds, index as number, bandScores);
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

export function buildPlacementWordIds(
  levels: readonly LevelDefinition[],
): readonly string[] {
  if (!Array.isArray(levels) || levels.length !== 49) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }
  const wordIds: string[] = [];
  for (let index = 0; index < levels.length; index += 1) {
    const level = levels[index];
    if (
      !level ||
      level.id !== index + 1 ||
      !Array.isArray(level.wordIds) ||
      level.wordIds.length === 0 ||
      !isDenseCanonicalStringArray(level.wordIds) ||
      new Set(level.wordIds).size !== level.wordIds.length ||
      !isDenseCanonicalStringArray(level.placementWordIds)
    ) {
      throw new Error("INVALID_PLACEMENT_LEVELS");
    }
    wordIds.push(...level.placementWordIds);
  }
  const bandWordCounts = BANDS.map(({ levelIds }) =>
    levelIds.reduce(
      (count, levelId) => count + levels[levelId - 1]!.placementWordIds.length,
      0,
    ),
  );
  if (
    bandWordCounts.some((count) => count !== 10) ||
    wordIds.length !== 50 ||
    new Set(wordIds).size !== 50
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
  );
}

export function currentPlacementWordId(session: PlacementSession): string {
  const validated = validateSession(session);
  return validated.wordIds[validated.index]!;
}

export function recommendPlacement(
  bandScores: readonly number[],
): Readonly<{
  recommendedBandId: BandDefinition["id"];
  recommendedLevelId: number;
}> {
  if (!isValidScores(bandScores)) {
    throw new Error("INVALID_BAND_SCORES");
  }
  for (let index = 0; index < bandScores.length; index += 1) {
    const score = bandScores[index]!;
    if (score < 8) {
      const recommendedBandId = (index + 1) as BandDefinition["id"];
      const firstLevelId = BANDS[index]!.levelIds[0]!;
      const anchorOffset = score >= 7 ? 6 : score >= 4 ? 3 : 0;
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
      recommendedBandId: BandDefinition["id"];
      recommendedLevelId: number;
    }> {
  const validated = validateSession(session);
  if (typeof correct !== "boolean") {
    throw new Error("INVALID_PLACEMENT_ANSWER");
  }

  const scores = [...validated.bandScores] as [number, number, number, number, number];
  if (correct) {
    const bandIndex = Math.floor(validated.index / 10);
    scores[bandIndex] = scores[bandIndex]! + 1;
  }
  const frozenScores = Object.freeze(scores) as BandScores;
  if (validated.index === validated.wordIds.length - 1) {
    const recommendation = recommendPlacement(frozenScores);
    return Object.freeze({
      done: true as const,
      bandScores: frozenScores,
      ...recommendation,
    });
  }
  return Object.freeze({
    done: false as const,
    session: freezeSession(
      validated.wordIds,
      validated.index + 1,
      frozenScores,
    ),
  });
}

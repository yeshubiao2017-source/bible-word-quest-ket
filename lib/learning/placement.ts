import type { LevelDefinition } from "../content/levels";

export type PlacementSession = Readonly<{
  wordIds: readonly string[];
  index: number;
  levelScores: readonly number[];
}>;

export type PlacementSummary = Readonly<{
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

function isValidScores(value: unknown): value is readonly number[] {
  return hasOwnValidArrayEntries(
    value,
    10,
    (score) =>
      Number.isSafeInteger(score) &&
      (score as number) >= 0 &&
      (score as number) <= 5,
  );
}

function hasPossibleScoreProgress(
  index: number,
  levelScores: readonly number[],
): boolean {
  return levelScores.every((score, levelIndex) => {
    const completedInLevel = Math.min(
      5,
      Math.max(0, index - levelIndex * 5),
    );
    return score <= completedInLevel;
  });
}

function freezeSession(
  wordIds: readonly string[],
  index: number,
  levelScores: readonly number[],
): PlacementSession {
  return Object.freeze({
    wordIds: Object.freeze([...wordIds]),
    index,
    levelScores: Object.freeze([...levelScores]),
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
      !Object.hasOwn(candidate, "levelScores")
    ) {
      return null;
    }
    const wordIds = candidate.wordIds;
    const index = candidate.index;
    const levelScores = candidate.levelScores;
    if (
      !isValidWordIds(wordIds) ||
      !Number.isSafeInteger(index) ||
      (index as number) < 0 ||
      (index as number) >= 50 ||
      !isValidScores(levelScores) ||
      !hasPossibleScoreProgress(index as number, levelScores)
    ) {
      return null;
    }
    return freezeSession(wordIds, index as number, levelScores);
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
  if (!Array.isArray(levels) || levels.length !== 10) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }
  const wordIds: string[] = [];
  for (let index = 0; index < levels.length; index += 1) {
    const level = levels[index];
    if (
      !level ||
      level.id !== index + 1 ||
      !hasOwnValidArrayEntries(level.wordIds, 25, isCanonicalString) ||
      !hasOwnValidArrayEntries(level.placementWordIds, 5, isCanonicalString) ||
      !level.placementWordIds.every((wordId: string) => level.wordIds.includes(wordId))
    ) {
      throw new Error("INVALID_PLACEMENT_LEVELS");
    }
    wordIds.push(...level.placementWordIds);
  }
  if (new Set(wordIds).size !== 50) {
    throw new Error("INVALID_PLACEMENT_LEVELS");
  }
  return Object.freeze(wordIds);
}

export function startPlacement(
  levels: readonly LevelDefinition[],
): PlacementSession {
  return freezeSession(buildPlacementWordIds(levels), 0, Array(10).fill(0));
}

export function currentPlacementWordId(session: PlacementSession): string {
  const validated = validateSession(session);
  return validated.wordIds[validated.index]!;
}

export function recommendLevel(levelScores: readonly number[]): number {
  if (!isValidScores(levelScores)) {
    throw new Error("INVALID_LEVEL_SCORES");
  }
  for (let index = 0; index < levelScores.length - 1; index += 1) {
    if (levelScores[index]! < 4 && levelScores[index + 1]! < 4) {
      return index + 1;
    }
  }
  return 10;
}

export function advancePlacement(
  session: PlacementSession,
  correct: boolean,
):
  | Readonly<{ done: false; session: PlacementSession }>
  | Readonly<{
      done: true;
      levelScores: readonly number[];
      recommendedLevelId: number;
    }> {
  const validated = validateSession(session);
  if (typeof correct !== "boolean") {
    throw new Error("INVALID_PLACEMENT_ANSWER");
  }

  const scores = [...validated.levelScores];
  if (correct) {
    const levelIndex = Math.floor(validated.index / 5);
    scores[levelIndex] = scores[levelIndex]! + 1;
  }
  const frozenScores = Object.freeze(scores);
  if (validated.index === validated.wordIds.length - 1) {
    return Object.freeze({
      done: true as const,
      levelScores: frozenScores,
      recommendedLevelId: recommendLevel(frozenScores),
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

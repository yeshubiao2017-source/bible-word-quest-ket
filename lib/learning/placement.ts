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

function isValidScores(value: unknown): value is readonly number[] {
  return (
    Array.isArray(value) &&
    value.length === 10 &&
    value.every(
      (score) => Number.isSafeInteger(score) && score >= 0 && score <= 5,
    )
  );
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

function validateSession(session: unknown): PlacementSession {
  if (typeof session !== "object" || session === null) {
    throw new Error("INVALID_PLACEMENT_SESSION");
  }
  const candidate = session as Partial<PlacementSession>;
  if (
    !Array.isArray(candidate.wordIds) ||
    candidate.wordIds.length !== 50 ||
    !candidate.wordIds.every(isCanonicalString) ||
    new Set(candidate.wordIds).size !== 50 ||
    !Number.isSafeInteger(candidate.index) ||
    (candidate.index as number) < 0 ||
    (candidate.index as number) >= 50 ||
    !isValidScores(candidate.levelScores)
  ) {
    throw new Error("INVALID_PLACEMENT_SESSION");
  }
  return candidate as PlacementSession;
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
      !Array.isArray(level.wordIds) ||
      level.wordIds.length !== 5 ||
      !level.wordIds.every(isCanonicalString)
    ) {
      throw new Error("INVALID_PLACEMENT_LEVELS");
    }
    wordIds.push(...level.wordIds);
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

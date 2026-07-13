import assert from "node:assert/strict";
import test from "node:test";
import type { PlacementSession } from "../lib/learning/placement";

const loadPlacement = async () => {
  const levels = await import("../lib/content/levels");
  const placement = await import("../lib/learning/placement");
  return { ...levels, ...placement };
};

const hasMessage = (expected: string) => (error: unknown): boolean =>
  error instanceof Error && error.message === expected;

test("placement uses all fifty words once and scores each level", async () => {
  const {
    LEVELS,
    advancePlacement,
    buildPlacementWordIds,
    currentPlacementWordId,
    startPlacement,
  } = await loadPlacement();

  const ids = buildPlacementWordIds(LEVELS);
  assert.equal(ids.length, 50);
  assert.equal(new Set(ids).size, 50);
  assert.deepEqual(ids.slice(0, 5), LEVELS[0].wordIds);
  assert.deepEqual(ids.slice(45), LEVELS[9].wordIds);
  assert.ok(Object.isFrozen(ids));

  let session: PlacementSession = startPlacement(LEVELS);
  assert.deepEqual(session, {
    wordIds: ids,
    index: 0,
    levelScores: Array(10).fill(0),
  });
  assert.ok(Object.isFrozen(session));
  assert.ok(Object.isFrozen(session.levelScores));
  assert.equal(currentPlacementWordId(session), ids[0]);

  const answers = Array.from({ length: 50 }, (_, index) => index % 5 !== 4);
  let completed:
    | Readonly<{ levelScores: readonly number[]; recommendedLevelId: number }>
    | undefined;
  for (const answer of answers) {
    const snapshot: PlacementSession = structuredClone(session);
    const advanced = advancePlacement(session, answer);
    assert.deepEqual(session, snapshot);
    if (advanced.done) {
      completed = advanced;
    } else {
      session = advanced.session;
    }
  }

  assert.deepEqual(completed, {
    done: true,
    levelScores: Array(10).fill(4),
    recommendedLevelId: 10,
  });
});

test("recommendation finds sustained weakness and ignores isolated dips", async () => {
  const { recommendLevel } = await loadPlacement();

  assert.equal(recommendLevel([0, 0, 5, 5, 5, 5, 5, 5, 5, 5]), 1);
  assert.equal(recommendLevel([5, 5, 3, 2, 5, 5, 5, 5, 5, 5]), 3);
  assert.equal(recommendLevel([5, 3, 5, 5, 5, 5, 5, 5, 5, 5]), 10);
  assert.equal(recommendLevel([5, 5, 5, 5, 5, 5, 5, 5, 5, 2]), 10);
  assert.equal(recommendLevel(Array(10).fill(5)), 10);
});

test("placement rejects malformed runtime state", async () => {
  const {
    LEVELS,
    advancePlacement,
    currentPlacementWordId,
    recommendLevel,
    startPlacement,
  } = await loadPlacement();
  const session = startPlacement(LEVELS);

  assert.throws(
    () => recommendLevel([5, 5]),
    hasMessage("INVALID_LEVEL_SCORES"),
  );
  assert.throws(
    () => recommendLevel([5, 5, 5, 5, 5, 5, 5, 5, 5, 6]),
    hasMessage("INVALID_LEVEL_SCORES"),
  );
  assert.throws(
    () => advancePlacement(session, "yes" as never),
    hasMessage("INVALID_PLACEMENT_ANSWER"),
  );
  assert.throws(
    () =>
      currentPlacementWordId({
        ...session,
        index: 50,
      }),
    hasMessage("INVALID_PLACEMENT_SESSION"),
  );
});

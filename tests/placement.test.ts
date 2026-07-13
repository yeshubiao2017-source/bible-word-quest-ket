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

function placementSessionFixture(prefix = "word") {
  return {
    wordIds: Array.from(
      { length: 50 },
      (_, index) => `${prefix}-${index + 1}`,
    ),
    index: 17,
    levelScores: [5, 4, 3, 2, 0, 0, 0, 0, 0, 0],
  };
}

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
  assert.deepEqual(ids.slice(0, 5), LEVELS[0].placementWordIds);
  assert.deepEqual(ids.slice(45), LEVELS[9].placementWordIds);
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

test("placement session parser returns an isolated frozen copy", async () => {
  const { parsePlacementSession } = await loadPlacement();
  const input = placementSessionFixture();
  const expected = structuredClone(input);

  const parsed = parsePlacementSession(input);

  assert.deepEqual(parsed, expected);
  assert.notStrictEqual(parsed, input);
  assert.notStrictEqual(parsed?.wordIds, input.wordIds);
  assert.notStrictEqual(parsed?.levelScores, input.levelScores);
  assert.ok(Object.isFrozen(parsed));
  assert.ok(Object.isFrozen(parsed?.wordIds));
  assert.ok(Object.isFrozen(parsed?.levelScores));

  input.index = 49;
  input.wordIds[0] = "mutated-word";
  input.levelScores[0] = 0;
  assert.deepEqual(parsed, expected);
  assert.equal(parsePlacementSession(null), null);
});

test("placement session parser reads each field once", async () => {
  const { parsePlacementSession } = await loadPlacement();
  const snapshot = placementSessionFixture();
  const reads = { wordIds: 0, index: 0, levelScores: 0 };
  const session = Object.defineProperties({}, {
    wordIds: {
      get() {
        reads.wordIds += 1;
        return reads.wordIds === 1 ? snapshot.wordIds : [];
      },
    },
    index: {
      get() {
        reads.index += 1;
        return reads.index === 1 ? snapshot.index : 50;
      },
    },
    levelScores: {
      get() {
        reads.levelScores += 1;
        return reads.levelScores === 1 ? snapshot.levelScores : [6];
      },
    },
  });

  assert.deepEqual(parsePlacementSession(session), snapshot);
  assert.deepEqual(reads, { wordIds: 1, index: 1, levelScores: 1 });
});

test("placement session parser rejects malformed and inherited fields", async () => {
  const { parsePlacementSession } = await loadPlacement();
  const valid = placementSessionFixture();
  const duplicateWordIds = [...valid.wordIds];
  duplicateWordIds[49] = duplicateWordIds[0]!;
  const sparseWordIds = [...valid.wordIds];
  delete sparseWordIds[0];
  const inheritedWordIds = [...valid.wordIds];
  delete inheritedWordIds[0];
  const inheritedWordIdsPrototype = Object.create(Array.prototype) as {
    0: string;
  };
  inheritedWordIdsPrototype[0] = valid.wordIds[0]!;
  Object.setPrototypeOf(inheritedWordIds, inheritedWordIdsPrototype);
  const sparseScores = [...valid.levelScores];
  delete sparseScores[0];
  const inheritedSession = Object.create(valid) as unknown;
  const inheritedIndex = Object.assign(Object.create({ index: valid.index }), {
    wordIds: valid.wordIds,
    levelScores: valid.levelScores,
  }) as unknown;
  const malformed: ReadonlyArray<readonly [string, unknown]> = [
    ["undefined", undefined],
    ["primitive", "session"],
    ["array", []],
    ["missing index", { wordIds: valid.wordIds, levelScores: valid.levelScores }],
    ["inherited session", inheritedSession],
    ["inherited index", inheritedIndex],
    ["forty-nine words", { ...valid, wordIds: valid.wordIds.slice(0, 49) }],
    ["duplicate words", { ...valid, wordIds: duplicateWordIds }],
    ["sparse words", { ...valid, wordIds: sparseWordIds }],
    ["inherited word", { ...valid, wordIds: inheritedWordIds }],
    [
      "non-canonical word",
      { ...valid, wordIds: [" word-1 ", ...valid.wordIds.slice(1)] },
    ],
    ["negative index", { ...valid, index: -1 }],
    ["index at fifty", { ...valid, index: 50 }],
    ["fractional index", { ...valid, index: 1.5 }],
    ["nine scores", { ...valid, levelScores: valid.levelScores.slice(0, 9) }],
    ["sparse scores", { ...valid, levelScores: sparseScores }],
    ["negative score", { ...valid, levelScores: [-1, ...valid.levelScores.slice(1)] }],
    ["score above five", { ...valid, levelScores: [6, ...valid.levelScores.slice(1)] }],
    ["fractional score", { ...valid, levelScores: [0.5, ...valid.levelScores.slice(1)] }],
    ["score before any answer", { ...valid, index: 0, levelScores: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0] }],
    ["score in unopened level", { ...valid, index: 5, levelScores: [5, 1, 0, 0, 0, 0, 0, 0, 0, 0] }],
    ["score above answered count", { ...valid, index: 7, levelScores: [5, 3, 0, 0, 0, 0, 0, 0, 0, 0] }],
  ];

  for (const [name, value] of malformed) {
    assert.equal(parsePlacementSession(value), null, name);
  }
});

test("placement session compatibility requires the exact ordered word set", async () => {
  const { isPlacementSessionCompatible } = await loadPlacement();
  const session = placementSessionFixture();
  const reordered = [...session.wordIds];
  [reordered[0], reordered[1]] = [reordered[1]!, reordered[0]!];

  assert.equal(
    isPlacementSessionCompatible(session, [...session.wordIds]),
    true,
  );
  assert.equal(isPlacementSessionCompatible(session, reordered), false);
  assert.equal(
    isPlacementSessionCompatible(session, placementSessionFixture("old").wordIds),
    false,
  );
  assert.equal(
    isPlacementSessionCompatible({ ...session, index: 50 }, session.wordIds),
    false,
  );
});

test("placement session compatibility rejects malformed expected word ids", async () => {
  const { isPlacementSessionCompatible } = await loadPlacement();
  const session = placementSessionFixture();
  const duplicateWordIds = [...session.wordIds];
  duplicateWordIds[49] = duplicateWordIds[0]!;
  const sparseWordIds = [...session.wordIds];
  delete sparseWordIds[0];
  const malformedExpectedWordIds: ReadonlyArray<readonly [string, unknown]> = [
    ["null", null],
    ["forty-nine words", session.wordIds.slice(0, 49)],
    ["duplicate words", duplicateWordIds],
    ["sparse words", sparseWordIds],
    ["non-canonical word", [" word-1 ", ...session.wordIds.slice(1)]],
  ];

  for (const [name, expectedWordIds] of malformedExpectedWordIds) {
    assert.throws(
      () =>
        isPlacementSessionCompatible(
          session,
          expectedWordIds as readonly string[],
        ),
      hasMessage("INVALID_PLACEMENT_WORD_IDS"),
      name,
    );
  }
});

test("placement session compatibility validates expected word ids first", async () => {
  const { isPlacementSessionCompatible } = await loadPlacement();

  assert.throws(
    () => isPlacementSessionCompatible(null, []),
    hasMessage("INVALID_PLACEMENT_WORD_IDS"),
  );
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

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
    version: 3,
    wordIds: Array.from(
      { length: 50 },
      (_, index) => `${prefix}-${index + 1}`,
    ),
    index: 17,
    bandScores: [8, 4, 0, 0, 0],
  };
}

test("placement uses ten unique questions from each band and scores five bands", async () => {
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
  assert.deepEqual(ids.slice(0, 10), LEVELS.slice(0, 10).flatMap(({ placementWordIds }) => placementWordIds));
  assert.deepEqual(ids.slice(40), LEVELS.slice(40).flatMap(({ placementWordIds }) => placementWordIds));
  assert.ok(Object.isFrozen(ids));

  const { WORDS } = await import("../lib/content/words");
  const wordsById = new Map(WORDS.map((word) => [word.id, word]));
  for (const id of ids) {
    const word = wordsById.get(id);
    assert.ok(word, id);
    assert.doesNotMatch(
      word.contextSentence,
      /^(?:In a family story|Mia used “)/,
      `${id} must use a real context sentence`,
    );
    assert.ok(
      word.contextSentence.toLocaleLowerCase("en").includes(
        word.word.toLocaleLowerCase("en"),
      ),
      `${id} context must contain ${word.word}`,
    );
  }

  let session: PlacementSession = startPlacement(LEVELS);
  assert.deepEqual(session, {
    version: 3,
    wordIds: ids,
    index: 0,
    bandScores: Array(5).fill(0),
  });
  assert.ok(Object.isFrozen(session));
  assert.ok(Object.isFrozen(session.bandScores));
  assert.equal(currentPlacementWordId(session), ids[0]);

  const answers = Array.from({ length: 50 }, (_, index) => index % 10 < 8);
  let completed:
    | Readonly<{ bandScores: readonly number[]; recommendedBandId: number; recommendedLevelId: number }>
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
    bandScores: Array(5).fill(8),
    recommendedBandId: 5,
    recommendedLevelId: 41,
  });
});

test("recommendation uses the first weak band and its first, fourth, or seventh level", async () => {
  const { recommendPlacement } = await loadPlacement();

  assert.deepEqual(recommendPlacement([0, 10, 10, 10, 10]), { recommendedBandId: 1, recommendedLevelId: 1 });
  assert.deepEqual(recommendPlacement([4, 10, 10, 10, 10]), { recommendedBandId: 1, recommendedLevelId: 4 });
  assert.deepEqual(recommendPlacement([7, 10, 10, 10, 10]), { recommendedBandId: 1, recommendedLevelId: 7 });
  assert.deepEqual(recommendPlacement([8, 0, 10, 10, 10]), { recommendedBandId: 2, recommendedLevelId: 11 });
  assert.deepEqual(recommendPlacement([8, 8, 8, 8, 7]), { recommendedBandId: 5, recommendedLevelId: 47 });
  assert.deepEqual(recommendPlacement([10, 9, 8, 8, 8]), { recommendedBandId: 5, recommendedLevelId: 41 });
});

test("placement session parser returns an isolated frozen copy", async () => {
  const { parsePlacementSession } = await loadPlacement();
  const input = placementSessionFixture();
  const expected = structuredClone(input);

  const parsed = parsePlacementSession(input);

  assert.deepEqual(parsed, expected);
  assert.notStrictEqual(parsed, input);
  assert.notStrictEqual(parsed?.wordIds, input.wordIds);
  assert.notStrictEqual(parsed?.bandScores, input.bandScores);
  assert.ok(Object.isFrozen(parsed));
  assert.ok(Object.isFrozen(parsed?.wordIds));
  assert.ok(Object.isFrozen(parsed?.bandScores));

  input.index = 49;
  input.wordIds[0] = "mutated-word";
  input.bandScores[0] = 0;
  assert.deepEqual(parsed, expected);
  assert.equal(parsePlacementSession(null), null);
});

test("placement session parser reads each field once", async () => {
  const { parsePlacementSession } = await loadPlacement();
  const snapshot = placementSessionFixture();
  const reads = { version: 0, wordIds: 0, index: 0, bandScores: 0 };
  const session = Object.defineProperties({}, {
    version: {
      get() {
        reads.version += 1;
        return reads.version === 1 ? snapshot.version : 1;
      },
    },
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
    bandScores: {
      get() {
        reads.bandScores += 1;
        return reads.bandScores === 1 ? snapshot.bandScores : [11];
      },
    },
  });

  assert.deepEqual(parsePlacementSession(session), snapshot);
  assert.deepEqual(reads, { version: 1, wordIds: 1, index: 1, bandScores: 1 });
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
  const sparseScores = [...valid.bandScores];
  delete sparseScores[0];
  const inheritedSession = Object.create(valid) as unknown;
  const inheritedIndex = Object.assign(Object.create({ index: valid.index }), {
    wordIds: valid.wordIds,
    version: valid.version,
    bandScores: valid.bandScores,
  }) as unknown;
  const malformed: ReadonlyArray<readonly [string, unknown]> = [
    ["undefined", undefined],
    ["primitive", "session"],
    ["array", []],
    ["missing version", { wordIds: valid.wordIds, index: valid.index, bandScores: valid.bandScores }],
    ["previous course version", { ...valid, version: 2 }],
    ["missing index", { version: 3, wordIds: valid.wordIds, bandScores: valid.bandScores }],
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
    ["four scores", { ...valid, bandScores: valid.bandScores.slice(0, 4) }],
    ["sparse scores", { ...valid, bandScores: sparseScores }],
    ["negative score", { ...valid, bandScores: [-1, ...valid.bandScores.slice(1)] }],
    ["score above ten", { ...valid, bandScores: [11, ...valid.bandScores.slice(1)] }],
    ["fractional score", { ...valid, bandScores: [0.5, ...valid.bandScores.slice(1)] }],
    ["score before any answer", { ...valid, index: 0, bandScores: [1, 0, 0, 0, 0] }],
    ["score in unopened band", { ...valid, index: 10, bandScores: [8, 1, 0, 0, 0] }],
    ["score above answered count", { ...valid, index: 7, bandScores: [8, 0, 0, 0, 0] }],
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
    buildPlacementWordIds,
    currentPlacementWordId,
    recommendPlacement,
    startPlacement,
  } = await loadPlacement();
  const session = startPlacement(LEVELS);
  const sparseLevels = structuredClone(LEVELS);
  delete (sparseLevels[0]!.placementWordIds as string[])[0];

  assert.throws(
    () => buildPlacementWordIds(sparseLevels),
    hasMessage("INVALID_PLACEMENT_LEVELS"),
  );

  assert.throws(
    () => recommendPlacement([10, 10]),
    hasMessage("INVALID_BAND_SCORES"),
  );
  assert.throws(
    () => recommendPlacement([10, 10, 10, 10, 11]),
    hasMessage("INVALID_BAND_SCORES"),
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

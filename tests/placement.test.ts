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
    version: 5,
    wordIds: Array.from(
      { length: 80 },
      (_, index) => `${prefix}-${index + 1}`,
    ),
    index: 17,
    bandScores: [3, 2, 2, 1, 1],
    blockScores: [9, 0, 0, 0],
  };
}

test("placement keeps all fifty anchors and weights the two hardest bands", async () => {
  const {
    LEVELS,
    PLACEMENT_BAND_QUESTION_COUNTS,
    PLACEMENT_BLOCK_BAND_QUESTION_COUNTS,
    PLACEMENT_MASTERY_SCORES,
    advancePlacement,
    buildPlacementWordIds,
    currentPlacementWordId,
    placementBandIdForQuestionIndex,
    startPlacement,
  } = await loadPlacement();
  const { WORDS, WORD_CARD_INDEX } = await import("../lib/content/words");

  const ids = buildPlacementWordIds(LEVELS);
  const anchorIds = LEVELS.flatMap(({ placementWordIds }) => placementWordIds);
  const wordsById = new Map(WORDS.map((word) => [word.id, word]));
  const candidateOrder = new Map(
    LEVELS
      .flatMap(({ placementCandidates }) => placementCandidates)
      .map(({ questionId }, index) => [questionId, index]),
  );
  const cardIds = ids.map((id) => WORD_CARD_INDEX.cardIdByQuestionId.get(id));

  assert.equal(ids.length, 80);
  assert.equal(new Set(ids).size, 80);
  assert.ok(cardIds.every((cardId) => typeof cardId === "string"));
  assert.equal(new Set(cardIds).size, 80);
  assert.ok(anchorIds.every((id) => ids.includes(id)));
  assert.ok(Object.isFrozen(ids));
  assert.deepEqual(PLACEMENT_BAND_QUESTION_COUNTS, [12, 12, 16, 20, 20]);
  assert.deepEqual(PLACEMENT_BLOCK_BAND_QUESTION_COUNTS, [3, 3, 4, 5, 5]);
  assert.deepEqual(PLACEMENT_MASTERY_SCORES, [10, 10, 13, 16, 16]);
  assert.ok(Object.isFrozen(PLACEMENT_BAND_QUESTION_COUNTS));
  assert.ok(Object.isFrozen(PLACEMENT_BLOCK_BAND_QUESTION_COUNTS));
  assert.ok(Object.isFrozen(PLACEMENT_MASTERY_SCORES));

  const totalBandCounts = Array(5).fill(0) as number[];
  for (let blockIndex = 0; blockIndex < 4; blockIndex += 1) {
    const blockBandCounts = Array(5).fill(0) as number[];
    for (
      const [withinBlockIndex, id] of
        ids.slice(blockIndex * 20, blockIndex * 20 + 20).entries()
    ) {
      const word = wordsById.get(id);
      assert.ok(word, id);
      const bandIndex = Math.min(4, Math.floor((word.levelId - 1) / 10));
      const questionIndex =
        blockIndex * 20 + withinBlockIndex;
      assert.equal(
        placementBandIdForQuestionIndex(questionIndex),
        bandIndex + 1,
      );
      blockBandCounts[bandIndex] += 1;
      totalBandCounts[bandIndex] += 1;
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
    assert.deepEqual(blockBandCounts, [3, 3, 4, 5, 5]);
  }
  assert.deepEqual(totalBandCounts, [12, 12, 16, 20, 20]);
  const rankById = new Map<string, number>();
  for (let bandIndex = 0; bandIndex < 5; bandIndex += 1) {
    ids
      .filter((id) => {
        const word = wordsById.get(id)!;
        return Math.min(4, Math.floor((word.levelId - 1) / 10)) === bandIndex;
      })
      .sort(
        (left, right) =>
          candidateOrder.get(left)! - candidateOrder.get(right)!,
      )
      .forEach((id, rank) => rankById.set(id, rank));
  }
  assert.deepEqual(
    Array.from({ length: 4 }, (_, blockIndex) =>
      ids
        .slice(blockIndex * 20, blockIndex * 20 + 20)
        .reduce((sum, id) => sum + rankById.get(id)!, 0)
    ),
    [158, 158, 158, 158],
  );

  let session: PlacementSession = startPlacement(LEVELS);
  assert.deepEqual(session, {
    version: 5,
    wordIds: ids,
    index: 0,
    bandScores: [0, 0, 0, 0, 0],
    blockScores: [0, 0, 0, 0],
  });
  assert.ok(Object.isFrozen(session));
  assert.ok(Object.isFrozen(session.bandScores));
  assert.ok(Object.isFrozen(session.blockScores));
  assert.equal(currentPlacementWordId(session), ids[0]);

  const answers = Array.from({ length: 80 }, () => true);
  let completed:
    | Readonly<{
        bandScores: readonly number[];
        blockScores: readonly number[];
        recommendedBandId: number;
        recommendedLevelId: number;
      }>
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
    bandScores: [12, 12, 16, 20, 20],
    blockScores: [20, 20, 20, 20],
    recommendedBandId: 5,
    recommendedLevelId: 41,
  });
});

test("recommendation and mastery use each weighted band's confirmed threshold", async () => {
  const {
    bandMasteryLabel,
    masteredPlacementBandCount,
    placementPercent,
    recommendPlacement,
  } = await loadPlacement();

  assert.deepEqual(recommendPlacement([0, 12, 16, 20, 20]), {
    recommendedBandId: 1,
    recommendedLevelId: 1,
  });
  assert.deepEqual(recommendPlacement([5, 12, 16, 20, 20]), {
    recommendedBandId: 1,
    recommendedLevelId: 4,
  });
  assert.deepEqual(recommendPlacement([9, 12, 16, 20, 20]), {
    recommendedBandId: 1,
    recommendedLevelId: 7,
  });
  assert.deepEqual(recommendPlacement([10, 0, 16, 20, 20]), {
    recommendedBandId: 2,
    recommendedLevelId: 11,
  });
  assert.deepEqual(recommendPlacement([10, 10, 13, 16, 15]), {
    recommendedBandId: 5,
    recommendedLevelId: 47,
  });
  assert.deepEqual(recommendPlacement([12, 12, 16, 20, 20]), {
    recommendedBandId: 5,
    recommendedLevelId: 41,
  });

  assert.equal(bandMasteryLabel(0, 1), "起步中");
  assert.equal(bandMasteryLabel(4, 1), "起步中");
  assert.equal(bandMasteryLabel(5, 1), "发展中");
  assert.equal(bandMasteryLabel(8, 1), "发展中");
  assert.equal(bandMasteryLabel(9, 1), "接近掌握");
  assert.equal(bandMasteryLabel(10, 1), "本次达到掌握线");
  assert.equal(bandMasteryLabel(6, 3), "起步中");
  assert.equal(bandMasteryLabel(12, 3), "接近掌握");
  assert.equal(bandMasteryLabel(13, 3), "本次达到掌握线");
  assert.equal(bandMasteryLabel(8, 5), "起步中");
  assert.equal(bandMasteryLabel(15, 5), "接近掌握");
  assert.equal(bandMasteryLabel(16, 5), "本次达到掌握线");
  assert.equal(bandMasteryLabel(20, 5), "本次达到掌握线");
  assert.equal(masteredPlacementBandCount([12, 10, 12, 20, 20]), 2);
  assert.equal(placementPercent(65), 81);
});

test("break boundaries and fatigue flag compare balanced forty-question halves", async () => {
  const {
    hasPlacementFatigueFlag,
    isPlacementBreakIndex,
  } = await loadPlacement();

  assert.equal(isPlacementBreakIndex(0), false);
  assert.equal(isPlacementBreakIndex(19), false);
  assert.equal(isPlacementBreakIndex(20), true);
  assert.equal(isPlacementBreakIndex(40), true);
  assert.equal(isPlacementBreakIndex(60), true);
  assert.equal(isPlacementBreakIndex(79), false);
  assert.equal(hasPlacementFatigueFlag([20, 20, 16, 16]), true);
  assert.equal(hasPlacementFatigueFlag([18, 16, 14, 13]), false);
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
  assert.notStrictEqual(parsed?.blockScores, input.blockScores);
  assert.ok(Object.isFrozen(parsed));
  assert.ok(Object.isFrozen(parsed?.wordIds));
  assert.ok(Object.isFrozen(parsed?.bandScores));
  assert.ok(Object.isFrozen(parsed?.blockScores));

  input.index = 79;
  input.wordIds[0] = "mutated-word";
  input.bandScores[0] = 0;
  input.blockScores[0] = 0;
  assert.deepEqual(parsed, expected);
  assert.equal(parsePlacementSession(null), null);
});

test("placement session parser reads each field once", async () => {
  const { parsePlacementSession } = await loadPlacement();
  const snapshot = placementSessionFixture();
  const reads = {
    version: 0,
    wordIds: 0,
    index: 0,
    bandScores: 0,
    blockScores: 0,
  };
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
        return reads.index === 1 ? snapshot.index : 80;
      },
    },
    bandScores: {
      get() {
        reads.bandScores += 1;
        return reads.bandScores === 1 ? snapshot.bandScores : [17];
      },
    },
    blockScores: {
      get() {
        reads.blockScores += 1;
        return reads.blockScores === 1 ? snapshot.blockScores : [21];
      },
    },
  });

  assert.deepEqual(parsePlacementSession(session), snapshot);
  assert.deepEqual(reads, {
    version: 1,
    wordIds: 1,
    index: 1,
    bandScores: 1,
    blockScores: 1,
  });
});

test("placement session parser rejects malformed, inherited, and impossible progress", async () => {
  const { parsePlacementSession } = await loadPlacement();
  const valid = placementSessionFixture();
  const duplicateWordIds = [...valid.wordIds];
  duplicateWordIds[79] = duplicateWordIds[0]!;
  const sparseWordIds = [...valid.wordIds];
  delete sparseWordIds[0];
  const sparseScores = [...valid.bandScores];
  delete sparseScores[0];
  const sparseBlockScores = [...valid.blockScores];
  delete sparseBlockScores[0];
  const inheritedSession = Object.create(valid) as unknown;
  const malformed: ReadonlyArray<readonly [string, unknown]> = [
    ["undefined", undefined],
    ["primitive", "session"],
    ["array", []],
    ["missing version", { wordIds: valid.wordIds, index: valid.index, bandScores: valid.bandScores, blockScores: valid.blockScores }],
    ["previous placement version", { ...valid, version: 4 }],
    ["missing block scores", { version: 5, wordIds: valid.wordIds, index: valid.index, bandScores: valid.bandScores }],
    ["inherited session", inheritedSession],
    ["seventy-nine words", { ...valid, wordIds: valid.wordIds.slice(0, 79) }],
    ["duplicate words", { ...valid, wordIds: duplicateWordIds }],
    ["sparse words", { ...valid, wordIds: sparseWordIds }],
    ["non-canonical word", { ...valid, wordIds: [" word-1 ", ...valid.wordIds.slice(1)] }],
    ["negative index", { ...valid, index: -1 }],
    ["index at eighty", { ...valid, index: 80 }],
    ["fractional index", { ...valid, index: 1.5 }],
    ["four band scores", { ...valid, bandScores: valid.bandScores.slice(0, 4) }],
    ["sparse band scores", { ...valid, bandScores: sparseScores }],
    ["score above first-band maximum", { ...valid, bandScores: [13, ...valid.bandScores.slice(1)] }],
    ["score above fifth-band maximum", { ...valid, bandScores: [...valid.bandScores.slice(0, 4), 21] }],
    ["three block scores", { ...valid, blockScores: valid.blockScores.slice(0, 3) }],
    ["sparse block scores", { ...valid, blockScores: sparseBlockScores }],
    ["score above twenty", { ...valid, blockScores: [21, 0, 0, 0] }],
    ["band and block totals differ", { ...valid, blockScores: [8, 0, 0, 0] }],
    ["score before any answer", { ...valid, index: 0, bandScores: [1, 0, 0, 0, 0], blockScores: [1, 0, 0, 0] }],
    ["too many answers in first band", { ...valid, index: 5, bandScores: [2, 0, 0, 0, 0], blockScores: [2, 0, 0, 0] }],
    ["score in unopened block", { ...valid, index: 20, bandScores: [1, 0, 0, 0, 0], blockScores: [0, 1, 0, 0] }],
  ];

  for (const [name, value] of malformed) {
    assert.equal(parsePlacementSession(value), null, name);
  }
});

test("placement session compatibility requires the exact ordered eighty questions", async () => {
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
    isPlacementSessionCompatible({ ...session, index: 80 }, session.wordIds),
    false,
  );

  const duplicateWordIds = [...session.wordIds];
  duplicateWordIds[79] = duplicateWordIds[0]!;
  for (const [name, expectedWordIds] of [
    ["null", null],
    ["seventy-nine words", session.wordIds.slice(0, 79)],
    ["duplicate words", duplicateWordIds],
  ] as const) {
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

test("placement rejects malformed runtime state and scoring input", async () => {
  const {
    LEVELS,
    advancePlacement,
    bandMasteryLabel,
    buildPlacementWordIds,
    currentPlacementWordId,
    hasPlacementFatigueFlag,
    placementPercent,
    recommendPlacement,
    startPlacement,
  } = await loadPlacement();
  const session = startPlacement(LEVELS);
  const sparseLevels = structuredClone(LEVELS);
  delete (
    sparseLevels[0]!.placementCandidates as Array<{
      cardId: string;
      questionId: string;
    }>
  )[0];

  assert.throws(
    () => buildPlacementWordIds(sparseLevels),
    hasMessage("INVALID_PLACEMENT_LEVELS"),
  );
  assert.throws(
    () => recommendPlacement([12, 12]),
    hasMessage("INVALID_BAND_SCORES"),
  );
  assert.throws(
    () => recommendPlacement([12, 12, 16, 20, 21]),
    hasMessage("INVALID_BAND_SCORES"),
  );
  assert.throws(
    () => bandMasteryLabel(13, 1),
    hasMessage("INVALID_BAND_SCORE"),
  );
  assert.throws(
    () => bandMasteryLabel(1, "1" as never),
    hasMessage("INVALID_PLACEMENT_BAND"),
  );
  assert.throws(
    () => placementPercent(81),
    hasMessage("INVALID_PLACEMENT_SCORE"),
  );
  assert.throws(
    () => hasPlacementFatigueFlag([20, 20, 20]),
    hasMessage("INVALID_BLOCK_SCORES"),
  );
  assert.throws(
    () => advancePlacement(session, "yes" as never),
    hasMessage("INVALID_PLACEMENT_ANSWER"),
  );
  assert.throws(
    () =>
      currentPlacementWordId({
        ...session,
        index: 80,
      }),
    hasMessage("INVALID_PLACEMENT_SESSION"),
  );
});

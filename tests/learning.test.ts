import assert from "node:assert/strict";
import test from "node:test";

const fixedRng = () => 0.5;

const loadLearning = async () => {
  const content = await import("../lib/content/words");
  const learning = await import("../lib/learning/learning");
  return { ...content, ...learning };
};

const hasMessage = (expected: string) => (error: unknown): boolean =>
  error instanceof Error && error.message === expected;

test("diagnostic IDs are frozen and scores use separate validated thresholds", async () => {
  const { DIAGNOSTIC_IDS, classifyDiagnostic } = await loadLearning();

  assert.deepEqual(DIAGNOSTIC_IDS.meaning, [
    "a2-boat",
    "a2-bread",
    "a2-sheep",
    "a2-afraid",
    "a2-share",
    "a2-find",
  ]);
  assert.deepEqual(DIAGNOSTIC_IDS.phonics, [
    "a2-boat",
    "a2-fish",
    "a2-sheep",
    "a2-home",
  ]);
  assert.equal(Object.isFrozen(DIAGNOSTIC_IDS), true);
  assert.equal(Object.isFrozen(DIAGNOSTIC_IDS.meaning), true);
  assert.equal(Object.isFrozen(DIAGNOSTIC_IDS.phonics), true);

  assert.equal(classifyDiagnostic("meaning", 0), "support");
  assert.equal(classifyDiagnostic("meaning", 2), "support");
  assert.equal(classifyDiagnostic("meaning", 3), "standard");
  assert.equal(classifyDiagnostic("meaning", 4), "standard");
  assert.equal(classifyDiagnostic("meaning", 5), "challenge");
  assert.equal(classifyDiagnostic("meaning", 6), "challenge");
  assert.equal(classifyDiagnostic("phonics", 0), "support");
  assert.equal(classifyDiagnostic("phonics", 1), "support");
  assert.equal(classifyDiagnostic("phonics", 2), "standard");
  assert.equal(classifyDiagnostic("phonics", 3), "standard");
  assert.equal(classifyDiagnostic("phonics", 4), "challenge");
  assert.throws(
    () => classifyDiagnostic("listening" as never, undefined as never),
    hasMessage("INVALID_DIAGNOSTIC:listening"),
  );

  const invalidScores = {
    meaning: [undefined, Number.NaN, "2", 1.5, -1, 7],
    phonics: [undefined, Number.NaN, "2", 1.5, -1, 5],
  } as const;
  for (const [track, scores] of Object.entries(invalidScores)) {
    for (const score of scores) {
      assert.throws(
        () => classifyDiagnostic(track as never, score as never),
        hasMessage(`INVALID_DIAGNOSTIC_SCORE:${track}:${score}`),
      );
    }
  }
});

test("question builders preserve catalog data and expose all answer modes", async () => {
  const {
    WORDS,
    isQuestionCorrect,
    makeMeaningQuestion,
    makePhonicsQuestion,
    shuffle,
  } = await loadLearning();
  const boat = WORDS.find((word) => word.id === "a2-boat");
  assert.ok(boat);
  assert.ok(boat.phonics);
  const originalMeaningChoices = [...boat.choicesZh];
  const originalPhonicsChoices = [...boat.phonics.options];
  const originalSoundBlocks = [...boat.phonics.soundBlocks];

  const shuffleInput = Object.freeze(["a", "b", "c"]);
  const shuffled = shuffle(shuffleInput, fixedRng);
  assert.deepEqual(shuffled, ["a", "c", "b"]);
  assert.notStrictEqual(shuffled, shuffleInput);
  assert.deepEqual(shuffleInput, ["a", "b", "c"]);

  for (const invalidRng of [1, -0.1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(
      () => shuffle(shuffleInput, () => invalidRng),
      hasMessage(`INVALID_RNG:${invalidRng}`),
    );
    assert.deepEqual(shuffleInput, ["a", "b", "c"]);
  }
  for (const validRng of [0, 1 - Number.EPSILON]) {
    const validShuffle: string[] = shuffle(shuffleInput, () => validRng);
    assert.deepEqual([...validShuffle].sort(), ["a", "b", "c"]);
    assert.deepEqual(shuffleInput, ["a", "b", "c"]);
  }

  const meaning = makeMeaningQuestion(boat, fixedRng);
  assert.deepEqual(meaning, {
    type: "meaning",
    wordId: "a2-boat",
    targetWord: "boat",
    difficulty: "a2-standard",
    sentence: boat.contextSentence,
    reference: boat.reference,
    glosses: boat.storyGlosses,
    choices: ["船", "鱼", "书", "门"],
    correctAnswer: "船",
  });
  assert.deepEqual(boat.choicesZh, originalMeaningChoices);

  const scaffold = makePhonicsQuestion(boat, "scaffold", fixedRng);
  assert.deepEqual(scaffold, {
    type: "phonics-scaffold",
    wordId: "a2-boat",
    targetWord: "boat",
    difficulty: "a2-standard",
    sentence: boat.contextSentence,
    reference: boat.reference,
    prompt: "b _ t",
    choices: ["oa", "ou", "oo"],
    correctAnswer: "oa",
  });
  assert.deepEqual(boat.phonics.options, originalPhonicsChoices);

  const ordering = makePhonicsQuestion(boat, "ordering", fixedRng);
  assert.equal(ordering.type, "phonics-ordering");
  assert.equal(ordering.wordId, "a2-boat");
  assert.equal(ordering.targetWord, "boat");
  assert.equal(ordering.difficulty, "a2-standard");
  assert.equal(ordering.sentence, boat.contextSentence);
  assert.equal(ordering.reference, boat.reference);
  assert.equal(ordering.correctAnswer, "boat");
  assert.deepEqual(ordering.acceptedAnswers, ["boat"]);
  assert.deepEqual([...ordering.tiles].sort(), ["b", "oa", "oo", "t"]);
  assert.deepEqual(boat.phonics.soundBlocks, originalSoundBlocks);

  assert.equal(
    isQuestionCorrect(
      { correctAnswer: "colour", acceptedAnswers: ["colour", "color"] },
      "color",
    ),
    true,
  );
  assert.equal(
    isQuestionCorrect({ correctAnswer: "colour" }, "color"),
    false,
  );
  assert.throws(
    () => makePhonicsQuestion(boat, "dictation" as never, fixedRng),
    hasMessage("INVALID_PHONICS_MODE:dictation"),
  );

  const noDistractorBoat = {
    ...boat,
    phonics: { ...boat.phonics, options: [boat.phonics.answer] },
  };
  assert.throws(
    () => makePhonicsQuestion(noDistractorBoat, "ordering", fixedRng),
    hasMessage("PHONICS_DISTRACTOR_REQUIRED:a2-boat"),
  );
});

test("meaning-only pilot words reject unavailable phonics exercises", async () => {
  const { WORDS, makeMeaningQuestion, makePhonicsQuestion } =
    await loadLearning();
  const family = WORDS.find((word) => word.id === "a2-family");
  assert.ok(family);
  assert.equal(family.phonics, null);
  assert.equal(makeMeaningQuestion(family, fixedRng).correctAnswer, "家庭");
  assert.throws(
    () => makePhonicsQuestion(family, "scaffold", fixedRng),
    hasMessage("PHONICS_NOT_AVAILABLE:a2-family"),
  );
});

test("adaptive selection respects reachability, due order, and safe fallbacks", async () => {
  const { WORDS, selectNextWord } = await loadLearning();
  const masteredEasyMeaningProgress = Object.fromEntries(
    WORDS.filter((word) => word.difficulty === "a2-easy").map((word) => [
      word.id,
      { meaning: { mastery: 3, nextReviewAt: "2099-01-01" } },
    ]),
  );
  const supportProfile = {
    diagnostics: { meaning: { supportLevel: "support" } },
    progress: masteredEasyMeaningProgress,
  };
  const supportWord = selectNextWord(
    WORDS,
    supportProfile,
    "meaning",
    "2026-07-11",
  );
  assert.equal(supportWord.difficulty, "a2-easy");

  for (const supportLevel of ["constructor", "toString", "__proto__"]) {
    const persistedProfile = {
      diagnostics: { meaning: { supportLevel } },
      progress: masteredEasyMeaningProgress,
    };
    const persistedWord = selectNextWord(
      WORDS,
      persistedProfile,
      "meaning",
      "2026-07-11",
    );
    assert.equal(persistedWord.difficulty, "a2-easy", supportLevel);
  }

  const meaningStandardProfile = {
    diagnostics: { meaning: { supportLevel: "standard" } },
    progress: masteredEasyMeaningProgress,
  };
  const meaningStandardWord = selectNextWord(
    WORDS,
    meaningStandardProfile,
    "meaning",
    "2026-07-11",
  );
  assert.equal(meaningStandardWord.difficulty, "a2-standard");
  assert.notEqual(meaningStandardWord.level, "b1");

  const standardProfile = {
    diagnostics: {
      meaning: { supportLevel: "challenge" },
      phonics: { supportLevel: "standard" },
    },
    progress: Object.fromEntries(
      WORDS.filter((word) => word.level === "a2").map((word) => [
        word.id,
        {
          phonics: { mastery: 3, nextReviewAt: "2099-01-01" },
          spelling: { mastery: 3, nextReviewAt: "2099-01-01" },
        },
      ]),
    ),
  };
  const standardWord = selectNextWord(
    WORDS,
    standardProfile,
    "phonics",
    "2026-07-11",
  );
  assert.ok(["a2-easy", "a2-standard"].includes(standardWord.difficulty));
  const standardSpellingWord = selectNextWord(
    WORDS,
    standardProfile,
    "spelling",
    "2026-07-11",
  );
  assert.notEqual(standardSpellingWord.level, "b1");

  const mixedProfile = {
    diagnostics: {
      meaning: { supportLevel: "support" },
      phonics: { supportLevel: "challenge" },
    },
    progress: Object.fromEntries(
      WORDS.filter((word) => word.level === "a2").map((word) => [
        word.id,
        {
          listening: { mastery: 3, nextReviewAt: "2099-01-01" },
          phonics: { mastery: 3, nextReviewAt: "2099-01-01" },
          spelling: { mastery: 3, nextReviewAt: "2099-01-01" },
        },
      ]),
    ),
  };
  const listeningSupportWord = selectNextWord(
    WORDS,
    mixedProfile,
    "listening",
    "2026-07-11",
  );
  assert.equal(listeningSupportWord.difficulty, "a2-easy");
  assert.notEqual(listeningSupportWord.level, "b1");
  assert.equal(
    selectNextWord(WORDS, mixedProfile, "phonics", "2026-07-11").level,
    "a2",
  );
  assert.equal(
    selectNextWord(WORDS, mixedProfile, "spelling", "2026-07-11").level,
    "a2",
  );

  const challengeProfile = {
    diagnostics: { meaning: { supportLevel: "challenge" } },
    progress: Object.fromEntries(
      WORDS.filter((word) => word.level === "a2").map((word) => [
        word.id,
        { meaning: { mastery: 3, nextReviewAt: "2099-01-01" } },
      ]),
    ),
  };
  const challengeWord = selectNextWord(
    WORDS,
    challengeProfile,
    "meaning",
    "2026-07-11",
  );
  assert.equal(challengeWord.level, "a2");

  const easyWords = WORDS.filter((word) => word.difficulty === "a2-easy");
  const dueCandidate = easyWords.at(-1);
  const futureCandidate = easyWords[0];
  assert.ok(dueCandidate);
  assert.ok(futureCandidate);
  const dueFirstProfile = {
    diagnostics: { meaning: { supportLevel: "support" } },
    progress: Object.fromEntries(
      easyWords.map((word) => [
        word.id,
        { meaning: { mastery: 3, nextReviewAt: "2099-01-01" } },
      ]),
    ),
  };
  dueFirstProfile.progress[dueCandidate.id] = {
    meaning: { mastery: 2, nextReviewAt: "2026-07-11" },
  };
  dueFirstProfile.progress[futureCandidate.id] = {
    meaning: { mastery: 1, nextReviewAt: "2026-07-12" },
  };
  const dueWord = selectNextWord(
    WORDS,
    dueFirstProfile,
    "meaning",
    "2026-07-11",
  );
  assert.equal(dueWord.id, dueCandidate.id);

  assert.throws(
    () => selectNextWord([], supportProfile, "meaning", "2026-07-11"),
    hasMessage("NO_WORD_AVAILABLE:meaning"),
  );
  assert.throws(
    () =>
      selectNextWord(
        WORDS.filter((word) => word.level === "b1"),
        supportProfile,
        "meaning",
        "2026-07-11",
      ),
    hasMessage("NO_WORD_AVAILABLE:meaning"),
  );
});

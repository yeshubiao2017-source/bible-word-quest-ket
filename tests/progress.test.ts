import assert from "node:assert/strict";
import test from "node:test";

const NOW = "2026-07-11T12:00:00.000Z";
const OFFSET_NOW = "2026-07-11T23:30:00-02:00";

const loadProgress = () => import("../lib/learning/progress");

const hasMessage = (expected: string) => (error: unknown): boolean =>
  error instanceof Error && error.message === expected;

test("profiles are separate, normalized, immutable, and limited to three", async () => {
  const {
    addProfile,
    createInitialState,
    recordAnswer,
    selectProfile,
  } = await loadProgress();
  const initialState = createInitialState();
  let state = addProfile(
    initialState,
    { id: "  a  ", name: " Ester ", avatar: " sun " },
    OFFSET_NOW,
  );

  for (const avatar of ["", "   "]) {
    assert.throws(
      () =>
        addProfile(
          initialState,
          { id: "avatar-check", name: "Avatar check", avatar },
          NOW,
        ),
      hasMessage("INVALID_PROFILE"),
      JSON.stringify(avatar),
    );
  }
  for (const createdAt of [
    "",
    "not-a-date",
    "2026-02-30T12:00:00Z",
    "2026-07-11",
  ]) {
    assert.throws(
      () =>
        addProfile(
          initialState,
          { id: "created-at-check", name: "Created at check", avatar: "sun" },
          createdAt,
        ),
      hasMessage("INVALID_CREATED_AT"),
      createdAt,
    );
  }

  assert.deepEqual(initialState, {
    version: 4,
    activeProfileId: null,
    profiles: {},
  });
  assert.notStrictEqual(state, initialState);
  assert.equal(state.activeProfileId, "a");
  assert.deepEqual(state.profiles.a, {
    id: "a",
    name: "Ester",
    avatar: "sun",
    createdAt: OFFSET_NOW,
    diagnostics: { meaning: null, phonics: null },
    placement: null,
    priorPlacement: null,
    legacyPlacement: null,
    placementSession: null,
    unlockedThrough: 1,
    crowns: [],
    progress: {},
  });
  assert.equal(Object.hasOwn(state.profiles, "  a  "), false);
  assert.throws(
    () => selectProfile(state, "toString"),
    hasMessage("PROFILE_NOT_FOUND:toString"),
  );

  state = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-boat",
    track: "meaning",
    correct: true,
    answeredAt: NOW,
  });
  const stateBeforeRejectedAdds = state;
  const savedProgress = structuredClone(state.profiles.a.progress);
  assert.throws(
    () =>
      addProfile(
        state,
        { id: "a", name: "Replacement", avatar: "moon" },
        NOW,
      ),
    hasMessage("DUPLICATE_PROFILE:a"),
  );
  assert.throws(
    () =>
      addProfile(
        state,
        { id: "  a  ", name: "Replacement", avatar: "moon" },
        NOW,
      ),
    hasMessage("DUPLICATE_PROFILE:a"),
  );
  assert.strictEqual(state, stateBeforeRejectedAdds);
  assert.deepEqual(state.profiles.a.progress, savedProgress);

  state = addProfile(
    state,
    { id: "b", name: " Child 2 ", avatar: "wave" },
    NOW,
  );
  assert.equal(state.activeProfileId, "b");
  assert.equal(state.profiles.b.name, "Child 2");
  state = addProfile(
    state,
    { id: "c", name: "Child 3", avatar: "leaf" },
    NOW,
  );

  assert.equal(Object.keys(state.profiles).length, 3);
  assert.throws(
    () =>
      addProfile(
        state,
        { id: " ", name: "Child 4", avatar: "moon" },
        NOW,
      ),
    hasMessage("INVALID_PROFILE"),
  );
  assert.throws(
    () =>
      addProfile(
        state,
        { id: "d", name: "   ", avatar: "moon" },
        NOW,
      ),
    hasMessage("INVALID_PROFILE"),
  );
  assert.throws(
    () =>
      addProfile(
        state,
        { id: "d", name: "Child 4", avatar: "moon" },
        NOW,
      ),
    hasMessage("MAX_PROFILES"),
  );

  const selectedState = selectProfile(state, "b");
  assert.equal(selectedState.activeProfileId, "b");
  assert.equal(state.activeProfileId, "c");
  assert.equal(selectedState.profiles.a.progress["a2-boat"].meaning.mastery, 1);
  assert.deepEqual(selectedState.profiles.b.progress, {});
});

test("removing one profile preserves the others and selects a safe fallback", async () => {
  const {
    addProfile,
    createInitialState,
    removeProfile,
    selectProfile,
  } = await loadProgress();
  let state = addProfile(
    createInitialState(),
    { id: "a", name: "Ester", avatar: "sun" },
    NOW,
  );
  state = addProfile(
    state,
    { id: "b", name: "Du", avatar: "dove" },
    NOW,
  );
  state = addProfile(
    state,
    { id: "c", name: "Ruth", avatar: "lamb" },
    NOW,
  );
  state = selectProfile(state, "b");

  const removedActive = removeProfile(state, "b");
  assert.deepEqual(Object.keys(removedActive.profiles), ["a", "c"]);
  assert.equal(removedActive.activeProfileId, "a");
  assert.strictEqual(removedActive.profiles.a, state.profiles.a);
  assert.strictEqual(removedActive.profiles.c, state.profiles.c);
  assert.equal(Object.hasOwn(state.profiles, "b"), true);

  const removedInactive = removeProfile(removedActive, "c");
  assert.equal(removedInactive.activeProfileId, "a");
  assert.deepEqual(Object.keys(removedInactive.profiles), ["a"]);

  const removedLast = removeProfile(removedInactive, "a");
  assert.deepEqual(removedLast.profiles, {});
  assert.equal(removedLast.activeProfileId, null);
  assert.throws(
    () => removeProfile(removedLast, "missing"),
    hasMessage("PROFILE_NOT_FOUND:missing"),
  );
});

test("four mastery tracks stay independent with bounded UTC review spacing", async () => {
  const { TRACKS, addProfile, createInitialState, recordAnswer } =
    await loadProgress();
  let state = addProfile(
    createInitialState(),
    { id: "a", name: "Ester", avatar: "sun" },
    NOW,
  );

  assert.deepEqual(TRACKS, ["meaning", "listening", "phonics", "spelling"]);
  assert.equal(Object.isFrozen(TRACKS), true);
  assert.throws(
    () =>
      recordAnswer(state, {
        profileId: "a",
        wordId: "a2-boat",
        track: "grammar" as never,
        correct: true,
        answeredAt: NOW,
      }),
    hasMessage("INVALID_TRACK:grammar"),
  );
  for (const wordId of [undefined, "", "   "]) {
    assert.throws(
      () =>
        recordAnswer(state, {
          profileId: "a",
          wordId: wordId as never,
          track: "meaning",
          correct: true,
          answeredAt: NOW,
        }),
      hasMessage("INVALID_WORD_ID"),
    );
  }

  const beforeInvalidTimestamps = state;
  for (const answeredAt of [
    "2026-02-30T12:00:00Z",
    "2026-07-11",
    "not-a-date",
  ]) {
    assert.throws(
      () =>
        recordAnswer(state, {
          profileId: "missing",
          wordId: "a2-boat",
          track: "meaning",
          correct: true,
          answeredAt,
        }),
      hasMessage("INVALID_ANSWERED_AT"),
      answeredAt,
    );
  }
  assert.strictEqual(state, beforeInvalidTimestamps);

  const lastInRangeState = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-last-in-range",
    track: "meaning",
    correct: true,
    answeredAt: "9999-12-30T00:00:00Z",
  });
  assert.deepEqual(
    lastInRangeState.profiles.a.progress["a2-last-in-range"].meaning,
    { mastery: 1, nextReviewAt: "9999-12-31", attempts: 1 },
  );
  assert.equal(state.profiles.a.progress["a2-last-in-range"], undefined);

  const finalDayIncorrectState = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-final-day",
    track: "meaning",
    correct: false,
    answeredAt: "9999-12-31T00:00:00Z",
  });
  assert.deepEqual(
    finalDayIncorrectState.profiles.a.progress["a2-final-day"].meaning,
    { mastery: 0, nextReviewAt: "9999-12-31", attempts: 1 },
  );

  const beforeReviewOverflow = state;
  const reviewOverflowSnapshot = structuredClone(state);
  assert.throws(
    () =>
      recordAnswer(state, {
        profileId: "a",
        wordId: "a2-review-overflow",
        track: "meaning",
        correct: true,
        answeredAt: "9999-12-31T00:00:00Z",
      }),
    hasMessage("REVIEW_DATE_OUT_OF_RANGE"),
  );
  assert.strictEqual(state, beforeReviewOverflow);
  assert.deepEqual(state, reviewOverflowSnapshot);

  const offsetState = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-offset",
    track: "meaning",
    correct: true,
    answeredAt: "2026-07-11T23:30:00-02:00",
  });
  assert.deepEqual(offsetState.profiles.a.progress["a2-offset"].meaning, {
    mastery: 1,
    nextReviewAt: "2026-07-13",
    attempts: 1,
  });
  assert.equal(state.profiles.a.progress["a2-offset"], undefined);

  const beforeIncorrectAnswer = state;
  state = recordAnswer(state, {
    profileId: "a",
    wordId: "  a2-lake  ",
    track: "meaning",
    correct: false,
    answeredAt: NOW,
  });
  assert.deepEqual(beforeIncorrectAnswer.profiles.a.progress, {});
  assert.equal(Object.hasOwn(state.profiles.a.progress, "  a2-lake  "), false);
  assert.deepEqual(state.profiles.a.progress["a2-lake"].meaning, {
    mastery: 0,
    nextReviewAt: "2026-07-11",
    attempts: 1,
  });

  const beforeCorrectAnswer = state;
  state = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-boat",
    track: "meaning",
    correct: true,
    answeredAt: NOW,
  });
  const boatProgress = state.profiles.a.progress["a2-boat"];
  assert.equal(beforeCorrectAnswer.profiles.a.progress["a2-boat"], undefined);
  assert.deepEqual(boatProgress.meaning, {
    mastery: 1,
    nextReviewAt: "2026-07-12",
    attempts: 1,
  });
  assert.equal(new Set(Object.values(boatProgress)).size, 4);
  for (const track of ["listening", "phonics", "spelling"] as const) {
    assert.deepEqual(boatProgress[track], {
      mastery: 0,
      nextReviewAt: null,
      attempts: 0,
    });
    assert.notStrictEqual(boatProgress.meaning, boatProgress[track]);
  }

  const maximumAttemptsState = structuredClone(state);
  const mutableMaximumAttemptsState = maximumAttemptsState as unknown as {
    profiles: Record<
      string,
      { progress: Record<string, { meaning: { attempts: number } }> }
    >;
  };
  mutableMaximumAttemptsState.profiles.a.progress["a2-boat"].meaning.attempts =
    Number.MAX_SAFE_INTEGER;
  const maximumAttemptsSnapshot = structuredClone(maximumAttemptsState);
  assert.throws(
    () =>
      recordAnswer(maximumAttemptsState, {
        profileId: "a",
        wordId: "a2-boat",
        track: "meaning",
        correct: true,
        answeredAt: NOW,
      }),
    hasMessage("ATTEMPTS_OVERFLOW:a2-boat:meaning"),
  );
  assert.deepEqual(maximumAttemptsState, maximumAttemptsSnapshot);

  const masteryOneState = state;
  state = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-boat",
    track: "meaning",
    correct: true,
    answeredAt: "2026-07-12T12:00:00.000Z",
  });
  assert.equal(masteryOneState.profiles.a.progress["a2-boat"].meaning.mastery, 1);
  assert.equal(
    state.profiles.a.progress["a2-boat"].meaning.nextReviewAt,
    "2026-07-15",
  );

  state = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-boat",
    track: "meaning",
    correct: true,
    answeredAt: "2026-07-15T12:00:00.000Z",
  });
  assert.deepEqual(state.profiles.a.progress["a2-boat"].meaning, {
    mastery: 3,
    nextReviewAt: "2026-07-22",
    attempts: 3,
  });

  const masteryThreeState = state;
  state = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-boat",
    track: "meaning",
    correct: true,
    answeredAt: "2026-07-22T12:00:00.000Z",
  });
  assert.deepEqual(masteryThreeState.profiles.a.progress["a2-boat"].meaning, {
    mastery: 3,
    nextReviewAt: "2026-07-22",
    attempts: 3,
  });
  assert.deepEqual(state.profiles.a.progress["a2-boat"].meaning, {
    mastery: 3,
    nextReviewAt: "2026-07-29",
    attempts: 4,
  });

  const cappedState = state;
  state = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-boat",
    track: "meaning",
    correct: false,
    answeredAt: "2026-07-29T12:00:00.000Z",
  });
  assert.equal(cappedState.profiles.a.progress["a2-boat"].meaning.mastery, 3);
  assert.deepEqual(state.profiles.a.progress["a2-boat"].meaning, {
    mastery: 2,
    nextReviewAt: "2026-07-29",
    attempts: 5,
  });

  const beforeListening = state;
  state = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-boat",
    track: "listening",
    correct: true,
    answeredAt: NOW,
  });
  assert.deepEqual(
    beforeListening.profiles.a.progress["a2-boat"].meaning,
    state.profiles.a.progress["a2-boat"].meaning,
  );
  assert.equal(state.profiles.a.progress["a2-boat"].listening.mastery, 1);
  assert.equal(state.profiles.a.progress["a2-boat"].phonics.mastery, 0);
  assert.equal(state.profiles.a.progress["a2-boat"].spelling.mastery, 0);

  const inheritedWordIds = ["toString", "constructor", "__proto__"];
  const prototypeDescriptors = inheritedWordIds.map((wordId) =>
    Object.getOwnPropertyDescriptor(Object.prototype, wordId),
  );
  for (const wordId of inheritedWordIds) {
    assert.equal(Object.hasOwn(state.profiles.a.progress, wordId), false);
    state = recordAnswer(state, {
      profileId: "a",
      wordId,
      track: "meaning",
      correct: true,
      answeredAt: NOW,
    });
    assert.equal(Object.hasOwn(state.profiles.a.progress, wordId), true);
    assert.deepEqual(state.profiles.a.progress[wordId].meaning, {
      mastery: 1,
      nextReviewAt: "2026-07-12",
      attempts: 1,
    });
    assert.equal(state.profiles.a.progress[wordId].phonics.mastery, 0);
    assert.strictEqual(
      Object.getPrototypeOf(state.profiles.a.progress),
      Object.prototype,
    );
  }
  for (const [index, wordId] of inheritedWordIds.entries()) {
    assert.deepEqual(
      Object.getOwnPropertyDescriptor(Object.prototype, wordId),
      prototypeDescriptors[index],
    );
  }
  assert.equal(Object.hasOwn(Object.prototype, "meaning"), false);
});

test("diagnostic results remain copied and independent by profile and track", async () => {
  const {
    addProfile,
    createInitialState,
    setDiagnosticResult,
  } = await loadProgress();
  let state = addProfile(
    createInitialState(),
    { id: "a", name: "Ester", avatar: "sun" },
    NOW,
  );
  state = addProfile(
    state,
    { id: "b", name: "Child 2", avatar: "wave" },
    NOW,
  );
  const result = { score: 4, supportLevel: "standard" as const };
  const beforeDiagnostic = state;

  state = setDiagnosticResult(state, "a", "meaning", result);

  assert.equal(beforeDiagnostic.profiles.a.diagnostics.meaning, null);
  assert.notStrictEqual(state.profiles.a.diagnostics.meaning, result);
  result.score = 0;
  assert.deepEqual(state.profiles.a.diagnostics.meaning, {
    score: 4,
    supportLevel: "standard",
  });
  assert.equal(state.profiles.a.diagnostics.phonics, null);
  assert.deepEqual(state.profiles.b.diagnostics, {
    meaning: null,
    phonics: null,
  });

  const meaningState = state;
  state = setDiagnosticResult(state, "a", "phonics", {
    score: 3,
    supportLevel: "standard",
  });
  assert.deepEqual(
    state.profiles.a.diagnostics.meaning,
    meaningState.profiles.a.diagnostics.meaning,
  );
  assert.deepEqual(state.profiles.a.diagnostics.phonics, {
    score: 3,
    supportLevel: "standard",
  });

  const beforeRejectedResults = state;
  assert.throws(
    () =>
      setDiagnosticResult(
        state,
        "a",
        "listening" as never,
        null as never,
      ),
    hasMessage("INVALID_DIAGNOSTIC:listening"),
  );
  assert.throws(
    () =>
      setDiagnosticResult(state, "a", "meaning", {
        score: 99,
        supportLevel: "challenge",
      }),
    hasMessage("INVALID_DIAGNOSTIC_SCORE:meaning:99"),
  );
  assert.throws(
    () =>
      setDiagnosticResult(state, "a", "meaning", {
        score: 0,
        supportLevel: "standard",
      }),
    hasMessage("INVALID_DIAGNOSTIC_RESULT:meaning"),
  );
  for (const invalidResult of [
    null,
    "invalid",
    { score: 4, supportLevel: "expert" },
  ]) {
    assert.throws(
      () =>
        setDiagnosticResult(
          state,
          "a",
          "meaning",
          invalidResult as never,
        ),
      hasMessage("INVALID_DIAGNOSTIC_RESULT:meaning"),
    );
  }
  assert.strictEqual(state, beforeRejectedResults);
});

test("placement drafts are copied, frozen, and isolated by profile", async () => {
  const {
    addProfile,
    awardCrown,
    createInitialState,
    recordAnswer,
    setPlacementSession,
    setPlacementSummary,
  } = await loadProgress();
  let state = addProfile(
    createInitialState(),
    { id: "a", name: "Ester", avatar: "sun" },
    NOW,
  );
  state = addProfile(
    state,
    { id: "b", name: "Child 2", avatar: "wave" },
    NOW,
  );
  const previousPlacement = {
    version: 5,
    totalScore: 61,
    bandScores: [12, 10, 13, 15, 11],
    blockScores: [16, 16, 15, 14],
    recommendedBandId: 4,
    recommendedLevelId: 37,
    completedAt: NOW,
  } as const;
  state = setPlacementSummary(state, "a", previousPlacement);
  state = awardCrown(state, "a", 5);
  state = recordAnswer(state, {
    profileId: "a",
    wordId: "a2-boat",
    track: "meaning",
    correct: true,
    answeredAt: NOW,
  });

  const wordIds = Array.from({ length: 80 }, (_, index) => `word-${index + 1}`);
  const bandScores: [number, number, number, number, number] = [3, 2, 2, 1, 1];
  const blockScores: [number, number, number, number] = [9, 0, 0, 0];
  const draft = {
    version: 5 as const,
    wordIds,
    index: 15,
    bandScores,
    blockScores,
  };
  const beforeDraft = state;
  const otherProfileBeforeDraft = state.profiles.b;

  state = setPlacementSession(state, "a", draft);

  const savedDraft = state.profiles.a.placementSession;
  assert.equal(beforeDraft.profiles.a.placementSession, null);
  assert.notStrictEqual(state, beforeDraft);
  assert.notStrictEqual(state.profiles.a, beforeDraft.profiles.a);
  assert.strictEqual(state.profiles.b, otherProfileBeforeDraft);
  assert.equal(state.profiles.b.placementSession, null);
  assert.notEqual(savedDraft, null);
  assert.notStrictEqual(savedDraft, draft);
  assert.notStrictEqual(savedDraft?.wordIds, wordIds);
  assert.notStrictEqual(savedDraft?.bandScores, bandScores);
  assert.notStrictEqual(savedDraft?.blockScores, blockScores);
  assert.equal(Object.isFrozen(savedDraft), true);
  assert.equal(Object.isFrozen(savedDraft?.wordIds), true);
  assert.equal(Object.isFrozen(savedDraft?.bandScores), true);
  assert.equal(Object.isFrozen(savedDraft?.blockScores), true);

  wordIds[0] = "changed-word";
  bandScores[0] = 0;
  blockScores[0] = 0;
  draft.index = 79;
  assert.equal(savedDraft?.wordIds[0], "word-1");
  assert.equal(savedDraft?.bandScores[0], 3);
  assert.equal(savedDraft?.blockScores[0], 9);
  assert.equal(savedDraft?.index, 15);
  assert.deepEqual(state.profiles.a.placement, previousPlacement);
  assert.deepEqual(state.profiles.a.crowns, [5]);
  assert.equal(state.profiles.a.progress["a2-boat"].meaning.mastery, 1);

  const secondDraft = {
    version: 5 as const,
    wordIds: Array.from({ length: 80 }, (_, index) => `second-${index + 1}`),
    index: 4,
    bandScores: [1, 0, 0, 0, 0] as const,
    blockScores: [1, 0, 0, 0] as const,
  };
  const firstProfileBeforeSecondDraft = state.profiles.a;
  state = setPlacementSession(state, "b", secondDraft);
  assert.strictEqual(state.profiles.a, firstProfileBeforeSecondDraft);
  assert.notStrictEqual(
    state.profiles.a.placementSession,
    state.profiles.b.placementSession,
  );

  const beforeCompletedPlacement = state;
  const completedPlacement = {
    version: 5,
    totalScore: 10,
    bandScores: [2, 2, 2, 2, 2],
    blockScores: [10, 0, 0, 0],
    recommendedBandId: 1,
    recommendedLevelId: 1,
    completedAt: "2026-07-12T12:00:00.000Z",
  } as const;
  state = setPlacementSummary(state, "a", completedPlacement);
  assert.notStrictEqual(state, beforeCompletedPlacement);
  assert.equal(state.profiles.a.placementSession, null);
  assert.notEqual(beforeCompletedPlacement.profiles.a.placementSession, null);
  assert.strictEqual(
    state.profiles.b.placementSession,
    beforeCompletedPlacement.profiles.b.placementSession,
  );
  assert.deepEqual(state.profiles.a.placement, completedPlacement);
  assert.deepEqual(state.profiles.a.crowns, [5]);
  assert.equal(state.profiles.a.progress["a2-boat"].meaning.mastery, 1);

  const beforeClearingSecondDraft = state;
  state = setPlacementSession(state, "b", null);
  assert.equal(state.profiles.b.placementSession, null);
  assert.notEqual(beforeClearingSecondDraft.profiles.b.placementSession, null);
  assert.deepEqual(state.profiles.a.placement, completedPlacement);

  const beforeMissingProfile = state;
  assert.throws(
    () => setPlacementSession(state, "missing", draft),
    hasMessage("PROFILE_NOT_FOUND:missing"),
  );
  assert.strictEqual(state, beforeMissingProfile);
});

test("placement unlocks a starting level and crowns unlock the next level", async () => {
  const {
    addProfile,
    awardCrown,
    createInitialState,
    setPlacementSummary,
  } = await loadProgress();
  let state = addProfile(
    createInitialState(),
    { id: "ester", name: "Ester", avatar: "sun" },
    NOW,
  );
  assert.equal(state.version, 4);
  assert.deepEqual(state.profiles.ester.placement, null);
  assert.deepEqual(state.profiles.ester.placementSession, null);
  assert.equal(state.profiles.ester.unlockedThrough, 1);
  assert.deepEqual(state.profiles.ester.crowns, []);

  const previousFiftyQuestionSummary = {
    version: 3,
    totalScore: 31,
    bandScores: [10, 8, 7, 4, 2],
    recommendedBandId: 3,
    recommendedLevelId: 27,
    completedAt: NOW,
  } as const;
  state = {
    ...state,
    profiles: {
      ...state.profiles,
      ester: {
        ...state.profiles.ester,
        placement: previousFiftyQuestionSummary,
      },
    },
  };

  const summary = {
    version: 5,
    totalScore: 52,
    bandScores: [12, 10, 12, 10, 8],
    blockScores: [13, 13, 13, 13],
    recommendedBandId: 3,
    recommendedLevelId: 27,
    completedAt: NOW,
  } as const;
  state = setPlacementSummary(state, "ester", summary);
  assert.deepEqual(state.profiles.ester.placement, summary);
  assert.deepEqual(
    state.profiles.ester.priorPlacement,
    previousFiftyQuestionSummary,
  );
  assert.notStrictEqual(state.profiles.ester.placement, summary);
  assert.equal(state.profiles.ester.unlockedThrough, 27);
  assert.throws(
    () => setPlacementSummary(state, "ester", {
      ...summary,
      recommendedBandId: 1,
      recommendedLevelId: 1,
    }),
    hasMessage("INVALID_PLACEMENT_SUMMARY"),
  );

  state = awardCrown(state, "ester", 27);
  assert.deepEqual(state.profiles.ester.crowns, [27]);
  assert.equal(state.profiles.ester.unlockedThrough, 28);
  const duplicate = awardCrown(state, "ester", 27);
  assert.deepEqual(duplicate.profiles.ester.crowns, [27]);
  assert.equal(duplicate.profiles.ester.unlockedThrough, 28);

  const lowerRetest = setPlacementSummary(duplicate, "ester", {
    ...summary,
    totalScore: 10,
    bandScores: [2, 2, 2, 2, 2],
    blockScores: [10, 0, 0, 0],
    recommendedBandId: 1,
    recommendedLevelId: 1,
  });
  assert.equal(lowerRetest.profiles.ester.unlockedThrough, 28);
  assert.deepEqual(lowerRetest.profiles.ester.crowns, [27]);

  assert.throws(
    () => awardCrown(state, "ester", 50),
    hasMessage("INVALID_LEVEL_ID:50"),
  );
});

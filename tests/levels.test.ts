import assert from "node:assert/strict";
import test from "node:test";
import { buildCardIndex } from "../lib/content/card-index";
import type { ChildProfile } from "../lib/learning/progress";

const loadLevels = () => import("../lib/learning/levels");

const hasMessage = (expected: string) => (error: unknown): boolean =>
  error instanceof Error && error.message === expected;

function profileWithMeaningProgress(
  progress: Readonly<Record<string, Readonly<{
    mastery: 0 | 1 | 2 | 3;
    attempts: number;
    nextReviewAt: string | null;
  }>>>,
): ChildProfile {
  return {
    id: "ester",
    name: "Ester",
    avatar: "sun",
    createdAt: "2026-07-11T12:00:00Z",
    diagnostics: { meaning: null, phonics: null },
    placement: null,
    priorPlacement: null,
    legacyPlacement: null,
    placementSession: null,
    unlockedThrough: 1,
    crowns: [],
    progress: Object.fromEntries(
      Object.entries(progress).map(([wordId, meaning]) => [
        wordId,
        {
          meaning,
          listening: { mastery: 0, attempts: 0, nextReviewAt: null },
          phonics: { mastery: 0, attempts: 0, nextReviewAt: null },
          spelling: { mastery: 0, attempts: 0, nextReviewAt: null },
        },
      ]),
    ),
  };
}

test("round and challenge thresholds follow the approved percentages", async () => {
  const {
    MASTERED_AT,
    canOpenChallenge,
    challengeQuestionCount,
    passedChallenge,
    practiceQuestionCount,
    requiredChallengeCorrect,
    requiredMasteredForChallenge,
    requiredPracticeCorrect,
  } = await loadLevels();

  assert.equal(MASTERED_AT, 2);
  assert.equal(practiceQuestionCount(5), 5);
  assert.equal(practiceQuestionCount(25), 25);
  assert.equal(practiceQuestionCount(30), 30);
  assert.equal(practiceQuestionCount(35), 35);
  assert.equal(practiceQuestionCount(40), 40);
  assert.equal(practiceQuestionCount(50), 50);
  assert.equal(practiceQuestionCount(22), 22);
  assert.equal(challengeQuestionCount(5), 2);
  assert.equal(challengeQuestionCount(25), 8);
  assert.equal(challengeQuestionCount(30), 9);
  assert.equal(challengeQuestionCount(35), 11);
  assert.equal(challengeQuestionCount(40), 12);
  assert.equal(challengeQuestionCount(50), 15);
  assert.equal(challengeQuestionCount(22), 7);
  assert.equal(requiredChallengeCorrect(2), 2);
  assert.equal(requiredChallengeCorrect(8), 7);
  assert.equal(requiredChallengeCorrect(15), 12);
  assert.equal(requiredPracticeCorrect(25), 23);
  assert.equal(requiredPracticeCorrect(30), 28);
  assert.equal(requiredMasteredForChallenge(25), 20);
  assert.equal(requiredMasteredForChallenge(30), 24);
  assert.equal(passedChallenge(7, 8), true);
  assert.equal(passedChallenge(6, 8), false);
  assert.equal(
    canOpenChallenge({
      seen: 25,
      firstPassAttempts: 25,
      firstPassCorrect: 23,
      mastered: 0,
      total: 25,
    }),
    true,
  );
  assert.equal(
    canOpenChallenge({
      seen: 25,
      firstPassAttempts: 25,
      firstPassCorrect: 22,
      mastered: 0,
      total: 25,
    }),
    false,
  );
  assert.equal(
    canOpenChallenge({
      seen: 25,
      firstPassAttempts: 0,
      firstPassCorrect: 0,
      mastered: 20,
      total: 25,
    }),
    true,
  );
  assert.equal(
    canOpenChallenge({
      seen: 25,
      firstPassAttempts: 0,
      firstPassCorrect: 0,
      mastered: 19,
      total: 25,
    }),
    false,
  );
});

test("practice and challenge prioritize weak words without duplicates", async () => {
  const { buildChallengeWordIds, buildPracticeWordIds } = await loadLevels();
  const wordIds = ["a2-a", "a2-b", "a2-c", "a2-d", "a2-e"] as const;
  const profile = profileWithMeaningProgress({
    "a2-a": { mastery: 2, attempts: 2, nextReviewAt: "2026-07-20" },
    "a2-b": { mastery: 0, attempts: 1, nextReviewAt: "2026-07-11" },
    "a2-c": { mastery: 1, attempts: 1, nextReviewAt: "2026-07-12" },
    "a2-d": { mastery: 3, attempts: 4, nextReviewAt: "2026-07-20" },
  });
  const snapshot = structuredClone(profile);

  const practice = buildPracticeWordIds(wordIds, profile, () => 0.5);
  assert.equal(practice.length, 5);
  assert.equal(new Set(practice).size, 5);
  assert.equal(practice[0], "a2-e");
  assert.equal(practice[1], "a2-b");
  assert.ok(Object.isFrozen(practice));

  const challenge = buildChallengeWordIds(wordIds, profile, () => 0.5);
  assert.equal(challenge.length, 2);
  assert.equal(new Set(challenge).size, 2);
  assert.equal(challenge[0], "a2-b");
  assert.equal(challenge[1], "a2-e");
  assert.deepEqual(profile, snapshot);
  assert.deepEqual(wordIds, ["a2-a", "a2-b", "a2-c", "a2-d", "a2-e"]);
});

test("a 23-of-25 first pass sends every wrong word and the weakest words into challenge", async () => {
  const { buildChallengeWordIds } = await loadLevels();
  const wordIds = Array.from({ length: 25 }, (_, index) => `a2-word-${index + 1}`);
  const profile = profileWithMeaningProgress(
    Object.fromEntries(
      wordIds.map((wordId, index) => [
        wordId,
        index < 2
          ? { mastery: 0, attempts: 1, nextReviewAt: "2026-07-26" }
          : index === 2
            ? { mastery: 1, attempts: 3, nextReviewAt: "2026-07-26" }
            : { mastery: 1, attempts: 1, nextReviewAt: "2026-07-26" },
      ]),
    ),
  );

  const challenge = buildChallengeWordIds(wordIds, profile, () => 0.5);

  assert.equal(challenge.length, 8);
  assert.equal(new Set(challenge).size, 8);
  assert.deepEqual(challenge.slice(0, 3), [
    "a2-word-1",
    "a2-word-2",
    "a2-word-3",
  ]);
});

test("practice covers every card in a full level", async () => {
  const { buildPracticeWordIds } = await loadLevels();
  const { LEVELS } = await import("../lib/content/levels");
  const wordIds = Array.from({ length: 25 }, (_, index) => `a2-word-${index + 1}`);
  const profile = profileWithMeaningProgress({});

  const practice = buildPracticeWordIds(wordIds, profile, () => 0.5);

  assert.equal(practice.length, 25);
  assert.deepEqual(new Set(practice), new Set(wordIds));
  assert.deepEqual(
    LEVELS.map(({ wordIds: levelWordIds }) =>
      buildPracticeWordIds(levelWordIds, profile, () => 0.5).length
    ),
    [
      ...Array(10).fill(25),
      ...Array(10).fill(30),
      ...Array(10).fill(35),
      ...Array(10).fill(40),
      ...Array(8).fill(50),
      22,
    ],
  );
});

test("selected card ids rotate to question variants by card attempts", async () => {
  const { resolveQuestionIds } = await loadLevels();
  const index = buildCardIndex([
    { id: "a2-may-n", cardId: "a2-may" },
    { id: "a2-may-modal-v", cardId: "a2-may" },
    { id: "a2-boat", cardId: "a2-boat" },
  ]);
  const profile = profileWithMeaningProgress({
    "a2-may": { mastery: 1, attempts: 1, nextReviewAt: "2026-07-12" },
  });

  const questionIds = resolveQuestionIds(
    ["a2-may", "a2-boat"],
    profile,
    index,
  );

  assert.deepEqual(questionIds, ["a2-may-modal-v", "a2-boat"]);
  assert.ok(Object.isFrozen(questionIds));
  assert.equal(profile.progress["a2-may"]?.meaning.attempts, 1);
});

test("level rules reject malformed counts and duplicate word ids", async () => {
  const {
    buildPracticeWordIds,
    canOpenChallenge,
    challengeQuestionCount,
    passedChallenge,
    practiceQuestionCount,
    requiredMasteredForChallenge,
    requiredPracticeCorrect,
  } = await loadLevels();
  const profile = profileWithMeaningProgress({});

  for (const count of [0, -1, 1.5, Number.NaN]) {
    assert.throws(
      () => practiceQuestionCount(count),
      hasMessage("INVALID_LEVEL_WORD_COUNT"),
    );
    assert.throws(
      () => challengeQuestionCount(count),
      hasMessage("INVALID_LEVEL_WORD_COUNT"),
    );
    assert.throws(
      () => requiredPracticeCorrect(count),
      hasMessage("INVALID_LEVEL_WORD_COUNT"),
    );
    assert.throws(
      () => requiredMasteredForChallenge(count),
      hasMessage("INVALID_LEVEL_WORD_COUNT"),
    );
  }
  assert.throws(
    () =>
      canOpenChallenge({
        seen: 26,
        firstPassAttempts: 25,
        firstPassCorrect: 23,
        mastered: 0,
        total: 25,
      }),
    hasMessage("INVALID_CHALLENGE_PROGRESS"),
  );
  assert.throws(
    () => passedChallenge(3, 2),
    hasMessage("INVALID_CHALLENGE_SCORE"),
  );
  assert.throws(
    () => buildPracticeWordIds(["a2-a", "a2-a"], profile),
    hasMessage("INVALID_LEVEL_WORD_IDS"),
  );
});

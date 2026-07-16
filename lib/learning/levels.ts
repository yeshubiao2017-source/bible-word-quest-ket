import {
  questionIdForCard,
  type CardIndex,
  type CardVariant,
} from "../content/card-index";
import type { ChildProfile, TrackProgress } from "./progress";

export const MASTERED_AT = 2;

type ChallengeProgress = Readonly<{
  seen: number;
  mastered: number;
  total: number;
}>;

const blankMeaning: TrackProgress = Object.freeze({
  mastery: 0,
  attempts: 0,
  nextReviewAt: null,
});

function requirePositiveInteger(value: number): number {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error("INVALID_LEVEL_WORD_COUNT");
  }
  return value;
}

function validateWordIds(wordIds: readonly string[]): void {
  if (
    !Array.isArray(wordIds) ||
    wordIds.length === 0 ||
    wordIds.some(
      (wordId) =>
        typeof wordId !== "string" ||
        wordId.length === 0 ||
        wordId !== wordId.trim(),
    ) ||
    new Set(wordIds).size !== wordIds.length
  ) {
    throw new Error("INVALID_LEVEL_WORD_IDS");
  }
}

function meaningProgress(
  profile: ChildProfile,
  wordId: string,
): TrackProgress {
  if (!Object.hasOwn(profile.progress, wordId)) return blankMeaning;
  return profile.progress[wordId]?.meaning ?? blankMeaning;
}

function randomValue(rng: () => number): number {
  const value = rng();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new Error(`INVALID_RNG:${value}`);
  }
  return value;
}

function prioritizedIds(
  wordIds: readonly string[],
  profile: ChildProfile,
  rng: () => number,
): string[] {
  return wordIds
    .map((wordId) => ({
      wordId,
      progress: meaningProgress(profile, wordId),
      tieBreaker: randomValue(rng),
    }))
    .sort((left, right) => {
      if (left.progress.mastery !== right.progress.mastery) {
        return left.progress.mastery - right.progress.mastery;
      }
      if (left.progress.attempts !== right.progress.attempts) {
        return left.progress.attempts - right.progress.attempts;
      }
      const leftDate = left.progress.nextReviewAt ?? "9999-12-31";
      const rightDate = right.progress.nextReviewAt ?? "9999-12-31";
      const dateOrder = leftDate.localeCompare(rightDate);
      if (dateOrder !== 0) return dateOrder;
      return left.tieBreaker - right.tieBreaker;
    })
    .map(({ wordId }) => wordId);
}

export function practiceQuestionCount(total: number): number {
  return Math.min(10, requirePositiveInteger(total));
}

export function challengeQuestionCount(total: number): number {
  return Math.ceil(requirePositiveInteger(total) * 0.3);
}

export function requiredChallengeCorrect(totalQuestions: number): number {
  return Math.ceil(requirePositiveInteger(totalQuestions) * 0.8);
}

export function passedChallenge(
  correct: number,
  totalQuestions: number,
): boolean {
  if (
    !Number.isSafeInteger(totalQuestions) ||
    totalQuestions < 1 ||
    !Number.isSafeInteger(correct) ||
    correct < 0 ||
    correct > totalQuestions
  ) {
    throw new Error("INVALID_CHALLENGE_SCORE");
  }
  return correct >= requiredChallengeCorrect(totalQuestions);
}

export function canOpenChallenge({
  seen,
  mastered,
  total,
}: ChallengeProgress): boolean {
  if (
    !Number.isSafeInteger(total) ||
    total < 1 ||
    !Number.isSafeInteger(seen) ||
    seen < 0 ||
    seen > total ||
    !Number.isSafeInteger(mastered) ||
    mastered < 0 ||
    mastered > seen
  ) {
    throw new Error("INVALID_CHALLENGE_PROGRESS");
  }
  return seen === total && mastered / total >= 0.7;
}

export function buildPracticeWordIds(
  levelWordIds: readonly string[],
  profile: ChildProfile,
  rng: () => number = Math.random,
): readonly string[] {
  validateWordIds(levelWordIds);
  return Object.freeze(
    prioritizedIds(levelWordIds, profile, rng).slice(
      0,
      practiceQuestionCount(levelWordIds.length),
    ),
  );
}

export function buildChallengeWordIds(
  levelWordIds: readonly string[],
  profile: ChildProfile,
  rng: () => number = Math.random,
): readonly string[] {
  validateWordIds(levelWordIds);
  const count = challengeQuestionCount(levelWordIds.length);
  const weakCount = Math.ceil(count / 2);
  const prioritized = prioritizedIds(levelWordIds, profile, rng);
  const weak = prioritized.slice(0, weakCount);
  const remaining = prioritizedIds(
    levelWordIds.filter((wordId) => !weak.includes(wordId)),
    profile,
    rng,
  ).slice(0, count - weak.length);
  return Object.freeze([...weak, ...remaining]);
}

export function resolveQuestionIds<T extends CardVariant>(
  cardIds: readonly string[],
  profile: ChildProfile,
  cardIndex: CardIndex<T>,
): readonly string[] {
  validateWordIds(cardIds);
  return Object.freeze(
    cardIds.map((cardId) =>
      questionIdForCard(
        cardIndex,
        cardId,
        meaningProgress(profile, cardId).attempts,
      ),
    ),
  );
}

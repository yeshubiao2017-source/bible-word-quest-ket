import type { ManualBibleStoryReviewBasis } from "./types";

/** Merge manually reviewed B-class decisions and reject duplicate question IDs. */
export function mergeManualReviewBases(
  ...modules: readonly ManualBibleStoryReviewBasis[]
): ManualBibleStoryReviewBasis {
  const merged: Record<string, string> = {};
  for (const reviewModule of modules) {
    for (const [id, basis] of Object.entries(reviewModule)) {
      if (merged[id]) {
        throw new Error(`DUPLICATE_MANUAL_BIBLE_STORY_REVIEW:${id}`);
      }
      if (!basis.trim()) {
        throw new Error(`EMPTY_MANUAL_BIBLE_STORY_REVIEW:${id}`);
      }
      merged[id] = basis;
    }
  }
  return Object.freeze(merged);
}

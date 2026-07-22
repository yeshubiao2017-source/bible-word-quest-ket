import type { BibleStoryContextOverrides } from "./types";
import { LEVEL_11_20_BIBLE_STORY_CONTEXT_OVERRIDES } from "./level-11-20";
import { LEVEL_21_30_BIBLE_STORY_CONTEXT_OVERRIDES } from "./level-21-30";
import { LEVEL_31_40_BIBLE_STORY_CONTEXT_OVERRIDES } from "./level-31-40";
import { LEVEL_37_PILOT_BIBLE_STORY_CONTEXT_OVERRIDES } from "./level-37-pilot";
import { LEVEL_37_PILOT_MANUAL_BIBLE_STORY_REVIEW_BASIS } from "./level-37-pilot";
import {
  LEVEL_31_34_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_31_34_MANUAL_BIBLE_STORY_REVIEW_BASIS,
} from "./level-31-34-manual";
import {
  LEVEL_35_36_38_40_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_35_36_38_40_MANUAL_BIBLE_STORY_REVIEW_BASIS,
} from "./level-35-36-38-40-manual";
import {
  LEVEL_41_44_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_41_44_MANUAL_BIBLE_STORY_REVIEW_BASIS,
} from "./level-41-44-manual";
import {
  LEVEL_45_49_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_45_49_MANUAL_BIBLE_STORY_REVIEW_BASIS,
} from "./level-45-49-manual";
import { LEVEL_41_49_BIBLE_STORY_CONTEXTS } from "./level-41-49";
import { mergeManualReviewBases } from "./manual-review";
import type { ManualBibleStoryReviewBasis } from "./types";

/**
 * Reviewed story-context modules are added here by level range.
 *
 * Keeping the modules separate makes every batch independently reviewable and
 * avoids changing the frozen curriculum-source records.
 */
function mergeOverrides(
  ...modules: readonly BibleStoryContextOverrides[]
): BibleStoryContextOverrides {
  const merged: Record<string, BibleStoryContextOverrides[string]> = {};
  for (const contextModule of modules) {
    for (const [id, context] of Object.entries(contextModule)) {
      if (merged[id]) {
        throw new Error(`DUPLICATE_BIBLE_STORY_CONTEXT:${id}`);
      }
      merged[id] = context;
    }
  }
  return Object.freeze(merged);
}

export const BIBLE_STORY_CONTEXT_OVERRIDES = mergeOverrides(
  LEVEL_11_20_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_21_30_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_31_40_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_31_34_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_35_36_38_40_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_37_PILOT_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_41_49_BIBLE_STORY_CONTEXTS,
  LEVEL_41_44_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES,
  LEVEL_45_49_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES,
);

export const MANUAL_BIBLE_STORY_REVIEW_BASIS: ManualBibleStoryReviewBasis =
  mergeManualReviewBases(
    LEVEL_31_34_MANUAL_BIBLE_STORY_REVIEW_BASIS,
    LEVEL_35_36_38_40_MANUAL_BIBLE_STORY_REVIEW_BASIS,
    LEVEL_37_PILOT_MANUAL_BIBLE_STORY_REVIEW_BASIS,
    LEVEL_41_44_MANUAL_BIBLE_STORY_REVIEW_BASIS,
    LEVEL_45_49_MANUAL_BIBLE_STORY_REVIEW_BASIS,
  );

for (const id of Object.keys(MANUAL_BIBLE_STORY_REVIEW_BASIS)) {
  if (!BIBLE_STORY_CONTEXT_OVERRIDES[id]) {
    throw new Error(`MANUAL_REVIEW_WITHOUT_BIBLE_STORY_CONTEXT:${id}`);
  }
}

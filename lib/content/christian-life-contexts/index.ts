import { LEVEL_37_CHRISTIAN_LIFE_CONTEXT_SENTENCES } from "./level-37";
import { LEVEL_31_34_CHRISTIAN_LIFE_CONTEXT_OVERRIDES } from "./level-31-34";
import { LEVEL_35_36_38_40_CHRISTIAN_LIFE_CONTEXT_OVERRIDES } from "./level-35-36-38-40";
import { LEVEL_41_44_CHRISTIAN_LIFE_CONTEXT_SENTENCES } from "./level-41-44";
import { LEVEL_45_49_CHRISTIAN_LIFE_CONTEXT_SENTENCES } from "./level-45-49";
import { SENSE_ALIGNMENT_31_46_CHRISTIAN_LIFE_CONTEXT_OVERRIDES } from "./sense-alignment-31-46";
import type { ChristianLifeContextOverrides } from "./types";

/**
 * Reviewed Christian-life context modules are added here by runtime level range.
 *
 * A central merge makes duplicate question IDs fail during module loading rather
 * than silently choosing whichever batch happens to be imported first.
 */
function mergeOverrides(
  ...modules: readonly ChristianLifeContextOverrides[]
): ChristianLifeContextOverrides {
  const merged: Record<string, ChristianLifeContextOverrides[string]> = {};
  for (const contextModule of modules) {
    for (const [id, context] of Object.entries(contextModule)) {
      if (merged[id]) {
        throw new Error(`DUPLICATE_CHRISTIAN_LIFE_CONTEXT:${id}`);
      }
      merged[id] = context;
    }
  }
  return Object.freeze(merged);
}

export const CHRISTIAN_LIFE_CONTEXT_OVERRIDES = mergeOverrides(
  LEVEL_31_34_CHRISTIAN_LIFE_CONTEXT_OVERRIDES,
  LEVEL_35_36_38_40_CHRISTIAN_LIFE_CONTEXT_OVERRIDES,
  LEVEL_37_CHRISTIAN_LIFE_CONTEXT_SENTENCES,
  LEVEL_41_44_CHRISTIAN_LIFE_CONTEXT_SENTENCES,
  LEVEL_45_49_CHRISTIAN_LIFE_CONTEXT_SENTENCES,
  SENSE_ALIGNMENT_31_46_CHRISTIAN_LIFE_CONTEXT_OVERRIDES,
);

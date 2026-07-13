import assert from "node:assert/strict";
import test from "node:test";
import rawSelection from "../data/game/cambridge-a2-250-selection.json";
import { parseSelection } from "../lib/content/selection";
import { ALL_WORD_SEEDS, WORD_SEED_LEVELS } from "../lib/content/word-seeds";

test("all ten seed levels are complete, unique, and exactly match the reviewed selection", () => {
  const selection = parseSelection(rawSelection);
  assert.equal(ALL_WORD_SEEDS.length, 250);
  assert.equal(new Set(ALL_WORD_SEEDS.map(({ id }) => id)).size, 250);
  for (const [index, seeds] of WORD_SEED_LEVELS.entries()) {
    assert.equal(seeds.length, 25);
    assert.equal(new Set(seeds.map(({ meaningZh }) => meaningZh)).size, 25);
    for (const seed of seeds) {
      const row = selection.find(({ gameWordId }) => gameWordId === seed.id);
      assert.ok(row);
      assert.equal(row.levelId, index + 1);
      assert.equal(seed.sourceStableId, row.sourceStableId);
      assert.equal(seed.coverageStatus, "matched");
      assert.equal(seed.placementRepresentative === true, row.placementRepresentative);
      assert.ok(
        seed.contextSentence.toLowerCase().includes(seed.word.toLowerCase()),
        `${seed.id} context must contain ${seed.word}`,
      );
      assert.match(seed.reference, / · simplified$/);
    }
  }
});

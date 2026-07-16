import assert from "node:assert/strict";
import test from "node:test";
import rawSelection from "../data/game/cambridge-a2-250-selection.json";
import { parseSelection } from "../lib/content/selection";
import { ALL_WORD_SEEDS, WORD_SEED_LEVELS } from "../lib/content/word-seeds";
import { defineFullLevelSeeds } from "../lib/content/word-seeds/define";

test("full level seeds keep question variants under their shared card", () => {
  const seeds = defineFullLevelSeeds(11, 2, [
    [
      "a2-aunt",
      "a2-aunt",
      "aunt",
      "n",
      "a parent's sister",
      "姑妈；姨妈",
      "My aunt helps at church on Sundays.",
      "faith-life",
      "family-life",
      "Faith-life context · original",
    ],
    [
      "a2-miss-n",
      "a2-miss",
      "Miss",
      "n",
      "a title for an unmarried woman",
      "小姐",
      "Miss Green welcomes the children at church.",
      "faith-life",
      "church-life",
      "Faith-life context · original",
    ],
    [
      "a2-miss-v",
      "a2-miss",
      "miss",
      "v",
      "to feel sad because someone is away",
      "想念",
      "I miss my friend when she is away.",
      "faith-life",
      "friendship",
      "Faith-life context · original",
    ],
  ]);

  assert.equal(seeds.length, 3);
  assert.equal(new Set(seeds.map(({ cardId }) => cardId)).size, 2);
  assert.deepEqual(
    seeds.map(({ id }) => id),
    ["a2-aunt", "a2-miss-n", "a2-miss-v"],
  );
  assert.deepEqual(seeds[0]?.acceptedSpellings, ["aunt"]);
  assert.equal(seeds[0]?.placementRepresentative, true);
  assert.equal(seeds[1]?.sourceStableId, "miss::n");
  assert.equal(seeds[2]?.sourceStableId, "miss::v");
  assert.ok(Object.isFrozen(seeds));
  assert.ok(seeds.every(Object.isFrozen));
  assert.ok(seeds.every(({ acceptedSpellings }) => Object.isFrozen(acceptedSpellings)));
});

test("full level seeds reject source fields that drift from the selection", () => {
  const valid = [
    "a2-aunt",
    "a2-aunt",
    "aunt",
    "n",
    "a parent's sister",
    "姑妈；姨妈",
    "My aunt helps at church on Sundays.",
    "faith-life",
    "family-life",
    "Faith-life context · original",
  ] as const;

  assert.throws(
    () =>
      defineFullLevelSeeds(11, 1, [
        [
          "a2-aunt",
          "a2-aunt",
          "uncle",
          "n",
          "a parent's sister",
          "姑妈；姨妈",
          "My aunt helps at church on Sundays.",
          "faith-life",
          "family-life",
          "Faith-life context · original",
        ],
      ]),
    /WORD_SEED_WORD_MISMATCH:a2-aunt/,
  );
  assert.throws(
    () => defineFullLevelSeeds(11, 2, [valid]),
    /WORD_SEED_CARD_COUNT:11:1:2/,
  );
});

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

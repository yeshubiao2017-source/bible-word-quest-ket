import assert from "node:assert/strict";
import test from "node:test";
import rawFullSelection from "../data/game/cambridge-a2-full-selection.json";
import { parseFullSelection } from "../lib/content/selection";
import { ALL_WORD_SEEDS, WORD_SEED_LEVELS } from "../lib/content/word-seeds";
import { defineFullLevelSeeds } from "../lib/content/word-seeds/define";

const selection = parseFullSelection(rawFullSelection);

test("full level seeds keep question variants under their approved candidate card", () => {
  const missRows = selection.filter(({ gameCardId }) => gameCardId === "a2-miss");
  const levelId = missRows[0]?.levelId;
  assert.equal(levelId, 22);
  assert.ok(missRows.every((row) => row.levelId === levelId));

  const seeds = defineFullLevelSeeds(levelId, 1, [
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
      "to be too late to catch transport",
      "错过",
      "Mia did not want to miss the bus to school.",
      "faith-life",
      "school-life",
      "Faith-life context · original",
    ],
  ]);

  assert.equal(seeds.length, 2);
  assert.equal(new Set(seeds.map(({ cardId }) => cardId)).size, 1);
  assert.deepEqual(
    seeds.map(({ id }) => id),
    ["a2-miss-n", "a2-miss-v"],
  );
  assert.equal(seeds[0]?.sourceStableId, "miss::n");
  assert.equal(seeds[1]?.sourceStableId, "miss::v");
  assert.deepEqual(
    seeds.map(({ placementRepresentative }) => placementRepresentative === true),
    missRows.map(({ placementRepresentative }) => placementRepresentative),
  );
  assert.ok(Object.isFrozen(seeds));
  assert.ok(seeds.every(Object.isFrozen));
  assert.ok(seeds.every(({ acceptedSpellings }) => Object.isFrozen(acceptedSpellings)));
});

test("full level seeds reject source fields that drift from the selection", () => {
  const aunt = selection.find(({ gameQuestionId }) => gameQuestionId === "a2-aunt");
  assert.ok(aunt);
  const valid = [
    "a2-aunt",
    "a2-aunt",
    "aunt",
    aunt.posRaw,
    "a parent's sister",
    "姑妈；姨妈",
    "My aunt helps at church on Sundays.",
    "faith-life",
    "family-life",
    "Faith-life context · original",
  ] as const;

  assert.throws(
    () =>
      defineFullLevelSeeds(aunt.levelId, 1, [
        [
          "a2-aunt",
          "a2-aunt",
          "uncle",
          aunt.posRaw,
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
    () => defineFullLevelSeeds(aunt.levelId, 2, [valid]),
    new RegExp(`WORD_SEED_CARD_COUNT:${aunt.levelId}:1:2`),
  );
});

test("duplicate visit questions retain one progress card after reordering", () => {
  const visits = ALL_WORD_SEEDS.filter(({ cardId }) => cardId === "a2-visit");
  const visitRows = selection.filter(({ gameCardId }) => gameCardId === "a2-visit");

  assert.deepEqual(new Set(visitRows.map(({ levelId }) => levelId)), new Set([26]));
  assert.equal(visits.length, 2);
  assert.equal(new Set(visits.map(({ cardId }) => cardId)).size, 1);
  assert.deepEqual(
    visits.map(({ id }) => id),
    ["a2-visit", "a2-visit-n"],
  );
  assert.deepEqual(
    visits.map(({ meaningZh }) => meaningZh),
    ["拜访", "一次拜访"],
  );
  assert.deepEqual(
    visits.map(({ sourceStableId }) => sourceStableId),
    ["visit::v", "visit::n"],
  );
});

test("all runtime seed modules match the approved candidate selection", () => {
  assert.equal(WORD_SEED_LEVELS.length, 49);
  assert.equal(ALL_WORD_SEEDS.length, 1727);
  assert.equal(new Set(ALL_WORD_SEEDS.map(({ id }) => id)).size, 1727);
  assert.equal(new Set(ALL_WORD_SEEDS.map(({ cardId }) => cardId)).size, 1722);

  const selectionByQuestionId = new Map(
    selection.map((row) => [row.gameQuestionId, row]),
  );
  for (const [index, seeds] of WORD_SEED_LEVELS.entries()) {
    const levelId = index + 1;
    const cardCount = new Set(seeds.map(({ cardId }) => cardId)).size;
    const expectedCardCount = levelId <= 10
      ? 25
      : levelId <= 20
      ? 30
      : levelId <= 30
      ? 35
      : levelId <= 40
      ? 40
      : levelId <= 48
      ? 50
      : 22;
    assert.equal(cardCount, expectedCardCount, `level ${levelId}`);
    for (const seed of seeds) {
      const row = selectionByQuestionId.get(seed.id);
      assert.ok(row);
      assert.equal(row.levelId, levelId);
      assert.equal(seed.cardId, row.gameCardId);
      assert.equal(seed.partOfSpeech, row.posRaw);
      assert.equal(seed.sourceStableId, row.sourceStableId);
      assert.equal(seed.coverageStatus, "matched");
      assert.equal(seed.placementRepresentative === true, row.placementRepresentative);
      assert.ok(
        seed.contextSentence.toLowerCase().includes(seed.word.toLowerCase()),
        `${seed.id} context must contain ${seed.word}`,
      );
      if (seed.contextKind === "bible-story") {
        assert.match(seed.reference, / · simplified$/);
      } else {
        assert.equal(seed.reference, "Faith-life context · original");
      }
    }
  }
});

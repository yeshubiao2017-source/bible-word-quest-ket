import assert from "node:assert/strict";
import test from "node:test";
import { BANDS, bandForLevel } from "../lib/learning/bands";
import { LEVELS } from "../lib/content/levels";
import { WORDS } from "../lib/content/words";
import { validateLevels } from "../lib/content/validate";

test("five bands cover all forty-nine levels without gaps", () => {
  assert.equal(BANDS.length, 5);
  assert.deepEqual(BANDS.map(({ id }) => id), [1, 2, 3, 4, 5]);
  assert.deepEqual(BANDS.map(({ levelIds }) => levelIds.length), [10, 10, 10, 10, 9]);
  assert.deepEqual(BANDS.flatMap(({ levelIds }) => levelIds),
    Array.from({ length: 49 }, (_, index) => index + 1));
  assert.equal(bandForLevel(1).id, 1);
  assert.equal(bandForLevel(10).id, 1);
  assert.equal(bandForLevel(11).id, 2);
  assert.equal(bandForLevel(49).id, 5);
  assert.throws(() => bandForLevel(50), /INVALID_LEVEL_ID:50/);
  assert.ok(Object.isFrozen(BANDS));
  assert.ok(BANDS.every(({ levelIds }) => Object.isFrozen(levelIds)));
});

test("forty-nine runtime levels use unique card ids and retain fifty placement anchors", () => {
  assert.equal(LEVELS.length, 49);
  assert.deepEqual(validateLevels(LEVELS, WORDS), []);
  assert.deepEqual(
    LEVELS.map(({ wordIds }) => wordIds.length),
    [
      ...Array<number>(10).fill(25),
      ...Array<number>(10).fill(30),
      ...Array<number>(10).fill(35),
      ...Array<number>(10).fill(40),
      ...Array<number>(8).fill(50),
      22,
    ],
  );
  assert.equal(
    new Set(LEVELS.flatMap(({ wordIds }) => wordIds)).size,
    1722,
  );
  assert.equal(
    LEVELS.flatMap(({ placementWordIds }) => placementWordIds).length,
    50,
  );
  assert.equal(
    LEVELS[25]?.wordIds.filter((cardId) => cardId === "a2-visit").length,
    1,
  );
});

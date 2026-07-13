import assert from "node:assert/strict";
import test from "node:test";

import { parseSelection } from "../lib/content/selection";

const validRow = {
  gameWordId: "a2-boat",
  headwordDisplay: "boat",
  posRaw: "n",
  sourceStableId: "boat::n",
  sourcePage: 5,
  levelId: 1,
  placementRepresentative: true,
  reviewStatus: "reviewed",
} as const;

test("selection parser returns an isolated frozen row array", () => {
  const mutableInput = [
    { ...validRow, headwordDisplay: String(validRow.headwordDisplay) },
  ];

  const parsed = parseSelection(mutableInput);
  mutableInput[0]!.headwordDisplay = "changed";

  assert.deepEqual(parsed, [validRow]);
  assert.ok(Object.isFrozen(parsed));
  assert.ok(Object.isFrozen(parsed[0]));
});

test("selection parser requires an array of plain objects with exact keys", () => {
  assert.throws(() => parseSelection(null), /selection must be an array/);
  assert.throws(() => parseSelection({}), /selection must be an array/);
  assert.throws(() => parseSelection([null]), /selection\[0\] must be a plain object/);
  assert.throws(() => parseSelection([[]]), /selection\[0\] must be a plain object/);
  assert.throws(
    () => parseSelection([Object.assign(Object.create({}), validRow)]),
    /selection\[0\] must be a plain object/,
  );
  assert.throws(
    () => parseSelection([{ ...validRow, extra: true }]),
    /selection\[0\] must contain exactly/,
  );
  const missingSourcePage = { ...validRow } as Record<string, unknown>;
  delete missingSourcePage.sourcePage;
  assert.throws(
    () => parseSelection([missingSourcePage]),
    /selection\[0\] must contain exactly/,
  );
});

test("selection parser rejects accessors and symbol-keyed data", () => {
  const accessorRow = { ...validRow } as Record<string, unknown>;
  Object.defineProperty(accessorRow, "headwordDisplay", {
    enumerable: true,
    get: () => "boat",
  });
  assert.throws(
    () => parseSelection([accessorRow]),
    /selection\[0\]\.headwordDisplay must be a data field/,
  );

  const symbolRow = { ...validRow, [Symbol("extra")]: true };
  assert.throws(
    () => parseSelection([symbolRow]),
    /selection\[0\] must contain exactly/,
  );
});

test("selection parser strictly validates strings, integers, booleans, and enums", () => {
  const invalidCases: ReadonlyArray<readonly [unknown, RegExp]> = [
    [{ ...validRow, gameWordId: " " }, /gameWordId must be a non-empty string/],
    [{ ...validRow, gameWordId: "Boat" }, /gameWordId must use the a2-/],
    [{ ...validRow, headwordDisplay: "\t" }, /headwordDisplay must be a non-empty string/],
    [{ ...validRow, posRaw: 7 }, /posRaw must be a non-empty string/],
    [{ ...validRow, sourceStableId: "boat--n" }, /sourceStableId must use the official :: format/],
    [{ ...validRow, sourcePage: 3 }, /sourcePage must be an integer from 4 to 23/],
    [{ ...validRow, sourcePage: 5.5 }, /sourcePage must be an integer from 4 to 23/],
    [{ ...validRow, levelId: 0 }, /levelId must be an integer from 1 to 10/],
    [{ ...validRow, levelId: 2.5 }, /levelId must be an integer from 1 to 10/],
    [{ ...validRow, placementRepresentative: "true" }, /placementRepresentative must be a boolean/],
    [{ ...validRow, reviewStatus: "pending" }, /reviewStatus must equal reviewed/],
  ];

  for (const [input, expected] of invalidCases) {
    assert.throws(() => parseSelection([input]), expected);
  }
});

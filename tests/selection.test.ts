import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

type SelectionRow = Readonly<{
  gameWordId: string;
  headwordDisplay: string;
  posRaw: string;
  sourceStableId: string;
  sourcePage: number;
  levelId: number;
  placementRepresentative: boolean;
  reviewStatus: "reviewed";
}>;

type MasterEntry = Readonly<{
  stableId: string;
  headwordDisplay: string;
  posRaw: string;
  sourcePage: number;
}>;

const selectionPath = resolve(
  "data/game/cambridge-a2-250-selection.json",
);
const privateMasterPath = resolve(
  "data/derived/private/cambridge-a2-2025-entries.json",
);

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

function loadSelection(): readonly SelectionRow[] {
  assert.equal(
    existsSync(selectionPath),
    true,
    "250-word selection file must exist",
  );
  const value = readJson(selectionPath);
  assert.ok(Array.isArray(value), "selection must be a JSON array");
  return value as readonly SelectionRow[];
}

test("250-word selection has ten reviewed levels and five representatives per level", () => {
  const selection = loadSelection();
  const expectedKeys = [
    "gameWordId",
    "headwordDisplay",
    "levelId",
    "placementRepresentative",
    "posRaw",
    "reviewStatus",
    "sourcePage",
    "sourceStableId",
  ].sort();

  assert.equal(selection.length, 250);
  assert.equal(new Set(selection.map(({ gameWordId }) => gameWordId)).size, 250);
  assert.equal(
    new Set(selection.map(({ sourceStableId }) => sourceStableId)).size,
    250,
  );

  for (const [index, row] of selection.entries()) {
    assert.deepEqual(Object.keys(row).sort(), expectedKeys, `selection[${index}]`);
    assert.match(row.gameWordId, /^a2-[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(row.headwordDisplay.length > 0);
    assert.ok(row.posRaw.length > 0);
    assert.ok(Number.isInteger(row.sourcePage));
    assert.ok(row.sourcePage >= 4 && row.sourcePage <= 23);
    assert.ok(Number.isInteger(row.levelId));
    assert.ok(row.levelId >= 1 && row.levelId <= 10);
    assert.equal(typeof row.placementRepresentative, "boolean");
    assert.equal(row.reviewStatus, "reviewed");
    assert.match(row.sourceStableId, /::/);
    assert.doesNotMatch(row.sourceStableId, /--/);
  }

  for (let levelId = 1; levelId <= 10; levelId += 1) {
    const level = selection.filter((row) => row.levelId === levelId);
    assert.equal(level.length, 25, `level ${levelId} must contain 25 words`);
    assert.equal(
      level.filter(({ placementRepresentative }) => placementRepresentative)
        .length,
      5,
      `level ${levelId} must contain 5 placement representatives`,
    );
  }
});

test(
  "selection joins the private Cambridge master by exact display, page, and part of speech",
  { skip: !existsSync(privateMasterPath) },
  () => {
    const selection = loadSelection();
    const master = readJson(privateMasterPath) as { entries?: unknown };
    assert.ok(Array.isArray(master.entries), "private master must contain entries");
    const entries = master.entries as readonly MasterEntry[];

    for (const row of selection) {
      const matches = entries.filter(
        (entry) =>
          entry.headwordDisplay === row.headwordDisplay &&
          entry.sourcePage === row.sourcePage &&
          entry.posRaw === row.posRaw,
      );
      assert.equal(
        matches.length,
        1,
        `${row.gameWordId} must have one exact private-master match`,
      );
      assert.equal(row.sourceStableId, matches[0]!.stableId);
    }
  },
);

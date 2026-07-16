import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

import { parseSelection, type SelectionRow } from "../lib/content/selection";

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
  process.env.CAMBRIDGE_A2_PRIVATE_MASTER_PATH ??
    "data/derived/private/cambridge-a2-2025-entries.json",
);
const requirePrivateMaster = process.env.REQUIRE_SELECTION_SOURCE === "1";

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

function loadSelection(): readonly SelectionRow[] {
  assert.equal(
    existsSync(selectionPath),
    true,
    "250-word selection file must exist",
  );
  return parseSelection(readJson(selectionPath));
}

test("250-word selection has ten reviewed levels and five representatives per level", () => {
  const selection = loadSelection();

  assert.equal(selection.length, 250);
  assert.equal(new Set(selection.map(({ gameWordId }) => gameWordId)).size, 250);
  assert.equal(
    new Set(selection.map(({ sourceStableId }) => sourceStableId)).size,
    250,
  );

  for (const row of selection) {
    assert.match(row.gameWordId, /^a2-[a-z0-9]+(?:-[a-z0-9]+)*$/);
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

test("selection headwords are globally unique after display normalization", () => {
  const selection = loadSelection();
  const normalizedHeadwords = selection.map(({ headwordDisplay }) =>
    headwordDisplay.trim().replace(/\s+/gu, " ").toLowerCase(),
  );

  assert.equal(new Set(normalizedHeadwords).size, selection.length);
});

test("difficulty anchors prevent basic words drifting late and abstract words drifting early", () => {
  const levelByHeadword = new Map(
    loadSelection().map(({ headwordDisplay, levelId }) => [
      headwordDisplay,
      levelId,
    ]),
  );
  const earlyAnchors = new Map<string, number>([
    ["good", 3],
    ["bad", 3],
    ["easy", 3],
    ["dark", 4],
    ["bright", 4],
    ["high", 4],
    ["wide", 5],
    ["deep", 5],
    ["heavy", 5],
    ["loud", 5],
  ]);
  const lateAnchors = new Map<string, number>([
    ["understand", 8],
    ["receive", 8],
    ["information", 9],
    ["opinion", 9],
    ["advice", 9],
    ["language", 9],
    ["sentence", 9],
    ["possible", 9],
  ]);

  for (const [headword, maximumLevel] of earlyAnchors) {
    const actualLevel = levelByHeadword.get(headword);
    assert.ok(actualLevel, `${headword} must remain selected`);
    assert.ok(
      actualLevel <= maximumLevel,
      `${headword} must be no later than level ${maximumLevel}`,
    );
  }
  for (const [headword, minimumLevel] of lateAnchors) {
    const actualLevel = levelByHeadword.get(headword);
    assert.ok(actualLevel, `${headword} must remain selected`);
    assert.ok(
      actualLevel >= minimumLevel,
      `${headword} must be no earlier than level ${minimumLevel}`,
    );
  }
});

test("the fifty placement representatives remain fixed and ordered", () => {
  const selection = loadSelection();
  const expectedByLevel = [
    ["boat", "lake", "home", "bread", "fish"],
    ["sleep", "find", "share", "hungry", "sheep"],
    ["afraid", "lost", "family", "child", "friend"],
    ["house", "road", "water", "food", "money"],
    ["help", "follow", "listen (to)", "answer", "ask"],
    ["believe", "choose", "carry", "remember", "return"],
    ["strong", "safe", "kind", "ready", "important"],
    ["journey", "village", "arrive", "leave", "decide"],
    ["message", "hope", "look after", "sorry", "true"],
    ["dangerous", "surprised", "worried", "wonderful", "quiet"],
  ];

  assert.deepEqual(
    Array.from({ length: 10 }, (_, index) =>
      selection
        .filter(
          ({ levelId, placementRepresentative }) =>
            levelId === index + 1 && placementRepresentative,
        )
        .map(({ headwordDisplay }) => headwordDisplay),
    ),
    expectedByLevel,
  );
});

test("package exposes a source-required selection audit", () => {
  const packageJson = readJson(resolve("package.json")) as {
    scripts?: Record<string, unknown>;
  };
  assert.equal(
    packageJson.scripts?.["test:selection-source"],
    "REQUIRE_SELECTION_SOURCE=1 tsx --test tests/selection.test.ts",
  );
  assert.equal(
    packageJson.scripts?.["test:vocab-source"],
    "python -m unittest discover -s tests_py",
  );
  assert.equal(
    packageJson.scripts?.["test:full-source"],
    "REQUIRE_SELECTION_SOURCE=1 tsx --test tests/selection.test.ts tests/full-curriculum.test.ts",
  );
});

test(
  "selection source IDs reverse-join exactly once to the private Cambridge master",
  { skip: !existsSync(privateMasterPath) && !requirePrivateMaster },
  () => {
    assert.equal(
      existsSync(privateMasterPath),
      true,
      `required private Cambridge master is missing: ${privateMasterPath}`,
    );
    const selection = loadSelection();
    const master = readJson(privateMasterPath) as { entries?: unknown };
    assert.ok(Array.isArray(master.entries), "private master must contain entries");
    const entries = master.entries as readonly MasterEntry[];

    const entriesByStableId = new Map<string, MasterEntry[]>();
    for (const [index, entry] of entries.entries()) {
      assert.equal(
        typeof entry.stableId,
        "string",
        `private master entry ${index} must have a stableId`,
      );
      const bucket = entriesByStableId.get(entry.stableId) ?? [];
      bucket.push(entry);
      entriesByStableId.set(entry.stableId, bucket);
    }
    assert.equal(
      entriesByStableId.size,
      entries.length,
      "private master stableId values must be globally unique",
    );

    for (const row of selection) {
      const stableIdMatches = entriesByStableId.get(row.sourceStableId) ?? [];
      assert.equal(
        stableIdMatches.length,
        1,
        `${row.gameWordId} sourceStableId must occur exactly once in private master`,
      );
      const stableIdMatch = stableIdMatches[0]!;
      assert.equal(stableIdMatch.headwordDisplay, row.headwordDisplay);
      assert.equal(stableIdMatch.sourcePage, row.sourcePage);
      assert.equal(stableIdMatch.posRaw, row.posRaw);

      const locatorMatches = entries.filter(
        (entry) =>
          entry.headwordDisplay === row.headwordDisplay &&
          entry.sourcePage === row.sourcePage &&
          entry.posRaw === row.posRaw,
      );
      assert.equal(
        locatorMatches.length,
        1,
        `${row.gameWordId} must have one exact private-master match`,
      );
      assert.equal(row.sourceStableId, locatorMatches[0]!.stableId);
    }
  },
);

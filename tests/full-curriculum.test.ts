import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { parseFullSelection } from "../lib/content/selection";
import {
  ALL_WORD_SEEDS,
  WORD_SEED_LEVELS,
} from "../lib/content/word-seeds";

const fullSelectionPath = resolve(
  "data/game/cambridge-a2-full-selection.json",
);
const existingSelectionPath = resolve(
  "data/game/cambridge-a2-250-selection.json",
);
const privateMasterPath = resolve(
  "data/derived/private/cambridge-a2-2025-entries.json",
);
const requirePrivateMaster = process.env.REQUIRE_SELECTION_SOURCE === "1";

type ExistingRow = Readonly<{
  gameWordId: string;
  headwordDisplay: string;
  posRaw: string;
  sourceStableId: string;
  sourcePage: number;
  levelId: number;
}>;

type MasterEntry = Readonly<{
  stableId: string;
  headwordDisplay: string;
  posRaw: string;
  sourcePage: number;
}>;

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

function loadFullSelection() {
  assert.equal(existsSync(fullSelectionPath), true);
  return parseFullSelection(readJson(fullSelectionPath));
}

test("full selection maps 1727 source rows to 1722 cards across 49 levels", () => {
  const selection = loadFullSelection();

  assert.equal(selection.length, 1727);
  assert.equal(new Set(selection.map((row) => row.sourceStableId)).size, 1727);
  assert.equal(new Set(selection.map((row) => row.gameQuestionId)).size, 1727);
  assert.equal(new Set(selection.map((row) => row.gameCardId)).size, 1722);

  const levelCardCounts = Array.from({ length: 49 }, (_, index) => {
    const levelId = index + 1;
    return new Set(
      selection
        .filter((row) => row.levelId === levelId)
        .map((row) => row.gameCardId),
    ).size;
  });
  assert.deepEqual(levelCardCounts, [
    ...Array<number>(10).fill(25),
    ...Array<number>(10).fill(30),
    ...Array<number>(10).fill(35),
    ...Array<number>(10).fill(40),
    ...Array<number>(8).fill(50),
    22,
  ]);
});

test("runtime seeds cover every selected question and card across all 49 levels", () => {
  const selection = loadFullSelection();
  const selectionByQuestionId = new Map(
    selection.map((row) => [row.gameQuestionId, row]),
  );

  assert.equal(WORD_SEED_LEVELS.length, 49);
  assert.equal(ALL_WORD_SEEDS.length, 1727);
  assert.equal(new Set(ALL_WORD_SEEDS.map(({ id }) => id)).size, 1727);
  assert.equal(new Set(ALL_WORD_SEEDS.map(({ cardId }) => cardId)).size, 1722);
  assert.deepEqual(
    WORD_SEED_LEVELS.map(
      (seeds) => new Set(seeds.map(({ cardId }) => cardId)).size,
    ),
    [
      ...Array<number>(10).fill(25),
      ...Array<number>(10).fill(30),
      ...Array<number>(10).fill(35),
      ...Array<number>(10).fill(40),
      ...Array<number>(8).fill(50),
      22,
    ],
  );

  for (const seed of ALL_WORD_SEEDS) {
    const row = selectionByQuestionId.get(seed.id);
    assert.ok(row, seed.id);
    assert.equal(seed.cardId, row.gameCardId, seed.id);
    assert.equal(seed.word, row.spokenWord, seed.id);
    if (row.levelId > 10 || seed.id === "a2-visit-n") {
      assert.equal(seed.partOfSpeech, row.posRaw, seed.id);
    }
    assert.equal(seed.sourceStableId, row.sourceStableId, seed.id);
    assert.deepEqual(seed.acceptedSpellings, row.acceptedSpellings, seed.id);
    assert.equal(
      seed.placementRepresentative === true,
      row.placementRepresentative,
      seed.id,
    );
    assert.ok(
      seed.contextSentence.toLocaleLowerCase("en").includes(
        seed.word.toLocaleLowerCase("en"),
      ),
      `${seed.id} context must contain ${seed.word}`,
    );
    assert.doesNotMatch(seed.contextSentence, /\bthe word\b/i, seed.id);
    if (seed.contextKind === "bible-story") {
      assert.match(seed.reference, / · simplified$/, seed.id);
    } else {
      assert.equal(seed.reference, "Faith-life context · original", seed.id);
    }
  }
});

test("full selection keeps exactly ten placement questions in each band", () => {
  const selection = loadFullSelection();

  for (let bandId = 1; bandId <= 5; bandId += 1) {
    const representatives = selection.filter(
      (row) => row.bandId === bandId && row.placementRepresentative,
    );
    assert.equal(representatives.length, 10, `band ${bandId}`);
    assert.equal(
      new Set(representatives.map((row) => row.gameCardId)).size,
      10,
      `band ${bandId} card ids`,
    );
  }
});

test("the existing 250 words keep their source, ids, and levels", () => {
  const selection = loadFullSelection();
  const existing = readJson(existingSelectionPath) as readonly ExistingRow[];
  const bySource = new Map(selection.map((row) => [row.sourceStableId, row]));

  assert.equal(existing.length, 250);
  for (const row of existing) {
    const current = bySource.get(row.sourceStableId);
    assert.ok(current, row.sourceStableId);
    assert.equal(current.gameCardId, row.gameWordId);
    assert.equal(current.gameQuestionId, row.gameWordId);
    assert.equal(current.headwordDisplay, row.headwordDisplay);
    assert.equal(current.posRaw, row.posRaw);
    assert.equal(current.sourcePage, row.sourcePage);
    assert.equal(current.levelId, row.levelId);
  }
});

test("the five duplicate headwords share cards without losing source variants", () => {
  const selection = loadFullSelection();
  const expected = new Map<string, readonly string[]>([
    ["coat", ["coat::n::01", "coat::n::02"]],
    ["it", ["it::pron", "it::n"]],
    ["may", ["may::n", "may::modal-v"]],
    ["miss", ["miss::n", "miss::v"]],
    ["visit", ["visit::v", "visit::n"]],
  ]);

  for (const [headword, stableIds] of expected) {
    const rows = selection.filter(
      (row) => row.headwordDisplay.toLocaleLowerCase("en") === headword,
    );
    assert.deepEqual(
      new Set(rows.map((row) => row.sourceStableId)),
      new Set(stableIds),
      headword,
    );
    assert.equal(new Set(rows.map((row) => row.gameCardId)).size, 1, headword);
    assert.equal(
      new Set(rows.map((row) => row.gameQuestionId)).size,
      2,
      headword,
    );
  }
});

test("full selection parser rejects malformed ids, bands, and spellings", () => {
  const valid = loadFullSelection()[0]!;
  const malformed: ReadonlyArray<readonly [string, unknown]> = [
    ["not an array", {}],
    ["bad card id", [{ ...valid, gameCardId: "bad id" }]],
    ["bad question id", [{ ...valid, gameQuestionId: "bad id" }]],
    ["wrong band", [{ ...valid, bandId: valid.bandId === 1 ? 2 : 1 }]],
    ["empty spelling", [{ ...valid, acceptedSpellings: [""] }]],
    ["duplicate spellings", [{ ...valid, acceptedSpellings: [valid.spokenWord, valid.spokenWord] }]],
    ["extra key", [{ ...valid, extra: true }]],
  ];

  for (const [name, value] of malformed) {
    assert.throws(() => parseFullSelection(value), Error, name);
  }
});

test(
  "full selection source ids reverse-join exactly once to the private master",
  { skip: !existsSync(privateMasterPath) && !requirePrivateMaster },
  () => {
    assert.equal(
      existsSync(privateMasterPath),
      true,
      `required private Cambridge master is missing: ${privateMasterPath}`,
    );
    const selection = loadFullSelection();
    const master = readJson(privateMasterPath) as { entries?: unknown };
    assert.ok(Array.isArray(master.entries));
    const entries = master.entries as readonly MasterEntry[];
    const entriesByStableId = new Map<string, MasterEntry>();
    for (const entry of entries) {
      assert.equal(entriesByStableId.has(entry.stableId), false, entry.stableId);
      entriesByStableId.set(entry.stableId, entry);
    }

    assert.equal(entriesByStableId.size, 1727);
    for (const row of selection) {
      const source = entriesByStableId.get(row.sourceStableId);
      assert.ok(source, row.sourceStableId);
      assert.equal(row.headwordDisplay, source.headwordDisplay);
      assert.equal(row.posRaw, source.posRaw);
      assert.equal(row.sourcePage, source.sourcePage);
    }
  },
);

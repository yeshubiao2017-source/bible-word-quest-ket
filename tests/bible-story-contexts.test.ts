import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  BIBLE_STORY_CONTEXT_OVERRIDES,
  MANUAL_BIBLE_STORY_REVIEW_BASIS,
} from "../lib/content/bible-story-contexts";
import { ALL_WORD_SEEDS } from "../lib/content/word-seeds";
import { WORDS } from "../lib/content/words";

type AuditRow = Readonly<{
  questionId: string;
  candidateClass: string;
}>;

const audit = JSON.parse(
  readFileSync(
    new URL("../docs/audits/bible-context-candidate-audit.json", import.meta.url),
    "utf8",
  ),
) as Readonly<{ rows: readonly AuditRow[] }>;

const aCandidateIds = new Set(
  audit.rows
    .filter((row) => row.candidateClass === "A-story-language-candidate")
    .map((row) => row.questionId),
);
const manuallyReviewedIds = new Set(Object.keys(MANUAL_BIBLE_STORY_REVIEW_BASIS));

function containsTargetForm(sentence: string, target: string): boolean {
  const escapedTarget = target
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\s+/g, "\\s+");
  const targetPattern = !/^[A-Za-z]+$/.test(target)
    ? escapedTarget
    : target.endsWith("ie")
      ? `(?:${escapedTarget}(?:s|d)?|${target.slice(0, -2)}ying)`
      : target.endsWith("e")
        ? `(?:${escapedTarget}(?:s|d)?|${target.slice(0, -1)}ing)`
        : `${escapedTarget}(?:s|es|ed|ing)?`;
  return new RegExp(`(^|[^A-Za-z])${targetPattern}($|[^A-Za-z])`, "i").test(sentence);
}

test("reviewed Bible-story context overrides stay aligned to approved candidates", () => {
  const seedsById = new Map(ALL_WORD_SEEDS.map((seed) => [seed.id, seed]));
  const wordsById = new Map(WORDS.map((word) => [word.id, word]));

  assert.equal(
    Object.keys(BIBLE_STORY_CONTEXT_OVERRIDES).length,
    416,
    "the frozen reviewed story-context registry must retain every approved override",
  );

  for (const [id, context] of Object.entries(BIBLE_STORY_CONTEXT_OVERRIDES)) {
    const seed = seedsById.get(id);
    const word = wordsById.get(id);
    assert.ok(seed, `unknown override id: ${id}`);
    assert.ok(word, `missing runtime word: ${id}`);
    assert.ok(
      aCandidateIds.has(id) || manuallyReviewedIds.has(id),
      `override is neither an audited A candidate nor a recorded manual review: ${id}`,
    );
    assert.equal(word.contextKind, "bible-story", id);
    assert.equal(word.contextSentence, context.contextSentence, id);
    assert.equal(word.storyId, context.storyId, id);
    assert.equal(word.reference, context.reference, id);
    assert.ok(containsTargetForm(context.contextSentence, seed.word), `${id} sentence must contain its target form`);
    assert.match(context.storyId, /^[a-z][a-z0-9-]+$/, id);
    assert.match(context.reference, /\d.* · simplified$/, id);
    assert.doesNotMatch(context.contextSentence, /\bthe word\b/i, id);
  }
});

test("manual Bible-story reviews are recorded only for active overrides", () => {
  for (const [id, basis] of Object.entries(MANUAL_BIBLE_STORY_REVIEW_BASIS)) {
    assert.ok(BIBLE_STORY_CONTEXT_OVERRIDES[id], id);
    assert.match(basis, /^B-class (?:manual review:|lexical audit;)/);
  }
});

test("only reviewed overrides or original first-course seeds supply Bible-story contexts", () => {
  const overrideIds = new Set(Object.keys(BIBLE_STORY_CONTEXT_OVERRIDES));
  const seedsById = new Map(ALL_WORD_SEEDS.map((seed) => [seed.id, seed]));
  for (const word of WORDS) {
    if (word.contextKind === "bible-story") {
      assert.ok(
        overrideIds.has(word.id) ||
          seedsById.get(word.id)?.contextKind === "bible-story",
        `unexpected story context: ${word.id}`,
      );
    }
  }
});

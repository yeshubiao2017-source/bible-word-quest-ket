import assert from "node:assert/strict";
import test from "node:test";

import { BIBLE_STORY_CONTEXT_OVERRIDES } from "../lib/content/bible-story-contexts";
import { CHRISTIAN_LIFE_CONTEXT_OVERRIDES } from "../lib/content/christian-life-contexts";
import { WORDS } from "../lib/content/words";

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

test("reviewed Christian-life contexts stay separate from Bible-story retellings", () => {
  const wordsById = new Map(WORDS.map((word) => [word.id, word]));

  assert.ok(Object.keys(CHRISTIAN_LIFE_CONTEXT_OVERRIDES).length > 0);
  for (const [id, context] of Object.entries(CHRISTIAN_LIFE_CONTEXT_OVERRIDES)) {
    const word = wordsById.get(id);
    assert.ok(word, `unknown Christian-life context id: ${id}`);
    assert.equal(BIBLE_STORY_CONTEXT_OVERRIDES[id], undefined, id);
    assert.equal(word.contextKind, "christian-life", id);
    assert.equal(word.contextSentence, context.contextSentence, id);
    assert.equal(word.reference, "Christian-life context · original", id);
    assert.equal(word.storyId, `christian-life-level-${word.levelId}`, id);
    assert.ok(containsTargetForm(context.contextSentence, word.word), id);
    assert.doesNotMatch(context.contextSentence, /\bthe word\b/i, id);
  }
});

import assert from "node:assert/strict";
import test from "node:test";

import { LEVEL_37_PILOT_BIBLE_STORY_CONTEXT_OVERRIDES } from "../lib/content/bible-story-contexts/level-37-pilot";
import { CHRISTIAN_LIFE_CONTEXT_OVERRIDES } from "../lib/content/christian-life-contexts";
import { LEVEL_37_CHRISTIAN_LIFE_CONTEXT_SENTENCES } from "../lib/content/christian-life-contexts/level-37";
import { WORDS } from "../lib/content/words";

const expectedChristianLifeIds = new Set([
  "a2-quarter", "a2-weekday", "a2-weekend", "a2-upload", "a2-violin",
  "a2-factory", "a2-railway-station", "a2-stadium", "a2-theatre",
  "a2-blond-e", "a2-costume", "a2-fashion", "a2-glasses", "a2-handbag",
  "a2-sweater", "a2-uniform", "a2-design-process", "a2-design-drawing",
  "a2-follow-social-media", "a2-prefer-would-prefer", "a2-chemist",
  "a2-dentist", "a2-bicycle", "a2-cycling", "a2-cricket", "a2-article",
  "a2-cartoon", "a2-concert",
]);

const expectedPilotBibleStoryIds = new Set([
  "a2-wooden", "a2-weather", "a2-centre-center", "a2-earring",
  "a2-design-planning", "a2-stomach", "a2-camping", "a2-collect",
  "a2-fishing", "a2-sailing",
]);

test("Level 37 pilot keeps all forty questions Bible-directed and sense-aware", () => {
  const level = WORDS.filter(({ levelId }) => levelId === 37);
  const byId = new Map(level.map((word) => [word.id, word]));

  assert.equal(level.length, 40);
  assert.deepEqual(
    new Set(Object.keys(LEVEL_37_CHRISTIAN_LIFE_CONTEXT_SENTENCES)),
    expectedChristianLifeIds,
  );
  assert.deepEqual(
    new Set(Object.keys(LEVEL_37_PILOT_BIBLE_STORY_CONTEXT_OVERRIDES)),
    expectedPilotBibleStoryIds,
  );
  assert.equal(level.filter(({ contextKind }) => contextKind === "bible-story").length, 12);
  assert.equal(level.filter(({ contextKind }) => contextKind === "christian-life").length, 28);
  assert.equal(level.filter(({ contextKind }) => contextKind === "faith-life").length, 0);

  for (const id of expectedChristianLifeIds) {
    const word = byId.get(id);
    assert.ok(word, id);
    assert.equal(word.contextKind, "christian-life", id);
    assert.equal(word.reference, "Christian-life context · original", id);
    assert.equal(word.storyId, "christian-life-level-37", id);
    assert.equal(
      word.contextSentence,
      CHRISTIAN_LIFE_CONTEXT_OVERRIDES[id]?.contextSentence,
      id,
    );
    assert.ok(word.contextSentence.toLowerCase().includes(word.word.toLowerCase()), id);
  }
  for (const id of expectedPilotBibleStoryIds) {
    const word = byId.get(id);
    assert.ok(word, id);
    assert.equal(word.contextKind, "bible-story", id);
    assert.match(word.reference, /\d.* · simplified$/, id);
    assert.ok(word.contextSentence.toLowerCase().includes(word.word.toLowerCase()), id);
  }

  const socialFollow = byId.get("a2-follow-social-media");
  assert.ok(socialFollow);
  assert.equal(socialFollow.meaningZh, "关注");
  assert.match(socialFollow.sense, /social media posts/);
  assert.match(socialFollow.contextSentence, /follow the church Bible club online with a parent/);
  assert.doesNotMatch(socialFollow.contextSentence, /disciples? follow(?:ed)? Jesus/i);

  assert.equal(byId.get("a2-quarter")?.sense, "one of four equal parts of something");
  assert.equal(
    byId.get("a2-collect")?.sense,
    "to bring things together from different places or people",
  );
});

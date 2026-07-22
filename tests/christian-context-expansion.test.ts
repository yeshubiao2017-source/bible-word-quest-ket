import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  BIBLE_STORY_CONTEXT_OVERRIDES,
  MANUAL_BIBLE_STORY_REVIEW_BASIS,
} from "../lib/content/bible-story-contexts";
import { CHRISTIAN_LIFE_CONTEXT_OVERRIDES } from "../lib/content/christian-life-contexts";
import { WORDS, type WordEntry } from "../lib/content/words";

type ContextCounts = Readonly<{
  "bible-story": number;
  "christian-life": number;
  "faith-life": number;
}>;

const EXPECTED_LEVEL_COUNTS = new Map<number, ContextCounts>([
  [31, { "bible-story": 15, "christian-life": 25, "faith-life": 0 }],
  [32, { "bible-story": 14, "christian-life": 26, "faith-life": 0 }],
  [33, { "bible-story": 24, "christian-life": 16, "faith-life": 0 }],
  [34, { "bible-story": 18, "christian-life": 22, "faith-life": 0 }],
  [35, { "bible-story": 17, "christian-life": 23, "faith-life": 0 }],
  [36, { "bible-story": 11, "christian-life": 29, "faith-life": 0 }],
  [37, { "bible-story": 12, "christian-life": 28, "faith-life": 0 }],
  [38, { "bible-story": 16, "christian-life": 24, "faith-life": 0 }],
  [39, { "bible-story": 13, "christian-life": 27, "faith-life": 0 }],
  [40, { "bible-story": 16, "christian-life": 24, "faith-life": 0 }],
  [41, { "bible-story": 17, "christian-life": 30, "faith-life": 3 }],
  [42, { "bible-story": 11, "christian-life": 38, "faith-life": 1 }],
  [43, { "bible-story": 16, "christian-life": 30, "faith-life": 4 }],
  [44, { "bible-story": 9, "christian-life": 29, "faith-life": 12 }],
  [45, { "bible-story": 15, "christian-life": 30, "faith-life": 5 }],
  [46, { "bible-story": 17, "christian-life": 26, "faith-life": 7 }],
  [47, { "bible-story": 15, "christian-life": 27, "faith-life": 8 }],
  [48, { "bible-story": 11, "christian-life": 29, "faith-life": 10 }],
  [49, { "bible-story": 0, "christian-life": 17, "faith-life": 5 }],
]);

type SourceCorrection = Readonly<{
  id: string;
  sourceStableId: string;
  sense: string;
  meaningZh: string;
  contextSentence?: string;
  contextKind: WordEntry["contextKind"];
}>;

const SOURCE_CORRECTIONS: readonly SourceCorrection[] = [
  { id: "a2-weekly", sourceStableId: "weekly::adj+adv", sense: "happening or done every week", meaningZh: "每周的；每周地", contextKind: "christian-life" },
  { id: "a2-racket", sourceStableId: "racket::n", sense: "a bat with a round frame and strings, used for tennis and similar games", meaningZh: "球拍", contextKind: "christian-life" },
  { id: "a2-flight", sourceStableId: "flight::n", sense: "a journey by air", meaningZh: "航班；飞行", contextKind: "christian-life" },
  { id: "a2-online", sourceStableId: "online::adj+adv", sense: "connected to or available through the internet", meaningZh: "在线的；在线地", contextKind: "christian-life" },
  { id: "a2-tablet", sourceStableId: "tablet::n", sense: "a small flat computer with a touch screen", meaningZh: "平板电脑", contextKind: "christian-life" },
  { id: "a2-address", sourceStableId: "address::n", sense: "the details of where someone lives or works", meaningZh: "地址；住址", contextKind: "christian-life" },
  { id: "a2-closet", sourceStableId: "closet::n", sense: "a small cupboard or room for storing clothes", meaningZh: "壁橱", contextKind: "christian-life" },
  { id: "a2-double", sourceStableId: "double::adj", sense: "twice as much or as many", meaningZh: "两倍的", contextKind: "christian-life" },
  { id: "a2-excuse", sourceStableId: "excuse::v", sense: "to forgive someone for something they did", meaningZh: "原谅", contextSentence: "After Mia said sorry for her mistake, her friend chose to excuse her.", contextKind: "christian-life" },
  { id: "a2-invite", sourceStableId: "invite::v", sense: "to ask someone to come to a place or event", meaningZh: "邀请", contextKind: "christian-life" },
  { id: "a2-nature", sourceStableId: "nature::n", sense: "the plants, animals, and places not made by people", meaningZh: "大自然", contextKind: "christian-life" },
  { id: "a2-record", sourceStableId: "record::v", sense: "to store sound, pictures, or information for later use", meaningZh: "记录；录制", contextKind: "christian-life" },
  { id: "a2-secretary", sourceStableId: "secretary::n", sense: "a person who is head of an administrative department of government", meaningZh: "教育部长；政府部门负责人", contextKind: "christian-life" },
  { id: "a2-thanks", sourceStableId: "thanks::exclam", sense: "used to show appreciation", meaningZh: "谢谢；感谢", contextKind: "christian-life" },
  { id: "a2-monthly", sourceStableId: "monthly::adj+adv", sense: "happening or done every month", meaningZh: "每月的；每月地", contextKind: "christian-life" },
  { id: "a2-licence", sourceStableId: "licence::n", sense: "an official document that gives permission to do something", meaningZh: "许可证；执照", contextKind: "christian-life" },
  { id: "a2-battery", sourceStableId: "battery::n", sense: "a small source of electricity used in a device", meaningZh: "电池", contextKind: "christian-life" },
  { id: "a2-capital", sourceStableId: "capital::n", sense: "the city where a country's government is based", meaningZh: "首都", contextKind: "christian-life" },
  { id: "a2-deliver", sourceStableId: "deliver::v", sense: "to take something to a person or place", meaningZh: "递送；送达", contextKind: "christian-life" },
  { id: "a2-details", sourceStableId: "details::n", sense: "small pieces of information about something", meaningZh: "细节；详细资料", contextKind: "christian-life" },
  { id: "a2-dressed", sourceStableId: "dressed::adj", sense: "wearing clothes", meaningZh: "穿好衣服的", contextKind: "christian-life" },
  { id: "a2-octopus", sourceStableId: "octopus::n", sense: "a sea animal with eight arms", meaningZh: "章鱼", contextKind: "christian-life" },
  { id: "a2-pharmacy", sourceStableId: "pharmacy::n", sense: "a shop where medicines are prepared and sold", meaningZh: "药房", contextKind: "christian-life" },
  { id: "a2-suggest", sourceStableId: "suggest::v", sense: "to put forward an idea or plan for people to consider", meaningZh: "提议；建议", contextKind: "christian-life" },
  { id: "a2-medicine", sourceStableId: "medicine::n", sense: "a substance used to treat illness", meaningZh: "药；药物", contextKind: "christian-life" },
  { id: "a2-mechanic", sourceStableId: "mechanic::n", sense: "a person whose job is repairing machines or vehicles", meaningZh: "修理工；机械工", contextKind: "christian-life" },
  { id: "a2-motorbike", sourceStableId: "motorbike::n", sense: "a small motorcycle", meaningZh: "摩托车", contextKind: "christian-life" },
  { id: "a2-favourite", sourceStableId: "favourite::adj", sense: "liked more than all the others", meaningZh: "最喜欢的；喜爱的", contextKind: "christian-life" },
  { id: "a2-footballer", sourceStableId: "footballer::n", sense: "a person who plays football", meaningZh: "足球运动员", contextKind: "christian-life" },
  { id: "a2-competition", sourceStableId: "competition::n", sense: "an event in which people try to win", meaningZh: "比赛；竞赛", contextKind: "christian-life" },
  { id: "a2-anyway", sourceStableId: "anyway::adv", sense: "used to say that something will happen or be done despite another fact", meaningZh: "无论如何", contextKind: "bible-story" },
  { id: "a2-perhaps", sourceStableId: "perhaps::adv", sense: "possibly; maybe", meaningZh: "也许", contextKind: "bible-story" },
  { id: "a2-design", sourceStableId: "design::v", sense: "to plan how something will be made or work", meaningZh: "设计", contextKind: "bible-story" },
  { id: "a2-unhappy", sourceStableId: "unhappy::n", sense: "not happy or pleased", meaningZh: "不开心的", contextKind: "bible-story" },
];

function countKinds(words: readonly WordEntry[]): ContextCounts {
  return {
    "bible-story": words.filter(({ contextKind }) => contextKind === "bible-story").length,
    "christian-life": words.filter(({ contextKind }) => contextKind === "christian-life").length,
    "faith-life": words.filter(({ contextKind }) => contextKind === "faith-life").length,
  };
}

function stableContextDigest(contexts: Readonly<Record<string, unknown>>): string {
  return createHash("sha256")
    .update(
      Object.entries(contexts)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([id, context]) => `${id}\t${JSON.stringify(context)}`)
        .join("\n"),
    )
    .digest("hex");
}

test("Levels 31–49 retain the approved Bible-directed coverage", () => {
  for (const [levelId, expected] of EXPECTED_LEVEL_COUNTS) {
    const level = WORDS.filter((word) => word.levelId === levelId);
    assert.equal(level.length, levelId === 49 ? 22 : levelId <= 40 ? 40 : 50, String(levelId));
    assert.deepEqual(countKinds(level), expected, String(levelId));
  }
});

test("source-sense corrections stay synchronized with runtime words and context kind", () => {
  const sourceText = readFileSync(
    new URL("../data/game/cambridge-a2-content-overrides.json", import.meta.url),
    "utf8",
  );
  const sourceOverrides = JSON.parse(sourceText) as Readonly<Record<string, Readonly<{
    sense: string;
    meaningZh: string;
    contextSentence?: string;
  }>>>;
  const rawStableIds = Array.from(sourceText.matchAll(/^  "([^"]+)": \{/gm), ([, id]) => id!);
  assert.equal(rawStableIds.length, Object.keys(sourceOverrides).length);
  assert.equal(new Set(rawStableIds).size, rawStableIds.length);
  const wordsById = new Map(WORDS.map((word) => [word.id, word]));

  for (const expected of SOURCE_CORRECTIONS) {
    const word = wordsById.get(expected.id);
    assert.ok(word, expected.id);
    assert.equal(word.sourceStableId, expected.sourceStableId, expected.id);
    assert.equal(word.sense, expected.sense, expected.id);
    assert.equal(word.meaningZh, expected.meaningZh, expected.id);
    assert.equal(word.contextKind, expected.contextKind, expected.id);
    assert.equal(sourceText.split(`"${expected.sourceStableId}":`).length - 1, 1, expected.id);
    assert.deepEqual(sourceOverrides[expected.sourceStableId], {
      sense: expected.sense,
      meaningZh: expected.meaningZh,
      ...(expected.contextSentence
        ? { contextSentence: expected.contextSentence }
        : {}),
    }, expected.id);
  }

  const program = wordsById.get("a2-program");
  assert.ok(program);
  assert.equal(program.contextKind, "christian-life");
  assert.equal(
    program.contextSentence,
    "Mia watched a short Bible story program with her family.",
  );
});

test("reviewed Christian-life and manual Bible-story collections keep their exact IDs and content", () => {
  const manualStoryContexts = Object.fromEntries(
    Object.keys(MANUAL_BIBLE_STORY_REVIEW_BASIS).map((id) => [
      id,
      BIBLE_STORY_CONTEXT_OVERRIDES[id],
    ]),
  );

  assert.equal(
    stableContextDigest(CHRISTIAN_LIFE_CONTEXT_OVERRIDES),
    "c8019ad86e9006f4480977345b0ff9d28a8c21b05ea1593aeff48f47f20ae683",
  );
  assert.equal(
    stableContextDigest(manualStoryContexts),
    "9827400e1db69e3d6a4856e7f1dd7af424c0871378729a9ec765ee6303bd1da5",
  );
});

test("review safety reclassifies forced Bible links and preserves corrected story anchors", () => {
  const wordsById = new Map(WORDS.map((word) => [word.id, word]));
  for (const id of ["a2-cloudy", "a2-curtain", "a2-neighbour"] as const) {
    const word = wordsById.get(id);
    assert.ok(word, id);
    assert.equal(word.contextKind, "christian-life", id);
    assert.equal(BIBLE_STORY_CONTEXT_OVERRIDES[id], undefined, id);
    assert.ok(CHRISTIAN_LIFE_CONTEXT_OVERRIDES[id], id);
  }

  assert.equal(
    wordsById.get("a2-grandchild")?.reference,
    "2 Samuel 4:4; 9:1–13 · simplified",
  );
  assert.equal(
    wordsById.get("a2-perhaps")?.reference,
    "1 Samuel 14:6 · simplified",
  );
  assert.equal(
    wordsById.get("a2-camping")?.contextSentence,
    "The Israelites went camping whenever the cloud stopped over the wilderness.",
  );
  assert.equal(wordsById.get("a2-thanks")?.contextKind, "christian-life");
  assert.equal(
    wordsById.get("a2-thanks")?.contextSentence,
    "After the church lunch, Mia said, \"Thanks, God, for our food.\"",
  );
  assert.equal(
    wordsById.get("a2-excuse")?.contextSentence,
    "After Mia said sorry for her mistake, her friend chose to excuse her.",
  );
  assert.equal(
    wordsById.get("a2-secretary")?.contextSentence,
    "The secretary for education visited the church school and met the teachers.",
  );
});

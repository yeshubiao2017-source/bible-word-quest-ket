import type { BibleStoryContextOverrides } from "./types";

/**
 * Level 11–20 A 类候选的人工复核圣经故事情境。
 *
 * 每一句都是原创的 A1–A2 英文转述；经文仅用于核对故事事实，
 * 不复制任何现代圣经译本或 Open Bible Stories 的句子。
 */
export const LEVEL_11_20_BIBLE_STORY_CONTEXT_OVERRIDES = Object.freeze({
  // Level 11 · family and people
  "a2-granddaughter": {
    contextSentence: "Rebekah was the granddaughter of Abraham's brother.",
    storyId: "isaac-and-rebekah",
    reference: "Genesis 24:15 · simplified",
  },
  "a2-group": {
    contextSentence: "A large group of people waited for Jesus by the lake.",
    storyId: "jesus-feeds-crowd",
    reference: "Mark 6:33–34 · simplified",
  },
  "a2-married": {
    contextSentence: "Isaac and Rebekah were married.",
    storyId: "isaac-and-rebekah",
    reference: "Genesis 24:67 · simplified",
  },

  // Level 12 · home and places
  "a2-gate": {
    contextSentence: "Peter and John saw a man at the temple gate.",
    storyId: "peter-heals-beggar",
    reference: "Acts 3:1–2 · simplified",
  },
  "a2-light": {
    contextSentence: "God made light on the first day.",
    storyId: "creation",
    reference: "Genesis 1:3–5 · simplified",
  },
  "a2-live": {
    contextSentence: "God made a garden where Adam could live.",
    storyId: "creation",
    reference: "Genesis 2:8, 15 · simplified",
  },
  "a2-roof": {
    contextSentence: "Noah built a roof on the ark to keep the animals safe.",
    storyId: "noah-builds-ark",
    reference: "Genesis 6:16 · simplified",
  },
  "a2-stay": {
    contextSentence: "Jesus told his disciples to stay in Jerusalem.",
    storyId: "jesus-returns-to-heaven",
    reference: "Acts 1:4 · simplified",
  },

  // Level 13–14 · school, information, and people
  "a2-entrance": {
    contextSentence: "An angel rolled the stone away from the entrance to Jesus' tomb.",
    storyId: "jesus-rises",
    reference: "Matthew 28:2 · simplified",
  },
  "a2-instructions": {
    contextSentence: "Moses gave twelve men instructions before they went into Canaan.",
    storyId: "spies-in-canaan",
    reference: "Numbers 13:1–3, 17–20 · simplified",
  },
  "a2-teacher": {
    contextSentence: "Jesus was a teacher, and a man asked him a question.",
    storyId: "good-samaritan-story",
    reference: "Luke 10:25–28 · simplified",
  },

  // Level 15 · food and meals
  "a2-can": {
    contextSentence: "Moses said that God can help his people leave Egypt.",
    storyId: "crossing-the-red-sea",
    reference: "Exodus 14:13–14 · simplified",
  },
  "a2-fruit": {
    contextSentence: "Eve saw fruit that looked delicious, but God had told her not to eat it.",
    storyId: "garden-of-eden",
    reference: "Genesis 3:1–6 · simplified",
  },
  "a2-meal": {
    contextSentence: "Jesus shared the Passover meal with his disciples.",
    storyId: "last-supper",
    reference: "Luke 22:14–20 · simplified",
  },
  "a2-meat": {
    contextSentence: "The families roasted lamb meat for the Passover meal.",
    storyId: "first-passover",
    reference: "Exodus 12:8 · simplified",
  },
  "a2-milk": {
    contextSentence: "Moses' mother gave him milk when he was a baby.",
    storyId: "baby-moses",
    reference: "Exodus 2:7–10 · simplified",
  },
  "a2-oil": {
    contextSentence: "God kept the widow's oil from running out during the famine.",
    storyId: "elijah-and-widow",
    reference: "1 Kings 17:8–16 · simplified",
  },

  // Level 16 · food and drinks
  "a2-bottle": {
    contextSentence: "A poor widow still had oil in her bottle each day.",
    storyId: "elijah-and-widow",
    reference: "1 Kings 17:8–16 · simplified",
  },
  "a2-honey": {
    contextSentence: "John ate wild honey while he lived in the wilderness.",
    storyId: "john-prepares-way",
    reference: "Matthew 3:1–4 · simplified",
  },
  "a2-roast": {
    contextSentence: "God told each family to roast a lamb for the Passover meal.",
    storyId: "first-passover",
    reference: "Exodus 12:8 · simplified",
  },

  // Level 17–18 · food, colour, and time
  "a2-delicious": {
    contextSentence: "Eve thought the fruit in the garden looked delicious.",
    storyId: "garden-of-eden",
    reference: "Genesis 3:6 · simplified",
  },
  "a2-black": {
    contextSentence: "The sky turned black before the rain came after Elijah prayed.",
    storyId: "elijah-on-mount-carmel",
    reference: "1 Kings 18:41–45 · simplified",
  },
  "a2-golden": {
    contextSentence: "The people made a golden calf while Moses was on the mountain.",
    storyId: "golden-calf",
    reference: "Exodus 32:1–4 · simplified",
  },
  "a2-half": {
    contextSentence: "After three and a half years, God sent rain to Israel.",
    storyId: "elijah-on-mount-carmel",
    reference: "1 Kings 18:1 · simplified",
  },
  "a2-moment": {
    contextSentence: "Gideon's soldiers showed their torches at the same moment.",
    storyId: "gideon-defeats-midianites",
    reference: "Judges 7:19–20 · simplified",
  },
  "a2-noon": {
    contextSentence: "At noon, the sky became dark while Jesus was on the cross.",
    storyId: "jesus-crucifixion",
    reference: "Matthew 27:45 · simplified",
  },
  "a2-past": {
    contextSentence: "In the past, God spoke to Zechariah through an angel.",
    storyId: "birth-of-john",
    reference: "Luke 1:11–13 · simplified",
  },
  "a2-red": {
    contextSentence: "Esau was red and hairy when he was born.",
    storyId: "jacob-and-esau",
    reference: "Genesis 25:25 · simplified",
  },
  "a2-silver": {
    contextSentence: "The Israelites took silver with them when they left Egypt.",
    storyId: "exodus-from-egypt",
    reference: "Exodus 12:35–36 · simplified",
  },
  "a2-time": {
    contextSentence: "When it was time, Noah and his family went into the ark.",
    storyId: "noah-enters-ark",
    reference: "Genesis 7:1 · simplified",
  },
  "a2-today": {
    contextSentence: "Moses told the people that God would save them today.",
    storyId: "crossing-the-red-sea",
    reference: "Exodus 14:13 · simplified",
  },
  "a2-week": {
    contextSentence: "The dove left Noah's ark again one week later.",
    storyId: "noah-and-dove",
    reference: "Genesis 8:10–12 · simplified",
  },
  "a2-white": {
    contextSentence: "Jesus' clothes became white while he was praying.",
    storyId: "jesus-transfiguration",
    reference: "Mark 9:2–3 · simplified",
  },
  "a2-year": {
    contextSentence: "God's people remembered the Passover every year.",
    storyId: "first-passover",
    reference: "Exodus 12:14 · simplified",
  },

  // Level 19 · time and gatherings
  "a2-evening": {
    contextSentence: "In the evening, birds brought Elijah bread and meat.",
    storyId: "elijah-by-stream",
    reference: "1 Kings 17:2–6 · simplified",
  },
  "a2-meeting": {
    contextSentence: "Moses held a meeting with the elders before he spoke to Pharaoh.",
    storyId: "moses-meets-elders",
    reference: "Exodus 4:29–31 · simplified",
  },
  "a2-morning": {
    contextSentence: "Early in the morning, women went to Jesus' tomb.",
    storyId: "jesus-rises",
    reference: "Luke 24:1 · simplified",
  },
  "a2-second": {
    contextSentence: "Only Pharaoh had more power than Joseph, so Joseph was second in Egypt.",
    storyId: "joseph-leads-egypt",
    reference: "Genesis 41:40–43 · simplified",
  },
  "a2-tonight": {
    contextSentence: "Jesus told his friends to prepare a Passover meal for tonight.",
    storyId: "last-supper",
    reference: "Luke 22:7–15 · simplified",
  },

  // Level 20 · places
  "a2-building": {
    contextSentence: "The people worked on a tall building called the Tower of Babel.",
    storyId: "tower-of-babel",
    reference: "Genesis 11:1–9 · simplified",
  },
} satisfies BibleStoryContextOverrides);

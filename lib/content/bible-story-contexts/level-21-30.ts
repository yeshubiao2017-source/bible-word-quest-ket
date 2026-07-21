import type { BibleStoryContextOverrides } from "./types";

/**
 * Level 21–30 A 类候选的人工复核圣经故事情境。
 *
 * 每一句均为原创 A1–A2 英文转述；经文仅用于事实核对，不是译文。
 * 同形异义、现代专属含义和无法可靠落到故事事实的候选不在此模块中。
 */
export const LEVEL_21_30_BIBLE_STORY_CONTEXT_OVERRIDES = Object.freeze({
  // Level 21 · nature and travel
  "a2-area": {
    contextSentence: "Jesus brought help to people in the area beside the lake.",
    storyId: "jesus-heals-troubled-man",
    reference: "Mark 5:1–20 · simplified",
  },
  "a2-east": {
    contextSentence: "Wise men from the east followed the star to Jesus.",
    storyId: "wise-men-follow-star",
    reference: "Matthew 2:1–12 · simplified",
  },
  "a2-fire": {
    contextSentence: "Moses saw a bush on fire, but the bush did not burn away.",
    storyId: "moses-burning-bush",
    reference: "Exodus 3:1–6 · simplified",
  },
  "a2-grass": {
    contextSentence: "Before the meal, the large crowd sat on the grass.",
    storyId: "jesus-feeds-crowd",
    reference: "Mark 6:34–44 · simplified",
  },
  "a2-grow": {
    contextSentence: "In Jesus' farmer story, good seed can grow in good soil.",
    storyId: "jesus-story-of-farmer",
    reference: "Matthew 13:3–9 · simplified",
  },
  "a2-hill": {
    contextSentence: "A troubled man came down from a hill to meet Jesus.",
    storyId: "jesus-heals-troubled-man",
    reference: "Mark 5:1–20 · simplified",
  },
  "a2-moon": {
    contextSentence: "God made the moon to give light at night.",
    storyId: "creation",
    reference: "Genesis 1:14–19 · simplified",
  },
  "a2-path": {
    contextSentence: "In Jesus' farmer story, some seed landed on a hard path.",
    storyId: "jesus-story-of-farmer",
    reference: "Matthew 13:3–9 · simplified",
  },
  "a2-plant": {
    contextSentence: "Jesus spoke about a small seed that became a large plant.",
    storyId: "jesus-mustard-seed-story",
    reference: "Mark 4:30–32 · simplified",
  },
  "a2-sky": {
    contextSentence: "After the flood, God put a rainbow in the sky.",
    storyId: "noah-rainbow-promise",
    reference: "Genesis 9:12–17 · simplified",
  },
  "a2-star": {
    contextSentence: "The star showed the wise men where they could find Jesus.",
    storyId: "wise-men-follow-star",
    reference: "Matthew 2:9–11 · simplified",
  },
  "a2-wood": {
    contextSentence: "Noah used wood to make the big boat God had planned.",
    storyId: "noah-builds-ark",
    reference: "Genesis 6:14–22 · simplified",
  },

  // Level 22 · clothes and weather
  "a2-bag": {
    contextSentence: "Judas kept the group's money in a bag.",
    storyId: "judas-betrays-jesus",
    reference: "John 12:4–6 · simplified",
  },
  "a2-cloud": {
    contextSentence: "A bright cloud covered the mountain while Jesus prayed.",
    storyId: "jesus-transfiguration",
    reference: "Matthew 17:1–9 · simplified",
  },
  "a2-rain": {
    contextSentence: "Rain fell for many days while Noah's family stayed safe in the ark.",
    storyId: "noah-flood",
    reference: "Genesis 7:11–24 · simplified",
  },
  "a2-ring": {
    contextSentence: "When the lost son returned, his father gave him a ring.",
    storyId: "jesus-story-of-compassionate-father",
    reference: "Luke 15:20–24 · simplified",
  },
  "a2-wear": {
    contextSentence: "David decided not to wear the king's heavy armour.",
    storyId: "david-fights-goliath",
    reference: "1 Samuel 17:38–40 · simplified",
  },
  "a2-wet": {
    contextSentence: "Gideon saw that the wool was wet with morning dew.",
    storyId: "gideon-trusts-god",
    reference: "Judges 6:36–40 · simplified",
  },
  "a2-wind": {
    contextSentence: "God used a strong wind to open a dry way through the sea.",
    storyId: "israelites-cross-red-sea",
    reference: "Exodus 14:21–22 · simplified",
  },

  // Level 23 · clothes, accessories, and the body
  "a2-die": {
    contextSentence: "Jesus chose to die on the cross to save people.",
    storyId: "jesus-crucifixion",
    reference: "Luke 23:33–49 · simplified",
  },
  "a2-ear": {
    contextSentence: "Jesus healed the servant's ear after Peter hurt him.",
    storyId: "jesus-arrested",
    reference: "Luke 22:50–51 · simplified",
  },
  "a2-eye": {
    contextSentence: "Jesus put mud on a blind man's eye, and the man could see.",
    storyId: "jesus-heals-blind-man",
    reference: "John 9:1–7 · simplified",
  },
  "a2-watch": {
    contextSentence: "The disciples stopped to watch Jesus rise into the sky.",
    storyId: "jesus-returns-to-heaven",
    reference: "Acts 1:9–11 · simplified",
  },

  // Level 24 · health and the human body
  "a2-blood": {
    contextSentence: "The families put lamb's blood beside their doors.",
    storyId: "first-passover",
    reference: "Exodus 12:1–13 · simplified",
  },
  "a2-body": {
    contextSentence: "Joseph placed Jesus' body in a new tomb.",
    storyId: "jesus-buried",
    reference: "Matthew 27:57–60 · simplified",
  },
  "a2-clean": {
    contextSentence: "Before meeting God, the people washed their clothes to be clean.",
    storyId: "israel-meets-god-at-sinai",
    reference: "Exodus 19:10–11 · simplified",
  },
  "a2-dead": {
    contextSentence: "Jesus called to Lazarus, who had been dead for four days.",
    storyId: "jesus-raises-lazarus",
    reference: "John 11:38–44 · simplified",
  },
  "a2-fall": {
    contextSentence: "In Jesus' story, the house on sand could fall in a storm.",
    storyId: "jesus-house-on-rock-story",
    reference: "Matthew 7:24–27 · simplified",
  },
  "a2-feel": {
    contextSentence: "The disciples began to feel afraid when the wind grew strong.",
    storyId: "jesus-walks-on-water",
    reference: "Matthew 14:22–33 · simplified",
  },
  "a2-finger": {
    contextSentence: "The father chose a ring for his son's finger.",
    storyId: "jesus-story-of-compassionate-father",
    reference: "Luke 15:20–24 · simplified",
  },
  "a2-foot": {
    contextSentence: "Jesus gently washed each friend's foot before the meal.",
    storyId: "jesus-washes-disciples-feet",
    reference: "John 13:1–17 · simplified",
  },
  "a2-hair": {
    contextSentence: "Jacob wore goat hair on his neck so Isaac would think he was Esau.",
    storyId: "jacob-tricks-isaac",
    reference: "Genesis 27:15–23 · simplified",
  },
  "a2-hand": {
    contextSentence: "Moses lifted his hand, and God made a way through the sea.",
    storyId: "israelites-cross-red-sea",
    reference: "Exodus 14:21–22 · simplified",
  },
  "a2-heart": {
    contextSentence: "Pharaoh's heart stayed hard, so he would not listen.",
    storyId: "ten-plagues",
    reference: "Exodus 7:13–14 · simplified",
  },
  "a2-hurt": {
    contextSentence: "Robbers hurt a man as he travelled down the road.",
    storyId: "jesus-story-of-good-samaritan",
    reference: "Luke 10:30–35 · simplified",
  },
  "a2-neck": {
    contextSentence: "Esau put his arms around Jacob's neck when they met.",
    storyId: "jacob-makes-peace-with-esau",
    reference: "Genesis 33:1–4 · simplified",
  },
  "a2-rest": {
    contextSentence: "Jesus took his tired disciples to a quiet place to rest.",
    storyId: "jesus-feeds-crowd",
    reference: "Mark 6:30–32 · simplified",
  },
  "a2-sick": {
    contextSentence: "Jesus welcomed sick people and made them well.",
    storyId: "jesus-heals-many-people",
    reference: "Mark 1:32–34 · simplified",
  },

  // Level 25 · celebrations and places
  "a2-camp": {
    contextSentence: "The Israelites had to camp near Mount Sinai.",
    storyId: "israel-meets-god-at-sinai",
    reference: "Exodus 19:1–2 · simplified",
  },
  "a2-festival": {
    contextSentence: "At the Passover festival, families remembered how God rescued them.",
    storyId: "first-passover",
    reference: "Exodus 12:14 · simplified",
  },
  "a2-music": {
    contextSentence: "The older son heard music when his brother came home.",
    storyId: "jesus-story-of-compassionate-father",
    reference: "Luke 15:25–32 · simplified",
  },
  "a2-tent": {
    contextSentence: "In the desert, each family slept in a tent.",
    storyId: "israelites-in-wilderness",
    reference: "Numbers 1:50–54 · simplified",
  },

  // Level 26 · actions and travel
  "a2-enter": {
    contextSentence: "Joshua led the people to enter the land God had promised them.",
    storyId: "israelites-enter-promised-land",
    reference: "Joshua 3:14–17 · simplified",
  },
  "a2-riding": {
    contextSentence: "Jesus came into Jerusalem riding on a young donkey.",
    storyId: "jesus-enters-jerusalem",
    reference: "Matthew 21:1–11 · simplified",
  },
  "a2-throw": {
    contextSentence: "David used his sling to throw a small stone at Goliath.",
    storyId: "david-fights-goliath",
    reference: "1 Samuel 17:49–50 · simplified",
  },

  // Level 28 · actions and attention
  "a2-look-at": {
    contextSentence: "Moses went closer to look at the bush that did not burn away.",
    storyId: "moses-burning-bush",
    reference: "Exodus 3:2–4 · simplified",
  },

  // Level 29 · travel words with a story-safe sense
  "a2-at-2": {
    contextSentence: "The wise men stopped at the house where Jesus was.",
    storyId: "wise-men-follow-star",
    reference: "Matthew 2:9–11 · simplified",
  },
  "a2-fly": {
    contextSentence: "Noah watched the dove fly over the water.",
    storyId: "noah-flood",
    reference: "Genesis 8:8–12 · simplified",
  },

  // Level 30 · actions and money
  "a2-closed": {
    contextSentence: "God closed Noah's boat before the rain began.",
    storyId: "noah-flood",
    reference: "Genesis 7:16 · simplified",
  },
  "a2-spend": {
    contextSentence: "The Samaritan was ready to spend more money to care for the hurt man.",
    storyId: "jesus-story-of-good-samaritan",
    reference: "Luke 10:30–35 · simplified",
  },
}) satisfies BibleStoryContextOverrides;

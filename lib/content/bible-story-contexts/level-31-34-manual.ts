import type {
  BibleStoryContextOverrides,
  ManualBibleStoryReviewBasis,
} from "./types";

/**
 * Manually reviewed Bible-story contexts for current runtime Levels 31–34.
 *
 * These entries were selected only where the exact current question sense can
 * be shown naturally in a specific Bible event or teaching. Each sentence is
 * an original child-friendly retelling, never a copied Bible translation.
 */
export const LEVEL_31_34_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES = Object.freeze({
  // Runtime Level 31
  "a2-purple": {
    contextSentence: "Lydia sold purple cloth in her town.",
    storyId: "lydia",
    reference: "Acts 16:14 · simplified",
  },
  "a2-square": {
    contextSentence: "Paul spoke about Jesus in the busy town square at Athens.",
    storyId: "paul-athens",
    reference: "Acts 17:17 · simplified",
  },
  "a2-desert": {
    contextSentence: "Jesus spent forty days in the desert before he began teaching.",
    storyId: "jesus-tested",
    reference: "Matthew 4:1–2 · simplified",
  },
  "a2-flower": {
    contextSentence: "Jesus told people to look at the flowers growing in the fields.",
    storyId: "sermon-mount",
    reference: "Matthew 6:28–29 · simplified",
  },
  "a2-island": {
    contextSentence: "Paul was safe on the island of Malta after the ship broke.",
    storyId: "paul-malta",
    reference: "Acts 28:1 · simplified",
  },
  "a2-danger": {
    contextSentence: "Daniel was in danger when he was thrown to the lions.",
    storyId: "daniel-lions",
    reference: "Daniel 6:16–23 · simplified",
  },
  "a2-health": {
    contextSentence: "Naaman's health returned after he washed in the Jordan River.",
    storyId: "naaman",
    reference: "2 Kings 5:14 · simplified",
  },

  // Runtime Level 32
  "a2-relax-become-happy": {
    contextSentence: "Jesus told his tired disciples to relax and rest in a quiet place.",
    storyId: "rest-with-jesus",
    reference: "Mark 6:31 · simplified",
  },
  "a2-smart-clever": {
    contextSentence: "The teachers were amazed at how smart Jesus was.",
    storyId: "young-jesus-temple",
    reference: "Luke 2:46–47 · simplified",
  },
  "a2-singer": {
    contextSentence: "Miriam was a singer who led the women in a song after they crossed the sea.",
    storyId: "red-sea-song",
    reference: "Exodus 15:20–21 · simplified",
  },
  "a2-repair": {
    contextSentence: "The people worked to repair Jerusalem's broken wall.",
    storyId: "nehemiah-wall",
    reference: "Nehemiah 3:1–32 · simplified",
  },

  // Runtime Level 33
  "a2-artist": {
    contextSentence: "God gave Bezalel skill as an artist for the tabernacle.",
    storyId: "tabernacle-builders",
    reference: "Exodus 35:30–35 · simplified",
  },
  "a2-worker": {
    contextSentence: "Many workers helped Nehemiah build the wall again.",
    storyId: "nehemiah-wall",
    reference: "Nehemiah 3:1–32 · simplified",
  },
  "a2-famous": {
    contextSentence: "After David defeated Goliath, he became famous in Israel.",
    storyId: "david-goliath",
    reference: "1 Samuel 18:6–7 · simplified",
  },

  // Runtime Level 34
  "a2-rubbish": {
    contextSentence: "There was so much rubbish from the broken wall that the workers felt tired.",
    storyId: "nehemiah-wall",
    reference: "Nehemiah 4:10 · simplified",
  },
  "a2-project": {
    contextSentence: "Building the ark was a big project for Noah.",
    storyId: "noah",
    reference: "Genesis 6:14–22 · simplified",
  },
  "a2-across": {
    contextSentence: "The Israelites walked across the sea on dry ground.",
    storyId: "red-sea",
    reference: "Exodus 14:22 · simplified",
  },
  "a2-anyway": {
    contextSentence: "Jonah did not want to go to Nineveh, but he went there anyway.",
    storyId: "jonah",
    reference: "Jonah 3:1–3 · simplified",
  },
  "a2-circle": {
    contextSentence: "The Israelites walked in a circle around Jericho as God told them.",
    storyId: "jericho",
    reference: "Joshua 6:3–4 · simplified",
  },
}) satisfies BibleStoryContextOverrides;

/**
 * Reasons for accepting these B-class lexical-audit candidates as exact,
 * sense-aligned story retellings. Keeping this with the overrides makes the
 * manual review auditable without changing the frozen lexical source audit.
 */
export const LEVEL_31_34_MANUAL_BIBLE_STORY_REVIEW_BASIS = Object.freeze({
  "a2-purple": "B-class manual review: Lydia's purple cloth directly models the colour sense.",
  "a2-square": "B-class manual review: Paul's Athens marketplace is an open town-square setting.",
  "a2-desert": "B-class manual review: Jesus' forty days in the desert match the landform sense.",
  "a2-flower": "B-class manual review: Jesus' field-flower teaching directly models the plant sense.",
  "a2-island": "B-class manual review: Malta is the island where Paul reached safety after the shipwreck.",
  "a2-danger": "B-class manual review: Daniel facing lions is a concrete danger situation.",
  "a2-health": "B-class manual review: Naaman's healing directly models restored health.",
  "a2-relax-become-happy": "B-class manual review: Jesus' invitation to rest models becoming calm and rested.",
  "a2-smart-clever": "B-class manual review: the young Jesus amazes teachers with his understanding.",
  "a2-singer": "B-class manual review: Miriam leads the women in song after the sea crossing.",
  "a2-repair": "B-class manual review: Nehemiah's people repair the broken Jerusalem wall.",
  "a2-artist": "B-class manual review: Bezalel is given artistic skill for tabernacle work.",
  "a2-worker": "B-class manual review: many workers rebuild Jerusalem's wall with Nehemiah.",
  "a2-famous": "B-class manual review: David becomes widely known after defeating Goliath.",
  "a2-rubbish": "B-class manual review: Nehemiah's workers face debris from Jerusalem's broken wall.",
  "a2-project": "B-class manual review: constructing Noah's ark is a large planned piece of work.",
  "a2-across": "B-class manual review: Israel crosses the sea to the opposite side on dry ground.",
  "a2-anyway": "B-class manual review: Jonah goes to Nineveh despite not wanting to go at first.",
  "a2-circle": "B-class manual review: Israel walks around Jericho in a circular route as instructed.",
}) satisfies ManualBibleStoryReviewBasis;

import type {
  BibleStoryContextOverrides,
  ManualBibleStoryReviewBasis,
} from "./types";

/**
 * Manually reviewed Bible-story contexts for runtime Levels 45–49.
 *
 * Every sentence is a new child-friendly retelling of the cited event. These
 * B-class additions stay separate from the earlier frozen lexical audit and
 * record their exact story-and-sense justification below.
 */
export const LEVEL_45_49_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES = Object.freeze({
  // Level 45
  "a2-furniture": {
    contextSentence: "God told Moses what furniture to make for the tabernacle.",
    storyId: "bible-tabernacle-furnishings",
    reference: "Exodus 25:8–9, 23–40 · simplified",
  },
  "a2-make-up": {
    contextSentence: "Esther used make-up and special oils before she met the king.",
    storyId: "bible-esther-prepares-for-king",
    reference: "Esther 2:12 · simplified",
  },
  "a2-get-on": {
    contextSentence: "Jesus told his disciples to get on a boat to cross the lake.",
    storyId: "bible-jesus-crosses-lake",
    reference: "Luke 8:22 · simplified",
  },
  "a2-instrument": {
    contextSentence: "Miriam took a tambourine, an instrument, and danced after Israel crossed the sea.",
    storyId: "bible-miriam-sings-after-sea",
    reference: "Exodus 15:20–21 · simplified",
  },

  // Level 46
  "a2-countryside": {
    contextSentence: "David was in the countryside caring for his father's sheep when Samuel asked for him.",
    storyId: "bible-david-chosen-by-samuel",
    reference: "1 Samuel 16:10–13 · simplified",
  },
  "a2-attractive": {
    contextSentence: "Esther was attractive and was taken to the king's palace.",
    storyId: "bible-esther-chosen",
    reference: "Esther 2:7–9 · simplified",
  },
  "a2-directions": {
    contextSentence: "God gave the Israelites directions as a cloud led them through the wilderness.",
    storyId: "bible-god-leads-israelites",
    reference: "Exodus 13:21–22 · simplified",
  },
  "a2-frightened": {
    contextSentence: "The disciples were frightened when a storm came over the lake.",
    storyId: "bible-jesus-calms-storm",
    reference: "Mark 4:35–41 · simplified",
  },
  "a2-invitation": {
    contextSentence: "Jesus and his disciples received an invitation to a wedding in Cana.",
    storyId: "bible-wedding-at-cana",
    reference: "John 2:1–2 · simplified",
  },
  "a2-lie-down": {
    contextSentence: "Elijah went to lie down under a tree after his long journey.",
    storyId: "bible-elijah-rests",
    reference: "1 Kings 19:4–5 · simplified",
  },
  "a2-get-off": {
    contextSentence: "A man met Jesus as he began to get off the boat by the lake.",
    storyId: "bible-jesus-heals-man-by-lake",
    reference: "Mark 5:1–2 · simplified",
  },
  "a2-grow-up": {
    contextSentence: "Samuel continued to grow up, and he pleased God and the people.",
    storyId: "bible-samuel-grows",
    reference: "1 Samuel 2:26 · simplified",
  },
  "a2-pick-up": {
    contextSentence: "The disciples had to pick up twelve baskets of bread left after the crowd ate.",
    storyId: "bible-feeding-five-thousand",
    reference: "Matthew 14:20 · simplified",
  },

  // Level 47
  "a2-give-back": {
    contextSentence: "Zacchaeus said he would give back four times as much to people he had cheated.",
    storyId: "bible-zacchaeus-changes",
    reference: "Luke 19:1–10 · simplified",
  },
  "a2-conversation": {
    contextSentence: "Jesus had a conversation with a Samaritan woman at a well.",
    storyId: "bible-jesus-and-samaritan-woman",
    reference: "John 4:7–26 · simplified",
  },
  "a2-businesswoman": {
    contextSentence: "Lydia was a businesswoman who sold purple cloth.",
    storyId: "bible-lydia-believes",
    reference: "Acts 16:14–15 · simplified",
  },
  "a2-get-dressed": {
    contextSentence: "Rebekah helped Jacob get dressed in Esau's clothes before he met Isaac.",
    storyId: "bible-jacob-and-esau",
    reference: "Genesis 27:15–17 · simplified",
  },
  "a2-accommodation": {
    contextSentence: "There was no accommodation for Mary and Joseph, so Mary laid Jesus in a manger.",
    storyId: "bible-birth-of-jesus",
    reference: "Luke 2:4–7 · simplified",
  },

  // Level 48
  "a2-fall-over": {
    contextSentence: "Saul started to fall over when a bright light shone around him.",
    storyId: "bible-saul-meets-jesus",
    reference: "Acts 9:3–4 · simplified",
  },
  "a2-get-married": {
    contextSentence: "Jesus and his disciples went to a wedding in Cana, where a couple came to get married.",
    storyId: "bible-wedding-at-cana",
    reference: "John 2:1–2 · simplified",
  },
  "a2-write-down": {
    contextSentence: "Moses began to write down all of God's words for the people.",
    storyId: "bible-moses-writes-gods-words",
    reference: "Exodus 24:4 · simplified",
  },
  "a2-good-looking": {
    contextSentence: "When Samuel saw David, he saw that the young man was good-looking.",
    storyId: "bible-david-chosen-by-samuel",
    reference: "1 Samuel 16:12 · simplified",
  },
}) satisfies BibleStoryContextOverrides;

export const LEVEL_45_49_MANUAL_BIBLE_STORY_REVIEW_BASIS = Object.freeze({
  "a2-furniture": "B-class manual review: Exodus describes the furnishings God commanded for the tabernacle.",
  "a2-make-up": "B-class manual review: Esther's preparation includes cosmetics and special oils before meeting the king.",
  "a2-get-on": "B-class manual review: Jesus gets into a boat with his disciples to cross the lake.",
  "a2-instrument": "B-class manual review: Miriam uses a tambourine, a musical instrument, after the sea crossing.",
  "a2-countryside": "B-class manual review: David is tending sheep away from the town when Samuel calls for him.",
  "a2-attractive": "B-class manual review: Esther is described as attractive before she is brought to the palace.",
  "a2-directions": "B-class manual review: God leads Israel through the wilderness with a cloud, giving route directions.",
  "a2-frightened": "B-class manual review: The disciples are afraid during the storm on the lake.",
  "a2-invitation": "B-class manual review: Jesus and his disciples are invited to the wedding at Cana.",
  "a2-lie-down": "B-class manual review: Elijah lies down under a tree and sleeps after his journey.",
  "a2-get-off": "B-class manual review: Jesus leaves the boat when he reaches the region across the lake.",
  "a2-grow-up": "B-class manual review: Samuel grows up and pleases God and people.",
  "a2-pick-up": "B-class manual review: The disciples collect twelve baskets of leftover bread.",
  "a2-give-back": "B-class manual review: Zacchaeus promises to return four times what he wrongly took.",
  "a2-conversation": "B-class manual review: Jesus speaks at length with the Samaritan woman at the well.",
  "a2-businesswoman": "B-class manual review: Lydia is a seller of purple cloth and therefore works in business.",
  "a2-get-dressed": "B-class manual review: Jacob wears Esau's clothes before he approaches Isaac.",
  "a2-accommodation": "B-class manual review: Mary and Joseph have no accommodation, and Jesus is laid in a manger.",
  "a2-fall-over": "B-class manual review: Saul falls to the ground when the risen Jesus appears to him.",
  "a2-get-married": "B-class manual review: The Cana event is a wedding, where a couple is being married.",
  "a2-write-down": "B-class manual review: Moses writes down the Lord's words after the covenant commands.",
  "a2-good-looking": "B-class manual review: David is described as good-looking when Samuel sees him.",
}) satisfies ManualBibleStoryReviewBasis;

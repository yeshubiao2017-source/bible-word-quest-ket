import type {
  BibleStoryContextOverrides,
  ManualBibleStoryReviewBasis,
} from "./types";

/**
 * Manually reviewed Bible-story contexts for runtime Levels 41–44.
 *
 * These entries are original child-friendly retellings. Each was reviewed for
 * the exact question sense before being promoted from a generic life context.
 * `a2-suggest` is intentionally absent: its frozen lexical sense does not yet
 * align safely with a specific Bible-story sentence.
 */
export const LEVEL_41_44_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES = Object.freeze({
  // Level 41
  "a2-trouble": {
    contextSentence: "The Israelites were in trouble when Pharaoh's army came near.",
    storyId: "bible-crossing-the-red-sea",
    reference: "Exodus 14:10–14 · simplified",
  },
  "a2-bracelet": {
    contextSentence: "Abraham's servant gave Rebekah gold bracelets by the well.",
    storyId: "bible-rebekah-at-the-well",
    reference: "Genesis 24:22 · simplified",
  },

  // Level 42
  "a2-business": {
    contextSentence: "Lydia ran a business selling purple cloth.",
    storyId: "bible-lydia-believes",
    reference: "Acts 16:14–15 · simplified",
  },
  "a2-breakfast": {
    contextSentence: "Jesus made breakfast for the disciples after they came ashore.",
    storyId: "bible-jesus-and-disciples-by-lake",
    reference: "John 21:9–14 · simplified",
  },
  "a2-vegetable": {
    contextSentence: "Daniel and his friends ate vegetables and drank water for ten days.",
    storyId: "bible-daniel-chooses-healthy-food",
    reference: "Daniel 1:12–16 · simplified",
  },

  // Level 43
  "a2-climbing": {
    contextSentence: "Moses was climbing Mount Sinai to meet God.",
    storyId: "bible-moses-on-mount-sinai",
    reference: "Exodus 19:20 · simplified",
  },
  "a2-creature": {
    contextSentence: "God made every living creature that swims in the sea.",
    storyId: "bible-creation",
    reference: "Genesis 1:20–21 · simplified",
  },
  "a2-discover": {
    contextSentence: "Hilkiah was surprised to discover the Book of the Law in the temple.",
    storyId: "bible-book-of-law-found",
    reference: "2 Kings 22:8–11 · simplified",
  },
  "a2-outdoors": {
    contextSentence: "John the Baptist taught people outdoors by the River Jordan.",
    storyId: "bible-john-prepares-way",
    reference: "Matthew 3:1–6 · simplified",
  },
  "a2-surprise": {
    contextSentence: "The empty tomb was a surprise to the women who came early.",
    storyId: "bible-jesus-rises",
    reference: "Luke 24:1–8 · simplified",
  },
  "a2-upstairs": {
    contextSentence: "Jesus ate the Passover meal upstairs with his disciples.",
    storyId: "bible-last-supper",
    reference: "Mark 14:12–16 · simplified",
  },
  "a2-jewellery": {
    contextSentence: "The people gave Aaron their gold jewellery to make a calf.",
    storyId: "bible-golden-calf",
    reference: "Exodus 32:2–4 · simplified",
  },

  // Level 44
  "a2-expensive": {
    contextSentence: "Mary poured expensive perfume on Jesus' feet.",
    storyId: "bible-mary-anoints-jesus",
    reference: "John 12:1–8 · simplified",
  },
  "a2-grandchild": {
    contextSentence: "Saul's grandchild Mephibosheth was welcomed by King David.",
    storyId: "bible-david-kind-to-mephibosheth",
    reference: "2 Samuel 4:4; 9:1–13 · simplified",
  },
  "a2-downstairs": {
    contextSentence: "Peter was downstairs in the courtyard when a servant girl spoke to him.",
    storyId: "bible-peter-denies-jesus",
    reference: "Mark 14:66–72 · simplified",
  },
  "a2-carefully": {
    contextSentence: "Moses' mother carefully covered a basket with tar before placing it among the reeds.",
    storyId: "bible-baby-moses",
    reference: "Exodus 2:1–3 · simplified",
  },
}) satisfies BibleStoryContextOverrides;

export const LEVEL_41_44_MANUAL_BIBLE_STORY_REVIEW_BASIS = Object.freeze({
  "a2-trouble": "B-class lexical audit; Israel faces immediate danger from Pharaoh's army at the Red Sea.",
  "a2-bracelet": "B-class lexical audit; Abraham's servant gives Rebekah gold bracelets at the well.",
  "a2-business": "B-class lexical audit; Lydia is a seller of purple cloth, modelling a commercial business.",
  "a2-breakfast": "B-class lexical audit; the risen Jesus prepares a meal for the disciples by the lake.",
  "a2-vegetable": "B-class lexical audit; Daniel and his friends choose vegetables and water for ten days.",
  "a2-climbing": "B-class lexical audit; Moses goes up Mount Sinai to meet God, modelling the climbing sense.",
  "a2-creature": "B-class lexical audit; creation includes living creatures in the sea.",
  "a2-discover": "B-class lexical audit; Hilkiah finds the Book of the Law in the temple.",
  "a2-outdoors": "B-class lexical audit; John teaches by the River Jordan in an open outdoor setting.",
  "a2-surprise": "B-class lexical audit; the women encounter the unexpected empty tomb.",
  "a2-upstairs": "B-class lexical audit; Jesus shares Passover in an upper room with his disciples.",
  "a2-jewellery": "B-class lexical audit; the people give Aaron gold jewellery in the golden-calf event.",
  "a2-expensive": "B-class lexical audit; Mary uses costly perfume when she anoints Jesus.",
  "a2-grandchild": "B-class lexical audit; 2 Samuel identifies Mephibosheth as Jonathan's son and David welcomes Saul's grandchild.",
  "a2-downstairs": "B-class lexical audit; Peter is below in the courtyard during Jesus' trial.",
  "a2-carefully": "B-class lexical audit; Moses' mother covers his basket to protect it before placing it among the reeds.",
}) satisfies ManualBibleStoryReviewBasis;

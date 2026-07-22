import type { BibleStoryContextOverrides } from "./types";

/**
 * Manually reviewed Bible-story contexts for the runtime Level 37 pilot.
 *
 * These were formerly B-class audit rows because the target form was absent
 * from the short Open Bible Stories corpus. Each entry below was reviewed for
 * its exact question sense and is an original child-friendly retelling.
 */
export const LEVEL_37_PILOT_BIBLE_STORY_CONTEXT_OVERRIDES = Object.freeze({
  "a2-wooden": {
    contextSentence: "Noah built a large wooden ark as God told him.",
    storyId: "noah",
    reference: "Genesis 6:14–22 · simplified",
  },
  "a2-weather": {
    contextSentence: "Jesus' friends were afraid when the weather became stormy on the lake.",
    storyId: "storm",
    reference: "Mark 4:35–41 · simplified",
  },
  "a2-centre-center": {
    contextSentence: "Jesus asked the man with the weak hand to stand in the centre.",
    storyId: "healing-on-sabbath",
    reference: "Luke 6:8–10 · simplified",
  },
  "a2-earring": {
    contextSentence: "An Israelite gave Aaron a gold earring for the golden calf.",
    storyId: "golden-calf",
    reference: "Exodus 32:2–4 · simplified",
  },
  "a2-design-planning": {
    contextSentence: "God showed Moses the design for the tabernacle.",
    storyId: "tabernacle",
    reference: "Exodus 25:8–9 · simplified",
  },
  "a2-stomach": {
    contextSentence: "Jonah prayed to God inside the stomach of the great fish.",
    storyId: "jonah",
    reference: "Jonah 1:17–2:1 · simplified",
  },
  "a2-camping": {
    contextSentence: "The Israelites spent many years camping in the wilderness.",
    storyId: "wilderness",
    reference: "Numbers 9:17–18 · simplified",
  },
  "a2-collect": {
    contextSentence: "The disciples used baskets to collect the bread left after everyone ate.",
    storyId: "feeding-five-thousand",
    reference: "John 6:12–13 · simplified",
  },
  "a2-fishing": {
    contextSentence: "Peter was fishing when Jesus filled the nets with fish.",
    storyId: "great-catch",
    reference: "Luke 5:4–10 · simplified",
  },
  "a2-sailing": {
    contextSentence: "Paul was sailing to Rome when a strong storm came.",
    storyId: "paul-rome-voyage",
    reference: "Acts 27:1–20 · simplified",
  },
}) satisfies BibleStoryContextOverrides;

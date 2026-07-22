import type {
  BibleStoryContextOverrides,
  ManualBibleStoryReviewBasis,
} from "./types";

/**
 * Manually reviewed Bible-story contexts for runtime Levels 35, 36, 38, 39,
 * and 40. These entries came from the lexical B-class pool, so each one has a
 * matching record below that names the concrete story fact supporting it.
 */
export const LEVEL_35_36_38_40_MANUAL_BIBLE_STORY_CONTEXT_OVERRIDES = Object.freeze({
  // Runtime Level 35
  "a2-colour": {
    contextSentence: "Noah saw many colours in the rainbow after the flood.",
    storyId: "noah-rainbow-promise",
    reference: "Genesis 9:12–17 · simplified",
  },
  "a2-design": {
    contextSentence: "God gave Bezalel skill to design beautiful things for the tabernacle.",
    storyId: "bezalel-tabernacle",
    reference: "Exodus 31:1–5 · simplified",
  },
  "a2-thirsty": {
    contextSentence: "Jesus was thirsty when he asked a woman for a drink at the well.",
    storyId: "samaritan-woman",
    reference: "John 4:6–7 · simplified",
  },
  "a2-insect": {
    contextSentence: "An insect called a locust was part of the plague in Egypt.",
    storyId: "egypt-locust-plague",
    reference: "Exodus 10:12–15 · simplified",
  },
  "a2-length": {
    contextSentence: "God told Noah the length of the ark.",
    storyId: "noah",
    reference: "Genesis 6:15 · simplified",
  },
  "a2-memory": {
    contextSentence: "The twelve stones were a memory of crossing the Jordan with God's help.",
    storyId: "jordan-stones",
    reference: "Joshua 4:6–7 · simplified",
  },
  "a2-midday": {
    contextSentence: "At midday, Elijah spoke to the prophets on Mount Carmel.",
    storyId: "elijah",
    reference: "1 Kings 18:27 · simplified",
  },

  // Runtime Level 36
  "a2-nearly": {
    contextSentence: "Peter's net nearly broke because there were so many fish.",
    storyId: "great-catch",
    reference: "Luke 5:6–7 · simplified",
  },
  "a2-supper": {
    contextSentence: "Jesus shared the Passover supper with his disciples.",
    storyId: "last-supper",
    reference: "Luke 22:14–20 · simplified",
  },

  // Runtime Level 38
  "a2-delayed": {
    contextSentence: "Jesus' visit to Lazarus was delayed for two days.",
    storyId: "lazarus",
    reference: "John 11:5–7 · simplified",
  },
  "a2-visitor": {
    contextSentence: "Three visitors came to Abraham's tent, and God promised Sarah a son.",
    storyId: "abraham-visitors",
    reference: "Genesis 18:1–15 · simplified",
  },
  "a2-manager": {
    contextSentence: "Joseph became the manager of Egypt's food during the famine.",
    storyId: "joseph-egypt",
    reference: "Genesis 41:39–57 · simplified",
  },
  "a2-unhappy": {
    contextSentence: "The older brother was unhappy when his lost brother came home.",
    storyId: "lost-son",
    reference: "Luke 15:25–30 · simplified",
  },
  "a2-grandson": {
    contextSentence: "Jacob blessed his grandson Ephraim and Ephraim's brother Manasseh.",
    storyId: "jacob-blesses-grandsons",
    reference: "Genesis 48:13–20 · simplified",
  },

  // Runtime Level 39
  "a2-midnight": {
    contextSentence: "At midnight, Paul and Silas sang to God in prison.",
    storyId: "paul-silas-prison",
    reference: "Acts 16:25–26 · simplified",
  },
  "a2-cooking": {
    contextSentence: "Martha was busy cooking a meal while Mary listened to Jesus.",
    storyId: "martha",
    reference: "Luke 10:38–42 · simplified",
  },
  "a2-crowded": {
    contextSentence: "The shore was crowded with people who came to hear Jesus.",
    storyId: "jesus-teaches-by-lake",
    reference: "Mark 4:1 · simplified",
  },

  // Runtime Level 40
  "a2-explore": {
    contextSentence: "Moses sent twelve men to explore the land of Canaan.",
    storyId: "canaan-spies",
    reference: "Numbers 13:1–3, 17–20 · simplified",
  },
  "a2-goodbye": {
    contextSentence: "Paul said goodbye to the church leaders before he sailed away.",
    storyId: "paul-farewell",
    reference: "Acts 20:36–38 · simplified",
  },
  "a2-harbour": {
    contextSentence: "Paul's ship stopped at the harbour called Fair Havens.",
    storyId: "paul-rome-voyage",
    reference: "Acts 27:8 · simplified",
  },
  "a2-leather": {
    contextSentence: "John the Baptist wore a leather belt around his waist.",
    storyId: "john-baptist",
    reference: "Matthew 3:4 · simplified",
  },
  "a2-missing": {
    contextSentence: "When the women reached the tomb, Jesus' body was missing.",
    storyId: "jesus-rises",
    reference: "Luke 24:1–6 · simplified",
  },
  "a2-perfume": {
    contextSentence: "Mary poured perfume on Jesus' feet with love.",
    storyId: "mary-anoints-jesus",
    reference: "John 12:3 · simplified",
  },
  "a2-perhaps": {
    contextSentence: "Jonathan thought perhaps God would help them.",
    storyId: "jonathan-and-armour-bearer",
    reference: "1 Samuel 14:6 · simplified",
  },
}) satisfies BibleStoryContextOverrides;

/**
 * The old lexical audit only labelled these question IDs as B-class. This map
 * records the exact human review decision for every new story retelling.
 */
export const LEVEL_35_36_38_40_MANUAL_BIBLE_STORY_REVIEW_BASIS = Object.freeze({
  "a2-colour": "B-class lexical audit; Noah's rainbow is the concrete post-flood colour scene.",
  "a2-design": "B-class lexical audit; God gives Bezalel skill to design the tabernacle furnishings.",
  "a2-thirsty": "B-class lexical audit; Jesus asks the Samaritan woman for a drink at the well.",
  "a2-insect": "B-class lexical audit; the locust plague provides the insect event in Egypt.",
  "a2-length": "B-class lexical audit; God gives Noah the ark's measured length.",
  "a2-memory": "B-class lexical audit; the Jordan stones are kept as a memorial of God's help.",
  "a2-midday": "B-class lexical audit; Elijah speaks during the Mount Carmel contest at midday.",
  "a2-nearly": "B-class lexical audit; Peter's net begins to break after the great catch.",
  "a2-supper": "B-class lexical audit; Jesus shares the Passover meal with his disciples.",
  "a2-delayed": "B-class lexical audit; Jesus stays two days before travelling to Lazarus.",
  "a2-visitor": "B-class lexical audit; three visitors come to Abraham's tent with God's promise for Sarah.",
  "a2-manager": "B-class lexical audit; Joseph is appointed to oversee Egypt's stored food.",
  "a2-unhappy": "B-class lexical audit; the older brother is angry when the lost son returns.",
  "a2-grandson": "B-class lexical audit; Jacob blesses Joseph's sons Ephraim and Manasseh.",
  "a2-midnight": "B-class lexical audit; Paul and Silas pray and sing at midnight in prison.",
  "a2-cooking": "B-class lexical audit; Martha prepares the meal while Mary listens to Jesus.",
  "a2-crowded": "B-class lexical audit; a large crowd gathers on the shore to hear Jesus.",
  "a2-explore": "B-class lexical audit; Moses sends twelve men to explore Canaan.",
  "a2-goodbye": "B-class lexical audit; Paul says farewell to the Ephesian church elders.",
  "a2-harbour": "B-class lexical audit; Paul's ship reaches the harbour at Fair Havens.",
  "a2-leather": "B-class lexical audit; John the Baptist wears a leather belt.",
  "a2-missing": "B-class lexical audit; the women find Jesus' tomb empty after the resurrection.",
  "a2-perfume": "B-class lexical audit; Mary pours perfume on Jesus' feet.",
  "a2-perhaps": "B-class lexical audit; Jonathan expresses uncertainty that God may help them.",
}) satisfies ManualBibleStoryReviewBasis;

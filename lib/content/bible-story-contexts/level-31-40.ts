import type { BibleStoryContextOverrides } from "./types";

/**
 * Reviewed A-class candidates for Levels 31–40.
 *
 * Each sentence is an original, child-friendly retelling rather than copied
 * Bible-translation wording. Entries excluded after review remain faith-life
 * contexts so a lexical match never becomes a forced story context.
 */
export const LEVEL_31_40_BIBLE_STORY_CONTEXT_OVERRIDES = Object.freeze({
  "a2-farmer": {
    contextSentence: "Jesus told a story about a farmer who planted seeds.",
    storyId: "farmer-story",
    reference: "Matthew 13:3 · simplified",
  },
  "a2-job": {
    contextSentence: "The lost son got a job feeding pigs.",
    storyId: "lost-son",
    reference: "Luke 15:15 · simplified",
  },
  "a2-king": {
    contextSentence: "David became the king of Israel.",
    storyId: "david",
    reference: "2 Samuel 5:3 · simplified",
  },

  "a2-able": {
    contextSentence: "With God's help, Moses was able to lead the people.",
    storyId: "moses",
    reference: "Exodus 3:12 · simplified",
  },
  "a2-better": {
    contextSentence: "Mary chose the better way when she listened to Jesus.",
    storyId: "martha",
    reference: "Luke 10:42 · simplified",
  },
  "a2-big": {
    contextSentence: "A big fish swallowed Jonah.",
    storyId: "jonah",
    reference: "Jonah 1:17 · simplified",
  },
  "a2-fast": {
    contextSentence: "The father ran fast to meet his lost son.",
    storyId: "lost-son",
    reference: "Luke 15:20 · simplified",
  },
  "a2-great": {
    contextSentence: "God promised Abraham that his family would become a great nation.",
    storyId: "abraham",
    reference: "Genesis 12:2 · simplified",
  },
  "a2-hard": {
    contextSentence: "Moses hit the hard rock, and water came out.",
    storyId: "moses",
    reference: "Numbers 20:11 · simplified",
  },
  "a2-poor": {
    contextSentence: "Jesus said his good news was for poor people.",
    storyId: "nazareth",
    reference: "Luke 4:18 · simplified",
  },
  "a2-real": {
    contextSentence: "Elijah showed everyone that God was real.",
    storyId: "elijah",
    reference: "1 Kings 18:39 · simplified",
  },
  "a2-rich": {
    contextSentence: "A rich young man asked Jesus a question.",
    storyId: "rich-ruler",
    reference: "Mark 10:17–22 · simplified",
  },
  "a2-small": {
    contextSentence: "A boy gave Jesus five small loaves of bread.",
    storyId: "feeding-five-thousand",
    reference: "John 6:9 · simplified",
  },
  "a2-sure": {
    contextSentence: "Thomas was sure Jesus was alive when he saw him.",
    storyId: "thomas",
    reference: "John 20:27–28 · simplified",
  },
  "a2-tall": {
    contextSentence: "Saul was tall, taller than the other men.",
    storyId: "saul",
    reference: "1 Samuel 9:2 · simplified",
  },

  "a2-ago": {
    contextSentence: "Lazarus had died four days ago when Jesus arrived.",
    storyId: "lazarus",
    reference: "John 11:17 · simplified",
  },
  "a2-all": {
    contextSentence: "All the people ate the bread and fish.",
    storyId: "feeding-five-thousand",
    reference: "Mark 6:42 · simplified",
  },
  "a2-but": {
    contextSentence: "The disciples were afraid, but Jesus made the storm quiet.",
    storyId: "storm",
    reference: "Mark 4:39–40 · simplified",
  },
  "a2-by": {
    contextSentence: "Jesus was baptized by John in the river.",
    storyId: "john-baptist",
    reference: "Matthew 3:13–17 · simplified",
  },
  "a2-do": {
    contextSentence: "Noah did what God asked him to do.",
    storyId: "noah",
    reference: "Genesis 6:22 · simplified",
  },
  "a2-end": {
    contextSentence: "At the end, Joseph forgave his brothers.",
    storyId: "joseph-egypt",
    reference: "Genesis 50:17–21 · simplified",
  },
  "a2-few": {
    contextSentence: "A few loaves and fish fed a big crowd.",
    storyId: "feeding-five-thousand",
    reference: "John 6:9–13 · simplified",
  },
  "a2-if": {
    contextSentence: "Jesus told Martha that if she believed, she would see God's glory.",
    storyId: "lazarus",
    reference: "John 11:40 · simplified",
  },
  "a2-no": {
    contextSentence: "Joseph's brothers had no food at home.",
    storyId: "joseph-egypt",
    reference: "Genesis 42:1–3 · simplified",
  },
  "a2-or": {
    contextSentence: "Elijah told the people to choose God or Baal.",
    storyId: "elijah",
    reference: "1 Kings 18:21 · simplified",
  },
  "a2-so": {
    contextSentence: "The crowd was hungry, so Jesus gave them bread.",
    storyId: "feeding-five-thousand",
    reference: "Mark 6:37–42 · simplified",
  },
  "a2-to": {
    contextSentence: "Jesus told the disciples to go to the other side of the lake.",
    storyId: "storm",
    reference: "Mark 4:35 · simplified",
  },
  "a2-up": {
    contextSentence: "Jesus went up a mountain to pray.",
    storyId: "prayer",
    reference: "Luke 6:12 · simplified",
  },

  "a2-get": {
    contextSentence: "The woman came to get water from the well.",
    storyId: "samaritan-woman",
    reference: "John 4:7 · simplified",
  },
  "a2-how": {
    contextSentence: "Nicodemus asked Jesus how a person could be born again.",
    storyId: "nicodemus",
    reference: "John 3:4 · simplified",
  },
  "a2-let": {
    contextSentence: "Jesus told people to let the children come to him.",
    storyId: "children",
    reference: "Mark 10:14 · simplified",
  },
  "a2-new": {
    contextSentence: "Jesus gave his disciples a new command to love one another.",
    storyId: "last-supper",
    reference: "John 13:34 · simplified",
  },
  "a2-not": {
    contextSentence: "Jesus told the disciples not to be afraid.",
    storyId: "storm",
    reference: "Mark 4:40 · simplified",
  },
  "a2-one": {
    contextSentence: "One lost sheep was far from the flock.",
    storyId: "lost-sheep",
    reference: "Luke 15:4 · simplified",
  },
  "a2-out": {
    contextSentence: "Jesus told the bad spirit to come out of the man.",
    storyId: "healing",
    reference: "Mark 5:8 · simplified",
  },
  "a2-top": {
    contextSentence: "Moses met God at the top of the mountain.",
    storyId: "moses",
    reference: "Exodus 19:20 · simplified",
  },
  "a2-who": {
    contextSentence: "Jesus asked his disciples who people thought he was.",
    storyId: "peter",
    reference: "Matthew 16:13–16 · simplified",
  },
  "a2-why": {
    contextSentence: "Jesus asked the disciples why they were afraid.",
    storyId: "storm",
    reference: "Mark 4:40 · simplified",
  },

  "a2-also": {
    contextSentence: "The boy had bread and also two fish.",
    storyId: "feeding-five-thousand",
    reference: "John 6:9 · simplified",
  },
  "a2-away": {
    contextSentence: "The father saw his lost son far away.",
    storyId: "lost-son",
    reference: "Luke 15:20 · simplified",
  },
  "a2-best": {
    contextSentence: "The father gave his son the best clothes.",
    storyId: "lost-son",
    reference: "Luke 15:22 · simplified",
  },
  "a2-bird": {
    contextSentence: "Jesus said that God cares for every bird in the sky.",
    storyId: "mountain-teaching",
    reference: "Matthew 6:26 · simplified",
  },
  "a2-born": {
    contextSentence: "Jesus was born in Bethlehem.",
    storyId: "jesus-born",
    reference: "Luke 2:4–7 · simplified",
  },
  "a2-both": {
    contextSentence: "Both Mary and Joseph cared for Jesus.",
    storyId: "jesus-born",
    reference: "Matthew 1:24–25 · simplified",
  },
  "a2-down": {
    contextSentence: "Zacchaeus climbed down from the tree to meet Jesus.",
    storyId: "zacchaeus",
    reference: "Luke 19:5–6 · simplified",
  },
  "a2-each": {
    contextSentence: "Jesus gave bread to each disciple at the meal.",
    storyId: "last-supper",
    reference: "Luke 22:19 · simplified",
  },
  "a2-even": {
    contextSentence: "The disciples saw that even wind and water obeyed Jesus.",
    storyId: "storm",
    reference: "Mark 4:41 · simplified",
  },
  "a2-fill": {
    contextSentence: "The fish began to fill the fishermen's nets.",
    storyId: "peter-fish",
    reference: "Luke 5:6 · simplified",
  },
  "a2-full": {
    contextSentence: "The fishing nets were full of fish.",
    storyId: "peter-fish",
    reference: "Luke 5:6 · simplified",
  },
  "a2-gift": {
    contextSentence: "Gold was a gift for Jesus from the wise men.",
    storyId: "wise-men",
    reference: "Matthew 2:11 · simplified",
  },
  "a2-glad": {
    contextSentence: "The shepherd was glad when he found the lost sheep.",
    storyId: "lost-sheep",
    reference: "Luke 15:5–6 · simplified",
  },
  "a2-goat": {
    contextSentence: "The older son wanted a goat for a feast with friends.",
    storyId: "lost-son",
    reference: "Luke 15:29 · simplified",
  },
  "a2-gold": {
    contextSentence: "The wise men gave gold to Jesus.",
    storyId: "wise-men",
    reference: "Matthew 2:11 · simplified",
  },
  "a2-hate": {
    contextSentence: "Joseph's brothers began to hate him.",
    storyId: "joseph",
    reference: "Genesis 37:4 · simplified",
  },
  "a2-have": {
    contextSentence: "The disciples did not have enough food for the crowd.",
    storyId: "feeding-five-thousand",
    reference: "Mark 6:37 · simplified",
  },
  "a2-huge": {
    contextSentence: "A huge fish swallowed Jonah.",
    storyId: "jonah",
    reference: "Jonah 1:17 · simplified",
  },
  "a2-yes": {
    contextSentence: "Mary said yes when the angel told her about Jesus.",
    storyId: "angel-mary",
    reference: "Luke 1:26–38 · simplified",
  },

  "a2-into": {
    contextSentence: "Jonah fell into the sea.",
    storyId: "jonah",
    reference: "Jonah 1:15 · simplified",
  },
  "a2-jump": {
    contextSentence: "The healed man could jump with joy.",
    storyId: "peter-john-heal",
    reference: "Acts 3:8 · simplified",
  },
  "a2-kiss": {
    contextSentence: "The father ran to kiss his lost son.",
    storyId: "lost-son",
    reference: "Luke 15:20 · simplified",
  },
  "a2-life": {
    contextSentence: "Noah's family began a new life after the flood.",
    storyId: "noah",
    reference: "Genesis 8:18–22 · simplified",
  },
  "a2-lion": {
    contextSentence: "A lion could not hurt Daniel in the den.",
    storyId: "daniel",
    reference: "Daniel 6:22 · simplified",
  },
  "a2-long": {
    contextSentence: "Noah built a long ark for the animals.",
    storyId: "noah",
    reference: "Genesis 6:15 · simplified",
  },
  "a2-many": {
    contextSentence: "Many people came to hear Jesus teach.",
    storyId: "teaching",
    reference: "Mark 4:1 · simplified",
  },
  "a2-meet": {
    contextSentence: "Moses went up the mountain to meet God.",
    storyId: "moses",
    reference: "Exodus 19:3 · simplified",
  },
  "a2-more": {
    contextSentence: "Jesus gave the crowd more bread than they expected.",
    storyId: "feeding-five-thousand",
    reference: "John 6:11–13 · simplified",
  },
  "a2-must": {
    contextSentence: "God told Noah that he must build an ark.",
    storyId: "noah",
    reference: "Genesis 6:14 · simplified",
  },
  "a2-once": {
    contextSentence: "Jesus once calmed a storm on the lake.",
    storyId: "storm",
    reference: "Mark 4:35–41 · simplified",
  },
  "a2-only": {
    contextSentence: "The boy had only five loaves and two fish.",
    storyId: "feeding-five-thousand",
    reference: "John 6:9 · simplified",
  },
  "a2-over": {
    contextSentence: "Jesus walked over the water to the boat.",
    storyId: "walking-water",
    reference: "Matthew 14:25 · simplified",
  },
  "a2-part": {
    contextSentence: "Joshua gave each tribe a part of the land.",
    storyId: "joshua",
    reference: "Joshua 13:1–7 · simplified",
  },

  "a2-pass": {
    contextSentence: "God said the angel would pass over the marked homes.",
    storyId: "passover",
    reference: "Exodus 12:13 · simplified",
  },
  "a2-pull": {
    contextSentence: "Men used ropes to pull Jeremiah out of a well.",
    storyId: "jeremiah",
    reference: "Jeremiah 38:13 · simplified",
  },
  "a2-sail": {
    contextSentence: "Paul began to sail across the sea in a ship.",
    storyId: "paul-shipwreck",
    reference: "Acts 27:1–2 · simplified",
  },
  "a2-side": {
    contextSentence: "The Israelites walked with water on each side.",
    storyId: "exodus",
    reference: "Exodus 14:22 · simplified",
  },
  "a2-sign": {
    contextSentence: "A rainbow was a sign of God's promise to Noah.",
    storyId: "noah",
    reference: "Genesis 9:13 · simplified",
  },
  "a2-some": {
    contextSentence: "Some people brought their sick friends to Jesus.",
    storyId: "healing",
    reference: "Mark 2:3 · simplified",
  },
  "a2-such": {
    contextSentence: "Jesus said such a small seed can grow into a big plant.",
    storyId: "mustard-seed",
    reference: "Matthew 13:31–32 · simplified",
  },
  "a2-than": {
    contextSentence: "Goliath was taller than David.",
    storyId: "david-goliath",
    reference: "1 Samuel 17:4, 42 · simplified",
  },
  "a2-then": {
    contextSentence: "Jesus broke the bread, then gave it to the disciples.",
    storyId: "feeding-five-thousand",
    reference: "Matthew 14:19 · simplified",
  },
  "a2-very": {
    contextSentence: "The disciples were very surprised when Jesus calmed the storm.",
    storyId: "storm",
    reference: "Mark 4:41 · simplified",
  },
  "a2-wake": {
    contextSentence: "Jesus said he would wake Lazarus.",
    storyId: "lazarus",
    reference: "John 11:11 · simplified",
  },
  "a2-wall": {
    contextSentence: "Nehemiah helped the people build Jerusalem's wall.",
    storyId: "nehemiah",
    reference: "Nehemiah 4:6 · simplified",
  },
  "a2-what": {
    contextSentence: "Moses asked God what he should say to the people.",
    storyId: "moses",
    reference: "Exodus 3:13 · simplified",
  },

  "a2-about": {
    contextSentence: "About five thousand men came to hear Jesus.",
    storyId: "feeding-five-thousand",
    reference: "Matthew 14:21 · simplified",
  },
  "a2-above": {
    contextSentence: "A star shone above the place where Jesus was born.",
    storyId: "wise-men",
    reference: "Matthew 2:9 · simplified",
  },
  "a2-again": {
    contextSentence: "Jesus gave Lazarus life again.",
    storyId: "lazarus",
    reference: "John 11:43–44 · simplified",
  },
  "a2-agree": {
    contextSentence: "The leaders did not agree about who Jesus was.",
    storyId: "teaching",
    reference: "John 7:43 · simplified",
  },
  "a2-allow": {
    contextSentence: "Moses asked Pharaoh to allow the people to leave.",
    storyId: "moses",
    reference: "Exodus 5:1 · simplified",
  },
  "a2-along": {
    contextSentence: "Moses led the people along the dry path through the sea.",
    storyId: "exodus",
    reference: "Exodus 14:22 · simplified",
  },
  "a2-among": {
    contextSentence: "Jesus stood among his disciples after he rose again.",
    storyId: "resurrection",
    reference: "Luke 24:36 · simplified",
  },
  "a2-badly": {
    contextSentence: "The man was badly hurt on the road.",
    storyId: "good-samaritan",
    reference: "Luke 10:30 · simplified",
  },
  "a2-birth": {
    contextSentence: "The birth of Jesus brought joy to the shepherds.",
    storyId: "jesus-born",
    reference: "Luke 2:10–20 · simplified",
  },
  "a2-camel": {
    contextSentence: "Jesus used a camel in a lesson about rich people.",
    storyId: "rich-ruler",
    reference: "Mark 10:25 · simplified",
  },
  "a2-could": {
    contextSentence: "The disciples learned that God could do what people could not do.",
    storyId: "rich-ruler",
    reference: "Mark 10:27 · simplified",
  },
  "a2-cover": {
    contextSentence: "Flood water began to cover the earth.",
    storyId: "noah",
    reference: "Genesis 7:19 · simplified",
  },
  "a2-crowd": {
    contextSentence: "A large crowd came to hear Jesus teach.",
    storyId: "teaching",
    reference: "Mark 4:1 · simplified",
  },
  "a2-dream": {
    contextSentence: "An angel spoke to Joseph in a dream.",
    storyId: "joseph-dream",
    reference: "Matthew 1:20 · simplified",
  },
  "a2-empty": {
    contextSentence: "The jar of flour never became empty.",
    storyId: "elijah",
    reference: "1 Kings 17:16 · simplified",
  },
  "a2-every": {
    contextSentence: "Jesus welcomed every child who came to him.",
    storyId: "children",
    reference: "Mark 10:13–16 · simplified",
  },
  "a2-first": {
    contextSentence: "On the first day of the week, the women found the tomb empty.",
    storyId: "empty-tomb",
    reference: "John 20:1 · simplified",
  },
  "a2-with": {
    contextSentence: "Jesus ate with his disciples before he died.",
    storyId: "last-supper",
    reference: "Luke 22:14–20 · simplified",
  },

  "a2-front": {
    contextSentence: "The woman came in front of Jesus and told him the truth.",
    storyId: "healing",
    reference: "Mark 5:33 · simplified",
  },
  "a2-large": {
    contextSentence: "Noah built a large ark for his family and the animals.",
    storyId: "noah",
    reference: "Genesis 6:14–16 · simplified",
  },
  "a2-later": {
    contextSentence: "Later, Joseph saw his brothers in Egypt.",
    storyId: "joseph-egypt",
    reference: "Genesis 42:6 · simplified",
  },
  "a2-never": {
    contextSentence: "God promised Noah he would never again destroy the earth with a flood.",
    storyId: "noah",
    reference: "Genesis 9:11 · simplified",
  },
  "a2-noise": {
    contextSentence: "A loud noise like wind filled the house at Pentecost.",
    storyId: "pentecost",
    reference: "Acts 2:2 · simplified",
  },
  "a2-offer": {
    contextSentence: "The Samaritan chose to offer help to the hurt man.",
    storyId: "good-samaritan",
    reference: "Luke 10:33–34 · simplified",
  },
  "a2-often": {
    contextSentence: "Jesus often went away to pray.",
    storyId: "prayer",
    reference: "Luke 5:16 · simplified",
  },
  "a2-piece": {
    contextSentence: "Jesus gave each disciple a piece of bread.",
    storyId: "last-supper",
    reference: "Luke 22:19 · simplified",
  },
  "a2-point": {
    contextSentence: "John used his words to point people to Jesus.",
    storyId: "john-baptist",
    reference: "John 1:29 · simplified",
  },

  "a2-shame": {
    contextSentence: "Adam and Eve felt shame after they disobeyed God.",
    storyId: "sin-enters-world",
    reference: "Genesis 3:7–10 · simplified",
  },
  "a2-shout": {
    contextSentence: "The people gave a shout, and Jericho's wall fell.",
    storyId: "jericho",
    reference: "Joshua 6:20 · simplified",
  },
  "a2-since": {
    contextSentence: "Since Jesus healed him, the man could walk and jump.",
    storyId: "peter-john-heal",
    reference: "Acts 3:8 · simplified",
  },
  "a2-snake": {
    contextSentence: "A snake tempted Eve in the garden.",
    storyId: "sin-enters-world",
    reference: "Genesis 3:1 · simplified",
  },
  "a2-steal": {
    contextSentence: "God taught his people not to steal.",
    storyId: "moses",
    reference: "Exodus 20:15 · simplified",
  },
  "a2-still": {
    contextSentence: "The water was still after Jesus calmed the storm.",
    storyId: "storm",
    reference: "Mark 4:39 · simplified",
  },
  "a2-there": {
    contextSentence: "There was no room for Mary and Joseph at the guest place.",
    storyId: "jesus-born",
    reference: "Luke 2:7 · simplified",
  },
  "a2-twice": {
    contextSentence: "Moses hit the rock twice.",
    storyId: "moses",
    reference: "Numbers 20:11 · simplified",
  },
  "a2-until": {
    contextSentence: "The disciples waited until the Holy Spirit came.",
    storyId: "pentecost",
    reference: "Acts 1:4–5 · simplified",
  },
  "a2-where": {
    contextSentence: "God told Philip where to go on the desert road.",
    storyId: "philip",
    reference: "Acts 8:26 · simplified",
  },
  "a2-while": {
    contextSentence: "While Jesus prayed, his face shone brightly.",
    storyId: "transfiguration",
    reference: "Luke 9:29 · simplified",
  },
  "a2-whole": {
    contextSentence: "The whole crowd ate until they were full.",
    storyId: "feeding-five-thousand",
    reference: "John 6:12 · simplified",
  },
  "a2-whose": {
    contextSentence: "Jesus asked whose face was on a coin.",
    storyId: "coin-question",
    reference: "Matthew 22:20 · simplified",
  },
}) satisfies BibleStoryContextOverrides;

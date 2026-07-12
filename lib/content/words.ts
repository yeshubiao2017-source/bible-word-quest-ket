export type Difficulty = "a2-easy" | "a2-standard" | "b1-challenge";

export type Level = "a2" | "b1";

export type StoryGloss = Readonly<{
  term: string;
  meaningZh: string;
}>;

export type PhonicsExercise = Readonly<{
  pattern: string;
  answer: string;
  options: readonly string[];
  soundBlocks: readonly string[];
}>;

export type WordEntry = Readonly<{
  id: string;
  word: string;
  level: Level;
  difficulty: Difficulty;
  meaningZh: string;
  choicesZh: readonly [string, string, string];
  contextSentence: string;
  reference: string;
  storyGlosses: readonly StoryGloss[];
  acceptedSpellings: readonly string[];
  phonics: PhonicsExercise;
}>;

export type ListeningPassage = Readonly<{
  id: string;
  title: string;
  text: string;
  reference: string;
  targetWordIds: readonly string[];
}>;

type EntryInput = Readonly<{
  id: string;
  word: string;
  difficulty: Difficulty;
  meaningZh: string;
  distractorsZh: readonly [string, string];
  sentence: string;
  reference: string;
  pattern: string;
  answer: string;
  options: readonly string[];
  soundBlocks: readonly string[];
  storyGlosses?: readonly (readonly [string, string])[];
  acceptedSpellings?: readonly string[];
}>;

function entry({
  id,
  word,
  difficulty,
  meaningZh,
  distractorsZh,
  sentence,
  reference,
  pattern,
  answer,
  options,
  soundBlocks,
  storyGlosses = [],
  acceptedSpellings,
}: EntryInput): WordEntry {
  const frozenGlosses = Object.freeze(
    storyGlosses.map(([term, glossMeaningZh]) =>
      Object.freeze({ term, meaningZh: glossMeaningZh }),
    ),
  );
  const frozenPhonics: PhonicsExercise = Object.freeze({
    pattern,
    answer,
    options: Object.freeze([...options]),
    soundBlocks: Object.freeze([...soundBlocks]),
  });
  const frozenChoices = Object.freeze([
    meaningZh,
    distractorsZh[0],
    distractorsZh[1],
  ] as const);

  return Object.freeze({
    id,
    word,
    level: difficulty === "b1-challenge" ? "b1" : "a2",
    difficulty,
    meaningZh,
    choicesZh: frozenChoices,
    contextSentence: sentence,
    reference,
    storyGlosses: frozenGlosses,
    acceptedSpellings: Object.freeze([...(acceptedSpellings ?? [word])]),
    phonics: frozenPhonics,
  });
}

export const WORDS: readonly WordEntry[] = Object.freeze([
  entry({ id: "a2-boat", word: "boat", difficulty: "a2-easy", meaningZh: "船", distractorsZh: ["房子", "山"], sentence: "Jesus got into the boat, and his disciples followed him.", reference: "Matthew 8:23 · simplified", pattern: "b _ t", answer: "oa", options: ["oa", "oo", "ou"], soundBlocks: ["b", "oa", "t"], storyGlosses: [["disciples", "门徒"]] }),
  entry({ id: "a2-lake", word: "lake", difficulty: "a2-easy", meaningZh: "湖", distractorsZh: ["道路", "天空"], sentence: "Jesus and his disciples went across the lake.", reference: "Mark 4:35 · simplified", pattern: "l _ ke", answer: "a", options: ["a", "i", "o"], soundBlocks: ["l", "a", "ke"], storyGlosses: [["disciples", "门徒"]] }),
  entry({ id: "a2-sleep", word: "sleep", difficulty: "a2-standard", meaningZh: "睡觉", distractorsZh: ["跑步", "说话"], sentence: "Jesus went to sleep in the boat.", reference: "Mark 4:38 · simplified", pattern: "sl _ p", answer: "ee", options: ["ee", "ea", "ie"], soundBlocks: ["sl", "ee", "p"] }),
  entry({ id: "a2-afraid", word: "afraid", difficulty: "a2-standard", meaningZh: "害怕的", distractorsZh: ["饥饿的", "安静的"], sentence: "The disciples were afraid when the storm became strong.", reference: "Mark 4:37–40 · simplified", pattern: "afr _ d", answer: "ai", options: ["ai", "ay", "ea"], soundBlocks: ["a", "fr", "ai", "d"], storyGlosses: [["disciples", "门徒"]] }),
  entry({ id: "a2-bread", word: "bread", difficulty: "a2-easy", meaningZh: "面包", distractorsZh: ["鱼", "牛奶"], sentence: "A boy had five small loaves of bread.", reference: "John 6:9 · simplified", pattern: "br _ d", answer: "ea", options: ["ea", "ee", "ai"], soundBlocks: ["br", "ea", "d"], storyGlosses: [["loaves", "一条条面包，loaf 的复数"]] }),
  entry({ id: "a2-fish", word: "fish", difficulty: "a2-easy", meaningZh: "鱼", distractorsZh: ["鸟", "羊"], sentence: "The boy also had two small fish.", reference: "John 6:9 · simplified", pattern: "f _ sh", answer: "i", options: ["i", "e", "a"], soundBlocks: ["f", "i", "sh"] }),
  entry({ id: "a2-hungry", word: "hungry", difficulty: "a2-standard", meaningZh: "饥饿的", distractorsZh: ["疲倦的", "高兴的"], sentence: "The people were hungry after following Jesus.", reference: "Matthew 14:15 · simplified", pattern: "h _ ngry", answer: "u", options: ["u", "a", "o"], soundBlocks: ["h", "u", "n", "gr", "y"] }),
  entry({ id: "a2-share", word: "share", difficulty: "a2-standard", meaningZh: "分享", distractorsZh: ["寻找", "睡觉"], sentence: "Jesus gave the food to his disciples to share with the people.", reference: "Matthew 14:19 · simplified", pattern: "sh _", answer: "are", options: ["are", "air", "ear"], soundBlocks: ["sh", "are"], storyGlosses: [["disciples", "门徒"]] }),
  entry({ id: "a2-sheep", word: "sheep", difficulty: "a2-easy", meaningZh: "羊", distractorsZh: ["狮子", "鸟"], sentence: "A shepherd had one hundred sheep.", reference: "Luke 15:4 · simplified", pattern: "sh _ p", answer: "ee", options: ["ee", "ea", "ie"], soundBlocks: ["sh", "ee", "p"], storyGlosses: [["shepherd", "牧羊人"]] }),
  entry({ id: "a2-lost", word: "lost", difficulty: "a2-standard", meaningZh: "迷路的；丢失的", distractorsZh: ["安全的", "富有的"], sentence: "One sheep was lost.", reference: "Luke 15:4 · simplified", pattern: "l _ st", answer: "o", options: ["o", "a", "u"], soundBlocks: ["l", "o", "st"] }),
  entry({ id: "a2-find", word: "find", difficulty: "a2-standard", meaningZh: "找到", distractorsZh: ["建造", "携带"], sentence: "The shepherd went to find the lost sheep.", reference: "Luke 15:4 · simplified", pattern: "f _ nd", answer: "i", options: ["i", "e", "a"], soundBlocks: ["f", "i", "nd"], storyGlosses: [["shepherd", "牧羊人"]] }),
  entry({ id: "a2-home", word: "home", difficulty: "a2-easy", meaningZh: "家", distractorsZh: ["船", "田野"], sentence: "He carried the sheep home with joy.", reference: "Luke 15:5–6 · simplified", pattern: "h _ me", answer: "o", options: ["o", "a", "u"], soundBlocks: ["h", "o", "me"], storyGlosses: [["joy", "喜乐"]] }),
  entry({ id: "b1-calm", word: "calm", difficulty: "b1-challenge", meaningZh: "平静的", distractorsZh: ["强壮的", "危险的"], sentence: "The lake became calm when Jesus spoke.", reference: "Mark 4:39 · simplified", pattern: "c _ m", answer: "al", options: ["al", "ol", "ul"], soundBlocks: ["c", "al", "m"] }),
  entry({ id: "b1-promise", word: "promise", difficulty: "b1-challenge", meaningZh: "承诺", distractorsZh: ["问题", "礼物"], sentence: "God made a promise and placed a rainbow in the clouds.", reference: "Genesis 9:13 · simplified", pattern: "pr _ mise", answer: "o", options: ["o", "a", "u"], soundBlocks: ["pro", "mise"], storyGlosses: [["rainbow", "彩虹"]] }),
  entry({ id: "b1-protect", word: "protect", difficulty: "b1-challenge", meaningZh: "保护", distractorsZh: ["选择", "解释"], sentence: "The shepherd stayed near to protect the sheep.", reference: "John 10:11–12 · simplified", pattern: "pr _ tect", answer: "o", options: ["o", "a", "e"], soundBlocks: ["pro", "tect"], storyGlosses: [["shepherd", "牧羊人"]] }),
]);

export const LISTENING_PASSAGE: ListeningPassage = Object.freeze({
  id: "storm-listening-1",
  title: "Jesus Calms the Storm",
  text: "Jesus and his disciples were in a boat on the lake. Jesus went to sleep. A strong storm came, and the disciples were afraid. Jesus spoke, and the lake became calm.",
  reference: "Mark 4:35–41 · simplified",
  targetWordIds: Object.freeze([
    "a2-boat",
    "a2-lake",
    "a2-sleep",
    "a2-afraid",
    "b1-calm",
  ]),
});

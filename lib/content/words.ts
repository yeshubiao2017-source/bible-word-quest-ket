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
  levelId: number;
  level: Level;
  difficulty: Difficulty;
  meaningZh: string;
  choicesZh: readonly [string, string, string, string];
  contextSentence: string;
  reference: string;
  storyGlosses: readonly StoryGloss[];
  acceptedSpellings: readonly string[];
  phonics: PhonicsExercise | null;
}>;

export type ListeningPassage = Readonly<{
  id: string;
  title: string;
  text: string;
  reference: string;
  targetWordIds: readonly string[];
}>;

type PhonicsInput = Readonly<{
  pattern: string;
  answer: string;
  options: readonly string[];
  soundBlocks: readonly string[];
}>;

type ContentInput = Readonly<{
  word: string;
  meaningZh: string;
  sentence: string;
  reference: string;
  difficulty?: "a2-easy" | "a2-standard";
  phonics?: PhonicsInput;
  storyGlosses?: readonly (readonly [string, string])[];
}>;

type EntryInput = ContentInput &
  Readonly<{
    levelId: number;
    distractorsZh: readonly [string, string, string];
  }>;

function entry({
  levelId,
  word,
  meaningZh,
  distractorsZh,
  sentence,
  reference,
  difficulty = "a2-standard",
  phonics,
  storyGlosses = [],
}: EntryInput): WordEntry {
  const frozenGlosses = Object.freeze(
    storyGlosses.map(([term, glossMeaningZh]) =>
      Object.freeze({ term, meaningZh: glossMeaningZh }),
    ),
  );
  const frozenPhonics: PhonicsExercise | null = phonics
    ? Object.freeze({
        pattern: phonics.pattern,
        answer: phonics.answer,
        options: Object.freeze([...phonics.options]),
        soundBlocks: Object.freeze([...phonics.soundBlocks]),
      })
    : null;

  return Object.freeze({
    id: `a2-${word}`,
    word,
    levelId,
    level: "a2" as const,
    difficulty,
    meaningZh,
    choicesZh: Object.freeze([
      meaningZh,
      distractorsZh[0],
      distractorsZh[1],
      distractorsZh[2],
    ] as const),
    contextSentence: sentence,
    reference,
    storyGlosses: frozenGlosses,
    acceptedSpellings: Object.freeze([word]),
    phonics: frozenPhonics,
  });
}

function levelEntries(
  levelId: number,
  inputs: readonly ContentInput[],
): readonly WordEntry[] {
  if (inputs.length !== 5) throw new Error(`LEVEL_WORD_COUNT:${levelId}`);
  const meanings = inputs.map(({ meaningZh }) => meaningZh);
  return inputs.map((input, index) =>
    entry({
      ...input,
      levelId,
      distractorsZh: [
        meanings[(index + 1) % meanings.length]!,
        meanings[(index + 2) % meanings.length]!,
        meanings[(index + 3) % meanings.length]!,
      ],
    }),
  );
}

const level1 = levelEntries(1, [
  { word: "boat", meaningZh: "船", sentence: "Jesus got into the boat, and his disciples followed him.", reference: "Matthew 8:23 · simplified", difficulty: "a2-easy", phonics: { pattern: "b _ t", answer: "oa", options: ["oa", "oo", "ou"], soundBlocks: ["b", "oa", "t"] }, storyGlosses: [["disciples", "门徒"]] },
  { word: "lake", meaningZh: "湖", sentence: "Jesus and his disciples went across the lake.", reference: "Mark 4:35 · simplified", difficulty: "a2-easy", phonics: { pattern: "l _ ke", answer: "a", options: ["a", "i", "o"], soundBlocks: ["l", "a", "ke"] }, storyGlosses: [["disciples", "门徒"]] },
  { word: "home", meaningZh: "家", sentence: "He carried the sheep home with joy.", reference: "Luke 15:5–6 · simplified", difficulty: "a2-easy", phonics: { pattern: "h _ me", answer: "o", options: ["o", "a", "u"], soundBlocks: ["h", "o", "me"] }, storyGlosses: [["joy", "喜乐"]] },
  { word: "bread", meaningZh: "面包", sentence: "A boy had five small loaves of bread.", reference: "John 6:9 · simplified", difficulty: "a2-easy", phonics: { pattern: "br _ d", answer: "ea", options: ["ea", "ee", "ai"], soundBlocks: ["br", "ea", "d"] }, storyGlosses: [["loaves", "一条条面包，loaf 的复数"]] },
  { word: "fish", meaningZh: "鱼", sentence: "The boy also had two small fish.", reference: "John 6:9 · simplified", difficulty: "a2-easy", phonics: { pattern: "f _ sh", answer: "i", options: ["i", "e", "a"], soundBlocks: ["f", "i", "sh"] } },
]);

const level2 = levelEntries(2, [
  { word: "sleep", meaningZh: "睡觉", sentence: "Jesus went to sleep in the boat.", reference: "Mark 4:38 · simplified", phonics: { pattern: "sl _ p", answer: "ee", options: ["ee", "ea", "ie"], soundBlocks: ["sl", "ee", "p"] } },
  { word: "find", meaningZh: "找到", sentence: "The shepherd went to find the lost sheep.", reference: "Luke 15:4 · simplified", phonics: { pattern: "f _ nd", answer: "i", options: ["i", "e", "a"], soundBlocks: ["f", "i", "nd"] }, storyGlosses: [["shepherd", "牧羊人"]] },
  { word: "share", meaningZh: "分享", sentence: "Jesus gave the food to his disciples to share with the people.", reference: "Matthew 14:19 · simplified", phonics: { pattern: "sh _", answer: "are", options: ["are", "air", "ear"], soundBlocks: ["sh", "are"] }, storyGlosses: [["disciples", "门徒"]] },
  { word: "hungry", meaningZh: "饥饿的", sentence: "The people were hungry after following Jesus.", reference: "Matthew 14:15 · simplified", phonics: { pattern: "h _ ngry", answer: "u", options: ["u", "a", "o"], soundBlocks: ["h", "u", "n", "gr", "y"] } },
  { word: "sheep", meaningZh: "羊", sentence: "A shepherd had one hundred sheep.", reference: "Luke 15:4 · simplified", difficulty: "a2-easy", phonics: { pattern: "sh _ p", answer: "ee", options: ["ee", "ea", "ie"], soundBlocks: ["sh", "ee", "p"] }, storyGlosses: [["shepherd", "牧羊人"]] },
]);

const level3 = levelEntries(3, [
  { word: "afraid", meaningZh: "害怕的", sentence: "The disciples were afraid when the storm became strong.", reference: "Mark 4:37–40 · simplified", phonics: { pattern: "afr _ d", answer: "ai", options: ["ai", "ay", "ea"], soundBlocks: ["a", "fr", "ai", "d"] }, storyGlosses: [["disciples", "门徒"]] },
  { word: "lost", meaningZh: "迷路的；丢失的", sentence: "One sheep was lost.", reference: "Luke 15:4 · simplified", phonics: { pattern: "l _ st", answer: "o", options: ["o", "a", "u"], soundBlocks: ["l", "o", "st"] } },
  { word: "family", meaningZh: "家庭", sentence: "Joshua and his family chose to serve the Lord.", reference: "Joshua 24:15 · simplified" },
  { word: "child", meaningZh: "孩子", sentence: "Jesus welcomed each child who came to him.", reference: "Mark 10:14 · simplified" },
  { word: "friend", meaningZh: "朋友", sentence: "Jesus called Lazarus his friend.", reference: "John 11:11 · simplified" },
]);

const level4 = levelEntries(4, [
  { word: "house", meaningZh: "房子", sentence: "The wise man built his house on rock.", reference: "Matthew 7:24 · simplified" },
  { word: "road", meaningZh: "道路", sentence: "A wounded man lay beside the road.", reference: "Luke 10:30 · simplified" },
  { word: "water", meaningZh: "水", sentence: "Jesus offered the woman living water.", reference: "John 4:10 · simplified" },
  { word: "food", meaningZh: "食物", sentence: "Jesus gave food to the hungry crowd.", reference: "Matthew 14:19 · simplified" },
  { word: "money", meaningZh: "钱", sentence: "A woman found her lost money and called her friends.", reference: "Luke 15:8–9 · simplified" },
]);

const level5 = levelEntries(5, [
  { word: "help", meaningZh: "帮助", sentence: "A kind Samaritan stopped to help the hurt man.", reference: "Luke 10:33–34 · simplified" },
  { word: "follow", meaningZh: "跟随", sentence: "Jesus asked Peter to follow him.", reference: "Matthew 4:19 · simplified" },
  { word: "listen", meaningZh: "听", sentence: "Mary sat near Jesus to listen to him.", reference: "Luke 10:39 · simplified" },
  { word: "answer", meaningZh: "回答", sentence: "Samuel gave an answer when God called his name.", reference: "1 Samuel 3:10 · simplified" },
  { word: "ask", meaningZh: "询问", sentence: "God came to Solomon and began to ask what gift he wanted.", reference: "1 Kings 3:5 · simplified" },
]);

const level6 = levelEntries(6, [
  { word: "believe", meaningZh: "相信", sentence: "Thomas saw Jesus and began to believe.", reference: "John 20:27–29 · simplified" },
  { word: "choose", meaningZh: "选择", sentence: "Jesus said Mary was right to choose listening to him.", reference: "Luke 10:42 · simplified" },
  { word: "carry", meaningZh: "携带", sentence: "Four friends helped carry a man to Jesus.", reference: "Mark 2:3 · simplified" },
  { word: "remember", meaningZh: "记得", sentence: "Joseph asked the man to remember him.", reference: "Genesis 40:14 · simplified" },
  { word: "return", meaningZh: "返回", sentence: "The lost son decided to return to his father.", reference: "Luke 15:18 · simplified" },
]);

const level7 = levelEntries(7, [
  { word: "strong", meaningZh: "强壮的", sentence: "Samson was strong when God gave him strength.", reference: "Judges 14:6 · simplified" },
  { word: "safe", meaningZh: "安全的", sentence: "Noah and his family were safe inside the ark.", reference: "Genesis 7:23 · simplified" },
  { word: "kind", meaningZh: "友善的", sentence: "Ruth was kind to Naomi and stayed with her.", reference: "Ruth 1:16 · simplified" },
  { word: "ready", meaningZh: "准备好的", sentence: "The servants kept their lamps ready.", reference: "Matthew 25:7 · simplified" },
  { word: "important", meaningZh: "重要的", sentence: "Jesus taught that loving God is the most important command.", reference: "Mark 12:29–30 · simplified" },
]);

const level8 = levelEntries(8, [
  { word: "journey", meaningZh: "旅程", sentence: "The wise men began a long journey to find Jesus.", reference: "Matthew 2:1–2 · simplified" },
  { word: "village", meaningZh: "村庄", sentence: "Jesus entered a village where Martha welcomed him.", reference: "Luke 10:38 · simplified" },
  { word: "arrive", meaningZh: "到达", sentence: "Jesus did not arrive in Bethany until Lazarus had died.", reference: "John 11:6–17 · simplified" },
  { word: "leave", meaningZh: "离开", sentence: "Abraham obeyed God and prepared to leave his home.", reference: "Genesis 12:1–4 · simplified" },
  { word: "decide", meaningZh: "决定", sentence: "Daniel had to decide not to eat the king's food.", reference: "Daniel 1:8 · simplified" },
]);

const level9 = levelEntries(9, [
  { word: "message", meaningZh: "信息", sentence: "An angel brought Mary a message from God.", reference: "Luke 1:26–31 · simplified" },
  { word: "promise", meaningZh: "承诺", sentence: "God made a promise and placed a rainbow in the clouds.", reference: "Genesis 9:13 · simplified", storyGlosses: [["rainbow", "彩虹"]] },
  { word: "protect", meaningZh: "保护", sentence: "The shepherd stayed near to protect the sheep.", reference: "John 10:11–12 · simplified", storyGlosses: [["shepherd", "牧羊人"]] },
  { word: "forgive", meaningZh: "原谅", sentence: "Jesus taught Peter to forgive again and again.", reference: "Matthew 18:21–22 · simplified" },
  { word: "truth", meaningZh: "真相", sentence: "Jesus said that the truth would make people free.", reference: "John 8:32 · simplified" },
]);

const level10 = levelEntries(10, [
  { word: "calm", meaningZh: "平静的", sentence: "The lake became calm when Jesus spoke.", reference: "Mark 4:39 · simplified" },
  { word: "dangerous", meaningZh: "危险的", sentence: "Paul's ship sailed through a dangerous storm.", reference: "Acts 27:14–20 · simplified" },
  { word: "surprised", meaningZh: "惊讶的", sentence: "The disciples were surprised when Jesus walked on the water.", reference: "Matthew 14:25–27 · simplified", storyGlosses: [["disciples", "门徒"]] },
  { word: "worried", meaningZh: "担心的", sentence: "Martha was worried about many things.", reference: "Luke 10:41 · simplified" },
  { word: "wonderful", meaningZh: "极好的；奇妙的", sentence: "The people saw the wonderful things Jesus did.", reference: "Matthew 21:15 · simplified" },
]);

export const WORDS: readonly WordEntry[] = Object.freeze([
  ...level1,
  ...level2,
  ...level3,
  ...level4,
  ...level5,
  ...level6,
  ...level7,
  ...level8,
  ...level9,
  ...level10,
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
    "a2-calm",
  ]),
});

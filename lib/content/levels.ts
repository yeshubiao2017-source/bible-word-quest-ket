export type LevelDefinition = Readonly<{
  id: number;
  title: string;
  wordIds: readonly string[];
}>;

const levelInputs = [
  { id: 1, title: "启程", words: ["boat", "lake", "home", "bread", "fish"] },
  { id: 2, title: "寻找", words: ["sleep", "find", "share", "hungry", "sheep"] },
  { id: 3, title: "同行", words: ["afraid", "lost", "family", "child", "friend"] },
  { id: 4, title: "日常", words: ["house", "road", "water", "food", "money"] },
  { id: 5, title: "回应", words: ["help", "follow", "listen", "answer", "ask"] },
  { id: 6, title: "选择", words: ["believe", "choose", "carry", "remember", "return"] },
  { id: 7, title: "品格", words: ["strong", "safe", "kind", "ready", "important"] },
  { id: 8, title: "旅程", words: ["journey", "village", "arrive", "leave", "decide"] },
  { id: 9, title: "信息", words: ["message", "promise", "protect", "forgive", "truth"] },
  { id: 10, title: "勇气", words: ["calm", "dangerous", "surprised", "worried", "wonderful"] },
] as const;

export const LEVELS: readonly LevelDefinition[] = Object.freeze(
  levelInputs.map(({ id, title, words }) =>
    Object.freeze({
      id,
      title,
      wordIds: Object.freeze(words.map((word) => `a2-${word}`)),
    }),
  ),
);

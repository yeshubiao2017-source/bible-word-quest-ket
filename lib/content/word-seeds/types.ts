export type StoryGlossSeed = Readonly<{
  term: string;
  meaningZh: string;
}>;

export type ContextKind = "bible-story" | "christian-life" | "faith-life";

export type WordSeed = Readonly<{
  id: string;
  cardId: string;
  word: string;
  partOfSpeech: string;
  sense: string;
  meaningZh: string;
  contextSentence: string;
  contextKind: ContextKind;
  storyId: string;
  reference: string;
  storyGlosses?: readonly StoryGlossSeed[];
  sourceStableId: string;
  coverageStatus: "matched";
  acceptedSpellings: readonly string[];
  placementRepresentative?: true;
}>;

export type WordSeedRow = readonly [
  id: string,
  partOfSpeech: string,
  sense: string,
  meaningZh: string,
  contextSentence: string,
  storyId: string,
  reference: string,
  storyGlosses?: readonly StoryGlossSeed[],
];

export type FullWordSeedRow = readonly [
  id: string,
  cardId: string,
  word: string,
  partOfSpeech: string,
  sense: string,
  meaningZh: string,
  contextSentence: string,
  contextKind: ContextKind,
  storyId: string,
  reference: string,
  storyGlosses?: readonly StoryGlossSeed[],
];

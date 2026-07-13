export type StoryGlossSeed = Readonly<{
  term: string;
  meaningZh: string;
}>;

export type WordSeed = Readonly<{
  id: string;
  word: string;
  partOfSpeech: string;
  sense: string;
  meaningZh: string;
  contextSentence: string;
  storyId: string;
  reference: string;
  storyGlosses?: readonly StoryGlossSeed[];
  sourceStableId: string;
  coverageStatus: "matched";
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

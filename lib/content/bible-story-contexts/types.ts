export type BibleStoryContextGloss = Readonly<{
  term: string;
  meaningZh: string;
}>;

/**
 * Runtime-only replacement for a full-curriculum seed's generic life context.
 *
 * The source selection remains immutable; a reviewed replacement always carries
 * the sentence, story identity, and Scripture reference together so those
 * fields cannot drift apart.
 */
export type BibleStoryContextOverride = Readonly<{
  contextSentence: string;
  storyId: string;
  reference: string;
  storyGlosses?: readonly BibleStoryContextGloss[];
}>;

export type BibleStoryContextOverrides = Readonly<
  Record<string, BibleStoryContextOverride>
>;

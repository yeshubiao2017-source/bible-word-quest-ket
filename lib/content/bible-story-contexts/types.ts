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

/**
 * A concise explanation for a story context that was manually approved outside
 * the frozen lexical A-candidate audit. It records why a B-class question is
 * safe to use as a specific story retelling without altering that old audit.
 */
export type ManualBibleStoryReviewBasis = Readonly<Record<string, string>>;

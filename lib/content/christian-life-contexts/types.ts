/**
 * A reviewed present-day Christian-life context.
 *
 * It deliberately has no Scripture reference: church, family, Bible-learning,
 * and service scenes must stay distinct from a specific Bible-story retelling.
 */
export type ChristianLifeContextOverride = Readonly<{
  contextSentence: string;
}>;

export type ChristianLifeContextOverrides = Readonly<
  Record<string, ChristianLifeContextOverride>
>;

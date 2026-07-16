export type BandDefinition = Readonly<{
  id: 1 | 2 | 3 | 4 | 5;
  title: string;
  levelIds: readonly number[];
}>;

const BAND_TITLES = ["启程", "成长", "同行", "探索", "进阶"] as const;

export const BANDS: readonly BandDefinition[] = Object.freeze(
  BAND_TITLES.map((title, index) => {
    const id = (index + 1) as BandDefinition["id"];
    const firstLevelId = index * 10 + 1;
    const lastLevelId = id === 5 ? 49 : firstLevelId + 9;
    return Object.freeze({
      id,
      title,
      levelIds: Object.freeze(
        Array.from(
          { length: lastLevelId - firstLevelId + 1 },
          (_, levelIndex) => firstLevelId + levelIndex,
        ),
      ),
    });
  }),
);

export function bandForLevel(levelId: number): BandDefinition {
  if (!Number.isSafeInteger(levelId) || levelId < 1 || levelId > 49) {
    throw new Error(`INVALID_LEVEL_ID:${levelId}`);
  }
  return BANDS[Math.min(4, Math.floor((levelId - 1) / 10))]!;
}

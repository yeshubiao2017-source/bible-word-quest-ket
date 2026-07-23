import rawSelection from "../../data/game/cambridge-a2-full-selection.json";
import { parseFullSelection } from "./selection";

export type PlacementCandidate = Readonly<{
  cardId: string;
  questionId: string;
}>;

export type LevelDefinition = Readonly<{
  id: number;
  title: string;
  wordIds: readonly string[];
  placementWordIds: readonly string[];
  placementCandidates: readonly PlacementCandidate[];
}>;
const LEGACY_TITLES = ["启程", "寻找", "同行", "日常", "回应", "选择", "品格", "旅程", "信息", "勇气"] as const;
const EXTENDED_TITLES = ["成长", "同行", "探索", "进阶"] as const;
const selection = parseFullSelection(rawSelection);

export const LEVELS: readonly LevelDefinition[] = Object.freeze(Array.from({ length: 49 }, (_, index) => {
  const levelId = index + 1;
  const rows = selection.filter((row) => row.levelId === levelId);
  return Object.freeze({
    id: levelId,
    title: LEGACY_TITLES[index] ?? `${EXTENDED_TITLES[Math.floor((levelId - 11) / 10)]} ${(levelId - 1) % 10 + 1}`,
    wordIds: Object.freeze([...new Set(rows.map((row) => row.gameCardId))]),
    placementWordIds: Object.freeze(rows.filter((row) => row.placementRepresentative).map((row) => row.gameQuestionId)),
    placementCandidates: Object.freeze(
      rows.map((row) =>
        Object.freeze({
          cardId: row.gameCardId,
          questionId: row.gameQuestionId,
        }),
      ),
    ),
  });
}));

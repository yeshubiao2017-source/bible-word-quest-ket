import rawSelection from "../../data/game/cambridge-a2-250-selection.json";
import { parseSelection } from "./selection";

export type LevelDefinition = Readonly<{ id: number; title: string; wordIds: readonly string[]; placementWordIds: readonly string[] }>;
const titles = ["启程", "寻找", "同行", "日常", "回应", "选择", "品格", "旅程", "信息", "勇气"] as const;
const selection = parseSelection(rawSelection);

export const LEVELS: readonly LevelDefinition[] = Object.freeze(titles.map((title, index) => {
  const levelId = index + 1;
  const rows = selection.filter((row) => row.levelId === levelId);
  return Object.freeze({
    id: levelId, title,
    wordIds: Object.freeze(rows.map((row) => row.gameWordId)),
    placementWordIds: Object.freeze(rows.filter((row) => row.placementRepresentative).map((row) => row.gameWordId)),
  });
}));

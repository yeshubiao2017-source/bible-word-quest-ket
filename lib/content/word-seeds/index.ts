import { LEVEL_01_SEEDS } from "./level-01";
import { LEVEL_02_SEEDS } from "./level-02";
import { LEVEL_03_SEEDS } from "./level-03";
import { LEVEL_04_SEEDS } from "./level-04";
import { LEVEL_05_SEEDS } from "./level-05";
import { LEVEL_06_SEEDS } from "./level-06";
import { LEVEL_07_SEEDS } from "./level-07";
import { LEVEL_08_SEEDS } from "./level-08";
import { LEVEL_09_SEEDS } from "./level-09";
import { LEVEL_10_SEEDS } from "./level-10";

export const WORD_SEED_LEVELS = Object.freeze([
  LEVEL_01_SEEDS, LEVEL_02_SEEDS, LEVEL_03_SEEDS, LEVEL_04_SEEDS, LEVEL_05_SEEDS,
  LEVEL_06_SEEDS, LEVEL_07_SEEDS, LEVEL_08_SEEDS, LEVEL_09_SEEDS, LEVEL_10_SEEDS,
] as const);

export const ALL_WORD_SEEDS = Object.freeze(WORD_SEED_LEVELS.flat());

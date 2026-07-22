import { ALL_WORD_SEEDS, WORD_SEED_LEVELS } from "./word-seeds";
import { BIBLE_STORY_CONTEXT_OVERRIDES } from "./bible-story-contexts";
import { CHRISTIAN_LIFE_CONTEXT_OVERRIDES } from "./christian-life-contexts";
import { buildCardIndex } from "./card-index";
import { LEVEL_11_20_CONTEXT_SENTENCES } from "./level-11-20-contexts";
import { LEVEL_21_23_CONTEXT_SENTENCES } from "./level-21-23-contexts";
import { LEVEL_24_26_CONTEXT_SENTENCES } from "./level-24-26-contexts";
import { LEVEL_27_30_CONTEXT_SENTENCES } from "./level-27-30-contexts";
import { LEVEL_31_34_CONTEXT_SENTENCES } from "./level-31-34-contexts";
import { LEVEL_35_37_CONTEXT_SENTENCES } from "./level-35-37-contexts";
import { LEVEL_38_40_CONTEXT_SENTENCES } from "./level-38-40-contexts";
import { LEVEL_41_43_CONTEXT_SENTENCES } from "./level-41-43-contexts";
import { LEVEL_44_46_CONTEXT_SENTENCES } from "./level-44-46-contexts";
import { LEVEL_47_49_CONTEXT_SENTENCES } from "./level-47-49-contexts";
import { PLACEMENT_CONTEXT_SENTENCES } from "./placement-contexts";

export type Difficulty = "a2-easy" | "a2-standard" | "b1-challenge";
export type Level = "a2" | "b1";
export type StoryGloss = Readonly<{ term: string; meaningZh: string }>;
export type PhonicsExercise = Readonly<{ pattern: string; answer: string; options: readonly string[]; soundBlocks: readonly string[] }>;

export type WordEntry = Readonly<{
  id: string; cardId: string; word: string; levelId: number; level: Level; difficulty: Difficulty;
  partOfSpeech: string; sense: string; meaningZh: string;
  choicesZh: readonly [string, string, string, string]; contextSentence: string;
  contextKind: "bible-story" | "christian-life" | "faith-life";
  storyId: string; reference: string; storyGlosses: readonly StoryGloss[];
  sourceStableId: string; coverageStatus: "matched"; acceptedSpellings: readonly string[];
  phonics: PhonicsExercise | null;
}>;

export type ListeningPassage = Readonly<{ id: string; title: string; text: string; reference: string; targetWordIds: readonly string[] }>;

const BOAT_PHONICS: PhonicsExercise = Object.freeze({ pattern: "b _ t", answer: "oa", options: Object.freeze(["oa", "oo", "ou"]), soundBlocks: Object.freeze(["b", "oa", "t"]) });
const LEGACY_PHONICS = new Set(["a2-fish", "a2-sheep", "a2-home"]);

type MeaningSeed = Readonly<{ meaningZh: string }>;

export function buildMeaningChoices(
  target: MeaningSeed,
  levelSeeds: readonly MeaningSeed[],
  catalog: readonly MeaningSeed[],
): readonly [string, string, string, string] {
  const choices = [target.meaningZh];
  const seen = new Set(choices);
  const targetIndex = levelSeeds.indexOf(target);
  const orderedLevel =
    targetIndex < 0
      ? levelSeeds
      : [
          ...levelSeeds.slice(targetIndex + 1),
          ...levelSeeds.slice(0, targetIndex),
        ];
  for (const candidate of [...orderedLevel, ...catalog]) {
    if (!seen.has(candidate.meaningZh)) {
      choices.push(candidate.meaningZh);
      seen.add(candidate.meaningZh);
    }
    if (choices.length === 4) {
      return Object.freeze(choices) as readonly [string, string, string, string];
    }
  }
  throw new Error(`INSUFFICIENT_MEANING_CHOICES:${target.meaningZh}`);
}

function toEntry(levelId: number, index: number): WordEntry {
  const seeds = WORD_SEED_LEVELS[levelId - 1]!;
  const seed = seeds[index]!;
  const choices = buildMeaningChoices(seed, seeds, ALL_WORD_SEEDS);
  const bibleStoryContext = BIBLE_STORY_CONTEXT_OVERRIDES[seed.id];
  const christianLifeContext = CHRISTIAN_LIFE_CONTEXT_OVERRIDES[seed.id];
  if (bibleStoryContext && christianLifeContext) {
    throw new Error(`CONFLICTING_CONTEXT_KINDS:${seed.id}`);
  }
  const contextSentence =
    bibleStoryContext?.contextSentence ??
    christianLifeContext?.contextSentence ??
    PLACEMENT_CONTEXT_SENTENCES[seed.id] ??
    LEVEL_11_20_CONTEXT_SENTENCES[seed.id] ??
    LEVEL_21_23_CONTEXT_SENTENCES[seed.id] ??
    LEVEL_24_26_CONTEXT_SENTENCES[seed.id] ??
    LEVEL_27_30_CONTEXT_SENTENCES[seed.id] ??
    LEVEL_31_34_CONTEXT_SENTENCES[seed.id] ??
    LEVEL_35_37_CONTEXT_SENTENCES[seed.id] ??
    LEVEL_38_40_CONTEXT_SENTENCES[seed.id] ??
    LEVEL_41_43_CONTEXT_SENTENCES[seed.id] ??
    LEVEL_44_46_CONTEXT_SENTENCES[seed.id] ??
    LEVEL_47_49_CONTEXT_SENTENCES[seed.id] ??
    seed.contextSentence;
  return Object.freeze({
    ...seed, levelId, level: "a2" as const,
    ...(bibleStoryContext
      ? {
          contextKind: "bible-story" as const,
          storyId: bibleStoryContext.storyId,
          reference: bibleStoryContext.reference,
        }
      : christianLifeContext
        ? {
            contextKind: "christian-life" as const,
            storyId: `christian-life-level-${levelId}`,
            reference: "Christian-life context · original",
          }
      : {}),
    contextSentence,
    difficulty: levelId === 1 ? "a2-easy" as const : "a2-standard" as const,
    choicesZh: choices,
    storyGlosses: Object.freeze(
      bibleStoryContext?.storyGlosses ??
      (seed.storyGlosses ? [...seed.storyGlosses] : []),
    ),
    acceptedSpellings: seed.acceptedSpellings,
    phonics: seed.id === "a2-boat" ? BOAT_PHONICS : LEGACY_PHONICS.has(seed.id)
      ? Object.freeze({ pattern: "_", answer: seed.word, options: Object.freeze([seed.word, "x"]), soundBlocks: Object.freeze([seed.word]) }) : null,
  });
}

export const WORDS: readonly WordEntry[] = Object.freeze(
  WORD_SEED_LEVELS.flatMap((seeds, levelIndex) => seeds.map((_, index) => toEntry(levelIndex + 1, index))),
);

export const WORD_CARD_INDEX = buildCardIndex(WORDS);

export const LISTENING_PASSAGE: ListeningPassage = Object.freeze({
  id: "storm-listening-1", title: "Jesus Calms the Storm",
  text: "Jesus and his disciples were in a boat on the lake. Jesus went to sleep. A strong storm came, and the disciples were afraid. Jesus spoke, and the lake became quiet.",
  reference: "Mark 4:35–41 · simplified",
  targetWordIds: Object.freeze(["a2-boat", "a2-lake", "a2-sleep", "a2-afraid", "a2-quiet"]),
});

void ALL_WORD_SEEDS;

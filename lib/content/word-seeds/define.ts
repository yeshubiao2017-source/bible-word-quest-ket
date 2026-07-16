import rawSelection from "../../../data/game/cambridge-a2-250-selection.json";
import rawFullSelection from "../../../data/game/cambridge-a2-full-selection.json";
import { parseFullSelection, parseSelection } from "../selection";
import type {
  FullWordSeedRow,
  StoryGlossSeed,
  WordSeed,
  WordSeedRow,
} from "./types";

const selection = parseSelection(rawSelection);
const selectionById = new Map(selection.map((row) => [row.gameWordId, row]));
const fullSelection = parseFullSelection(rawFullSelection);
const fullSelectionByQuestionId = new Map(
  fullSelection.map((row) => [row.gameQuestionId, row]),
);

function freezeGlosses(
  rawGlosses?: readonly StoryGlossSeed[],
): readonly StoryGlossSeed[] | undefined {
  return rawGlosses
    ? Object.freeze(
        rawGlosses.map(({ term, meaningZh }) =>
          Object.freeze({ term, meaningZh }),
        ),
      )
    : undefined;
}

function freezeSeed(input: WordSeedRow, levelId: number): WordSeed {
  const [id, partOfSpeech, sense, meaningZh, contextSentence, storyId, reference, rawGlosses] = input;
  const selectionRow = selectionById.get(id);
  const fullSelectionRow = fullSelectionByQuestionId.get(id);
  if (
    !selectionRow ||
    !fullSelectionRow ||
    selectionRow.levelId !== levelId ||
    fullSelectionRow.levelId !== levelId ||
    fullSelectionRow.sourceStableId !== selectionRow.sourceStableId
  ) {
    throw new Error(`WORD_SEED_SELECTION_MISMATCH:${id}`);
  }
  const storyGlosses = freezeGlosses(rawGlosses);
  return Object.freeze({
    id,
    cardId: fullSelectionRow.gameCardId,
    word: fullSelectionRow.spokenWord,
    partOfSpeech,
    sense,
    meaningZh,
    contextSentence,
    contextKind: "bible-story" as const,
    storyId,
    reference,
    ...(storyGlosses ? { storyGlosses } : {}),
    sourceStableId: selectionRow.sourceStableId,
    coverageStatus: "matched" as const,
    acceptedSpellings: Object.freeze([...fullSelectionRow.acceptedSpellings]),
    ...(fullSelectionRow.placementRepresentative
      ? { placementRepresentative: true as const }
      : {}),
  });
}

export function defineLevelSeeds(
  levelId: number,
  inputs: readonly WordSeedRow[],
  extraInputs: readonly FullWordSeedRow[] = [],
): readonly WordSeed[] {
  if (inputs.length !== 25) throw new Error(`WORD_SEED_COUNT:${levelId}`);
  const seeds = [
    ...inputs.map((input) => freezeSeed(input, levelId)),
    ...extraInputs.map((input) => freezeFullSeed(input, levelId)),
  ];
  const cardCount = new Set(seeds.map(({ cardId }) => cardId)).size;
  if (cardCount !== 25) {
    throw new Error(`WORD_SEED_CARD_COUNT:${levelId}:${cardCount}:25`);
  }
  return Object.freeze(seeds);
}

function freezeFullSeed(input: FullWordSeedRow, levelId: number): WordSeed {
  const [
    id,
    cardId,
    word,
    partOfSpeech,
    sense,
    meaningZh,
    contextSentence,
    contextKind,
    storyId,
    reference,
    rawGlosses,
  ] = input;
  const selectionRow = fullSelectionByQuestionId.get(id);
  if (!selectionRow || selectionRow.levelId !== levelId) {
    throw new Error(`WORD_SEED_SELECTION_MISMATCH:${id}`);
  }
  if (selectionRow.gameCardId !== cardId) {
    throw new Error(`WORD_SEED_CARD_MISMATCH:${id}`);
  }
  if (selectionRow.spokenWord !== word) {
    throw new Error(`WORD_SEED_WORD_MISMATCH:${id}`);
  }
  if (selectionRow.posRaw !== partOfSpeech) {
    throw new Error(`WORD_SEED_POS_MISMATCH:${id}`);
  }
  const storyGlosses = freezeGlosses(rawGlosses);
  return Object.freeze({
    id,
    cardId,
    word,
    partOfSpeech,
    sense,
    meaningZh,
    contextSentence,
    contextKind,
    storyId,
    reference,
    ...(storyGlosses ? { storyGlosses } : {}),
    sourceStableId: selectionRow.sourceStableId,
    coverageStatus: "matched" as const,
    acceptedSpellings: Object.freeze([...selectionRow.acceptedSpellings]),
    ...(selectionRow.placementRepresentative
      ? { placementRepresentative: true as const }
      : {}),
  });
}

export function defineFullLevelSeeds(
  levelId: number,
  expectedCardCount: number,
  inputs: readonly FullWordSeedRow[],
): readonly WordSeed[] {
  const seeds = inputs.map((input) => freezeFullSeed(input, levelId));
  const questionIds = new Set(seeds.map(({ id }) => id));
  if (questionIds.size !== seeds.length) {
    throw new Error(`WORD_SEED_DUPLICATE_QUESTION:${levelId}`);
  }
  const actualCardCount = new Set(seeds.map(({ cardId }) => cardId)).size;
  if (actualCardCount !== expectedCardCount) {
    throw new Error(
      `WORD_SEED_CARD_COUNT:${levelId}:${actualCardCount}:${expectedCardCount}`,
    );
  }
  return Object.freeze(seeds);
}

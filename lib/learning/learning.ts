import type { Difficulty, WordEntry } from "../content/words";
import type { SupportLevel, Track } from "./progress";

export const DIAGNOSTIC_IDS = Object.freeze({
  meaning: Object.freeze([
    "a2-boat",
    "a2-bread",
    "a2-sheep",
    "a2-afraid",
    "a2-share",
    "a2-find",
  ] as const),
  phonics: Object.freeze([
    "a2-boat",
    "a2-fish",
    "a2-sheep",
    "a2-home",
  ] as const),
});

export type DiagnosticTrack = keyof typeof DIAGNOSTIC_IDS;

export type PhonicsMode = "scaffold" | "ordering";

export type MeaningQuestion = Readonly<{
  type: "meaning";
  wordId: string;
  targetWord: string;
  difficulty: Difficulty;
  sentence: string;
  reference: string;
  glosses: WordEntry["storyGlosses"];
  choices: readonly string[];
  correctAnswer: string;
}>;

export type PhonicsScaffoldQuestion = Readonly<{
  type: "phonics-scaffold";
  wordId: string;
  targetWord: string;
  difficulty: Difficulty;
  sentence: string;
  reference: string;
  prompt: string;
  choices: readonly string[];
  correctAnswer: string;
}>;

export type PhonicsOrderingQuestion = Readonly<{
  type: "phonics-ordering";
  wordId: string;
  targetWord: string;
  difficulty: Difficulty;
  sentence: string;
  reference: string;
  tiles: readonly string[];
  correctAnswer: string;
  acceptedAnswers: readonly string[];
}>;

export type PhonicsQuestion =
  | PhonicsScaffoldQuestion
  | PhonicsOrderingQuestion;

export type Question = MeaningQuestion | PhonicsQuestion;

type AnswerableQuestion = Readonly<{
  correctAnswer: string;
  acceptedAnswers?: readonly string[];
}>;

type SelectionTrackProgress = Readonly<{
  mastery?: number;
  nextReviewAt?: string | null;
}>;

type SelectionProfile = Readonly<{
  diagnostics?: Readonly<
    Partial<
      Record<
        DiagnosticTrack,
        Readonly<{ supportLevel?: unknown }> | null
      >
    >
  >;
  progress?: Readonly<
    Record<
      string,
      Readonly<Partial<Record<Track, SelectionTrackProgress>>> | null
    >
  >;
}>;

export function classifyDiagnostic(
  track: DiagnosticTrack,
  score: number,
): SupportLevel {
  if (track !== "meaning" && track !== "phonics") {
    throw new Error(`INVALID_DIAGNOSTIC:${track}`);
  }
  if (
    !Number.isInteger(score) ||
    score < 0 ||
    score > DIAGNOSTIC_IDS[track].length
  ) {
    throw new Error(`INVALID_DIAGNOSTIC_SCORE:${track}:${score}`);
  }

  if (track === "meaning") {
    if (score <= 2) return "support";
    if (score <= 4) return "standard";
    return "challenge";
  }

  if (score <= 1) return "support";
  if (score <= 3) return "standard";
  return "challenge";
}

export function shuffle<T>(
  items: readonly T[],
  rng: () => number = Math.random,
): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const rngValue = rng();
    if (!Number.isFinite(rngValue) || rngValue < 0 || rngValue >= 1) {
      throw new Error(`INVALID_RNG:${rngValue}`);
    }
    const swapIndex = Math.floor(rngValue * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}

export function makeMeaningQuestion(
  word: WordEntry,
  rng: () => number = Math.random,
): MeaningQuestion {
  return {
    type: "meaning",
    wordId: word.id,
    targetWord: word.word,
    difficulty: word.difficulty,
    sentence: word.contextSentence,
    reference: word.reference,
    glosses: word.storyGlosses,
    choices: shuffle(word.choicesZh, rng),
    correctAnswer: word.meaningZh,
  };
}

export function makePhonicsQuestion(
  word: WordEntry,
  mode?: "scaffold",
  rng?: () => number,
): PhonicsScaffoldQuestion;
export function makePhonicsQuestion(
  word: WordEntry,
  mode: "ordering",
  rng?: () => number,
): PhonicsOrderingQuestion;
export function makePhonicsQuestion(
  word: WordEntry,
  mode: PhonicsMode,
  rng?: () => number,
): PhonicsQuestion;
export function makePhonicsQuestion(
  word: WordEntry,
  mode: PhonicsMode = "scaffold",
  rng: () => number = Math.random,
): PhonicsQuestion {
  const phonics = word.phonics;
  if (phonics === null) {
    throw new Error(`PHONICS_NOT_AVAILABLE:${word.id}`);
  }
  const questionMetadata = {
    wordId: word.id,
    targetWord: word.word,
    difficulty: word.difficulty,
    sentence: word.contextSentence,
    reference: word.reference,
  };

  if (mode === "scaffold") {
    return {
      type: "phonics-scaffold",
      ...questionMetadata,
      prompt: phonics.pattern,
      choices: shuffle(phonics.options, rng),
      correctAnswer: phonics.answer,
    };
  }

  if (mode === "ordering") {
    const distractor = phonics.options.find(
      (option) => option !== phonics.answer,
    );
    if (distractor === undefined) {
      throw new Error(`PHONICS_DISTRACTOR_REQUIRED:${word.id}`);
    }
    return {
      type: "phonics-ordering",
      ...questionMetadata,
      tiles: shuffle([...phonics.soundBlocks, distractor], rng),
      correctAnswer: word.word,
      acceptedAnswers: word.acceptedSpellings,
    };
  }

  throw new Error(`INVALID_PHONICS_MODE:${mode}`);
}

export function isQuestionCorrect(
  question: AnswerableQuestion,
  answer: string,
): boolean {
  if (question.acceptedAnswers) {
    return question.acceptedAnswers.includes(answer);
  }
  return question.correctAnswer === answer;
}

function diagnosticSupportLevel(
  profile: SelectionProfile,
  track: DiagnosticTrack,
): unknown {
  const diagnostics = profile.diagnostics;
  if (!diagnostics || !Object.hasOwn(diagnostics, track)) return undefined;
  const result = diagnostics[track];
  if (!result || !Object.hasOwn(result, "supportLevel")) return undefined;
  return result.supportLevel;
}

function trackProgress(
  profile: SelectionProfile,
  wordId: string,
  track: Track,
): SelectionTrackProgress | undefined {
  const progress = profile.progress;
  if (!progress || !Object.hasOwn(progress, wordId)) return undefined;
  const wordProgress = progress[wordId];
  if (!wordProgress || !Object.hasOwn(wordProgress, track)) return undefined;
  return wordProgress[track];
}

export function selectNextWord(
  words: readonly WordEntry[],
  profile: SelectionProfile,
  track: Track,
  today: string,
): WordEntry {
  const diagnosticTrack: DiagnosticTrack =
    track === "meaning" || track === "listening" ? "meaning" : "phonics";
  const supportLevel = diagnosticSupportLevel(profile, diagnosticTrack);
  let allowedDifficulties: readonly Difficulty[];
  switch (supportLevel) {
    case "standard":
      allowedDifficulties = ["a2-easy", "a2-standard"];
      break;
    case "challenge":
      allowedDifficulties = [
        "a2-easy",
        "a2-standard",
        "b1-challenge",
      ];
      break;
    default:
      allowedDifficulties = ["a2-easy"];
  }

  const candidates = words.filter((word) =>
    allowedDifficulties.includes(word.difficulty),
  );
  if (candidates.length === 0) {
    throw new Error(`NO_WORD_AVAILABLE:${track}`);
  }

  const dueWord = candidates.find((word) => {
    const nextReviewAt = trackProgress(
      profile,
      word.id,
      track,
    )?.nextReviewAt;
    return Boolean(nextReviewAt && nextReviewAt <= today);
  });
  if (dueWord) return dueWord;

  const unmasteredWord = candidates.find(
    (word) =>
      (trackProgress(profile, word.id, track)?.mastery ?? 0) < 3,
  );
  return unmasteredWord ?? candidates[0];
}

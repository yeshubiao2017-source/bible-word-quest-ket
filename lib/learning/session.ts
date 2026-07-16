import type { WordEntry } from "../content/words";
import {
  DIAGNOSTIC_IDS,
  classifyDiagnostic,
  makeMeaningQuestion,
  makePhonicsQuestion,
  type DiagnosticTrack,
  type Question,
} from "./learning";
import type {
  ChildProfile,
  DiagnosticResult,
  Track,
} from "./progress";

export type ProfileStep =
  | "meaning-diagnostic"
  | "phonics-diagnostic"
  | "home";

export type PracticeMode =
  | "meaning"
  | "listening"
  | "phonics"
  | "spelling";

export type DiagnosticSession = Readonly<{
  track: DiagnosticTrack;
  index: number;
  score: number;
}>;

type SessionCandidate = Readonly<{
  track?: unknown;
  index?: unknown;
  score?: unknown;
}>;

function createDiagnosticSession(
  track: DiagnosticTrack,
  index: number,
  score: number,
): DiagnosticSession {
  return Object.freeze({ track, index, score });
}

function validateDiagnosticSession(
  session: unknown,
): DiagnosticSession {
  if (typeof session !== "object" || session === null) {
    throw new Error("INVALID_DIAGNOSTIC_SESSION");
  }

  let track: unknown;
  let index: unknown;
  let score: unknown;
  try {
    const candidate = session as SessionCandidate;
    track = candidate.track;
    index = candidate.index;
    score = candidate.score;
  } catch {
    throw new Error("INVALID_DIAGNOSTIC_SESSION");
  }

  if (track !== "meaning" && track !== "phonics") {
    throw new Error("INVALID_DIAGNOSTIC_TRACK");
  }
  if (
    !Number.isSafeInteger(index) ||
    (index as number) < 0 ||
    (index as number) >= DIAGNOSTIC_IDS[track].length
  ) {
    throw new Error("INVALID_DIAGNOSTIC_INDEX");
  }
  if (
    !Number.isSafeInteger(score) ||
    (score as number) < 0 ||
    (score as number) > (index as number)
  ) {
    throw new Error("INVALID_DIAGNOSTIC_SCORE");
  }

  return {
    track,
    index: index as number,
    score: score as number,
  };
}

export function nextProfileStep(profile: ChildProfile): ProfileStep {
  if (profile.diagnostics.meaning === null) {
    return "meaning-diagnostic";
  }
  if (profile.diagnostics.phonics === null) {
    return "phonics-diagnostic";
  }
  return "home";
}

export function startDiagnostic(
  profile: ChildProfile,
): DiagnosticSession | null {
  const step = nextProfileStep(profile);
  if (step === "meaning-diagnostic") {
    return createDiagnosticSession("meaning", 0, 0);
  }
  if (step === "phonics-diagnostic") {
    return createDiagnosticSession("phonics", 0, 0);
  }
  return null;
}

export function makeDiagnosticQuestion(
  session: DiagnosticSession,
  words: readonly WordEntry[],
  rng?: () => number,
): Question {
  const validated = validateDiagnosticSession(session);
  const wordId = DIAGNOSTIC_IDS[validated.track][validated.index];
  const word = words.find((candidate) => candidate.id === wordId);
  if (!word) {
    throw new Error(`DIAGNOSTIC_WORD_NOT_FOUND:${wordId}`);
  }

  if (validated.track === "meaning") {
    return makeMeaningQuestion(word, rng);
  }
  return makePhonicsQuestion(word, "scaffold", rng);
}

export function advanceDiagnostic(
  session: DiagnosticSession,
  correct: boolean,
):
  | Readonly<{ done: false; session: DiagnosticSession }>
  | Readonly<{
      done: true;
      track: DiagnosticTrack;
      result: DiagnosticResult;
    }> {
  const validated = validateDiagnosticSession(session);
  if (typeof correct !== "boolean") {
    throw new Error("INVALID_DIAGNOSTIC_CORRECT");
  }

  const score = validated.score + (correct ? 1 : 0);
  const questionCount = DIAGNOSTIC_IDS[validated.track].length;
  if (validated.index + 1 < questionCount) {
    return Object.freeze({
      done: false as const,
      session: createDiagnosticSession(
        validated.track,
        validated.index + 1,
        score,
      ),
    });
  }

  const result: DiagnosticResult = Object.freeze({
    score,
    supportLevel: classifyDiagnostic(validated.track, score),
  });
  return Object.freeze({
    done: true as const,
    track: validated.track,
    result,
  });
}

export function trackForPractice(mode: PracticeMode): Track {
  switch (mode) {
    case "meaning":
      return "meaning";
    case "listening":
      return "listening";
    case "phonics":
      return "phonics";
    case "spelling":
      return "spelling";
    default:
      throw new Error("INVALID_PRACTICE_MODE");
  }
}

export function makePracticeQuestion(
  mode: PracticeMode,
  word: WordEntry,
  rng?: () => number,
): Question {
  switch (mode) {
    case "meaning":
    case "listening":
      return makeMeaningQuestion(word, rng);
    case "phonics":
      return makePhonicsQuestion(word, "scaffold", rng);
    case "spelling":
      return makePhonicsQuestion(word, "ordering", rng);
    default:
      throw new Error("INVALID_PRACTICE_MODE");
  }
}

export function maskTargetWord(
  sentence: string,
  targetWord: string,
): string {
  if (typeof sentence !== "string") {
    throw new Error("INVALID_MASK_SENTENCE");
  }
  if (typeof targetWord !== "string" || !/^[A-Za-z]+$/.test(targetWord)) {
    throw new Error("INVALID_MASK_TARGET");
  }

  const wholeWord = new RegExp(
    `(^|[^A-Za-z])${targetWord}(?=$|[^A-Za-z])`,
    "gi",
  );
  return sentence.replace(wholeWord, (_match, prefix: string) =>
    `${prefix}____`);
}

export type WordRound = Readonly<{
  levelId: number;
  wordIds: readonly string[];
  index: number;
  score: number;
  challenge: boolean;
}>;

function validateWordRound(round: unknown): WordRound {
  if (typeof round !== "object" || round === null) {
    throw new Error("INVALID_WORD_ROUND");
  }
  const candidate = round as Partial<WordRound>;
  if (
    !Number.isSafeInteger(candidate.levelId) ||
    (candidate.levelId as number) < 1 ||
    (candidate.levelId as number) > 49 ||
    !Array.isArray(candidate.wordIds) ||
    candidate.wordIds.length < 1 ||
    candidate.wordIds.some(
      (wordId) =>
        typeof wordId !== "string" ||
        wordId.length === 0 ||
        wordId !== wordId.trim(),
    ) ||
    new Set(candidate.wordIds).size !== candidate.wordIds.length ||
    !Number.isSafeInteger(candidate.index) ||
    (candidate.index as number) < 0 ||
    (candidate.index as number) >= candidate.wordIds.length ||
    !Number.isSafeInteger(candidate.score) ||
    (candidate.score as number) < 0 ||
    (candidate.score as number) > (candidate.index as number) ||
    typeof candidate.challenge !== "boolean"
  ) {
    throw new Error("INVALID_WORD_ROUND");
  }
  return candidate as WordRound;
}

function freezeWordRound(
  levelId: number,
  wordIds: readonly string[],
  index: number,
  score: number,
  challenge: boolean,
): WordRound {
  return Object.freeze({
    levelId,
    wordIds: Object.freeze([...wordIds]),
    index,
    score,
    challenge,
  });
}

export function startWordRound(
  levelId: number,
  wordIds: readonly string[],
  challenge: boolean,
): WordRound {
  return validateWordRound(
    freezeWordRound(levelId, wordIds, 0, 0, challenge),
  );
}

export function currentRoundWordId(round: WordRound): string {
  const validated = validateWordRound(round);
  return validated.wordIds[validated.index]!;
}

export function advanceWordRound(
  round: WordRound,
  correct: boolean,
):
  | Readonly<{ done: false; round: WordRound }>
  | Readonly<{
      done: true;
      levelId: number;
      score: number;
      total: number;
      challenge: boolean;
    }> {
  const validated = validateWordRound(round);
  if (typeof correct !== "boolean") {
    throw new Error("INVALID_WORD_ROUND_ANSWER");
  }
  const score = validated.score + (correct ? 1 : 0);
  if (validated.index === validated.wordIds.length - 1) {
    return Object.freeze({
      done: true as const,
      levelId: validated.levelId,
      score,
      total: validated.wordIds.length,
      challenge: validated.challenge,
    });
  }
  return Object.freeze({
    done: false as const,
    round: freezeWordRound(
      validated.levelId,
      validated.wordIds,
      validated.index + 1,
      score,
      validated.challenge,
    ),
  });
}

import { classifyDiagnostic } from "./learning";
import type {
  LegacyPlacementSummary,
  PlacementSession,
  PlacementSummary,
  PreviousPlacementSummary,
} from "./placement";
import {
  PLACEMENT_BAND_QUESTION_COUNTS,
  recommendPlacement,
} from "./placement";

export const TRACKS = Object.freeze([
  "meaning",
  "listening",
  "phonics",
  "spelling",
] as const);

export type Track = (typeof TRACKS)[number];

export type Mastery = 0 | 1 | 2 | 3;

export type TrackProgress = Readonly<{
  mastery: Mastery;
  nextReviewAt: string | null;
  attempts: number;
}>;

export type WordProgress = Readonly<Record<Track, TrackProgress>>;

export type SupportLevel = "support" | "standard" | "challenge";

export type DiagnosticResult = Readonly<{
  score: number;
  supportLevel: SupportLevel;
}>;

export type Diagnostics = Readonly<{
  meaning: DiagnosticResult | null;
  phonics: DiagnosticResult | null;
}>;

export type ChildProfile = Readonly<{
  id: string;
  name: string;
  avatar: string;
  createdAt: string;
  diagnostics: Diagnostics;
  placement: PlacementSummary | PreviousPlacementSummary | null;
  priorPlacement: PreviousPlacementSummary | null;
  legacyPlacement: LegacyPlacementSummary | null;
  placementSession: PlacementSession | null;
  unlockedThrough: number;
  crowns: readonly number[];
  progress: Readonly<Record<string, WordProgress>>;
}>;

export type LearningState = Readonly<{
  version: 4;
  activeProfileId: string | null;
  profiles: Readonly<Record<string, ChildProfile>>;
}>;

export type ProfileInput = Readonly<{
  id: string;
  name: string;
  avatar: string;
}>;

export type AnswerInput = Readonly<{
  profileId: string;
  wordId: string;
  track: Track;
  correct: boolean;
  answeredAt: string;
}>;

const REVIEW_DAYS = Object.freeze([1, 3, 7] as const);

export function createInitialState(): LearningState {
  return { version: 4, activeProfileId: null, profiles: {} };
}

function blankTrack(): TrackProgress {
  return { mastery: 0, nextReviewAt: null, attempts: 0 };
}

function blankWordProgress(): WordProgress {
  return {
    meaning: blankTrack(),
    listening: blankTrack(),
    phonics: blankTrack(),
    spelling: blankTrack(),
  };
}

function requireProfile(
  state: LearningState,
  profileId: string,
): ChildProfile {
  if (!Object.hasOwn(state.profiles, profileId)) {
    throw new Error(`PROFILE_NOT_FOUND:${profileId}`);
  }
  const profile = state.profiles[profileId];
  if (!profile) throw new Error(`PROFILE_NOT_FOUND:${profileId}`);
  return profile;
}

export function addProfile(
  state: LearningState,
  { id, name, avatar }: ProfileInput,
  now: string,
): LearningState {
  const normalizedId = typeof id === "string" ? id.trim() : "";
  const normalizedName = typeof name === "string" ? name.trim() : "";
  const normalizedAvatar = typeof avatar === "string" ? avatar.trim() : "";
  if (!normalizedId || !normalizedName || !normalizedAvatar) {
    throw new Error("INVALID_PROFILE");
  }
  if (!isStrictIsoTimestamp(now)) {
    throw new Error("INVALID_CREATED_AT");
  }
  if (Object.hasOwn(state.profiles, normalizedId)) {
    throw new Error(`DUPLICATE_PROFILE:${normalizedId}`);
  }
  if (Object.keys(state.profiles).length >= 3) {
    throw new Error("MAX_PROFILES");
  }

  const profile: ChildProfile = {
    id: normalizedId,
    name: normalizedName,
    avatar: normalizedAvatar,
    createdAt: now,
    diagnostics: { meaning: null, phonics: null },
    placement: null,
    priorPlacement: null,
    legacyPlacement: null,
    placementSession: null,
    unlockedThrough: 1,
    crowns: [],
    progress: {},
  };

  return {
    ...state,
    activeProfileId: normalizedId,
    profiles: { ...state.profiles, [normalizedId]: profile },
  };
}

export function selectProfile(
  state: LearningState,
  profileId: string,
): LearningState {
  requireProfile(state, profileId);
  return { ...state, activeProfileId: profileId };
}

export function removeProfile(
  state: LearningState,
  profileId: string,
): LearningState {
  requireProfile(state, profileId);
  const profiles = Object.fromEntries(
    Object.entries(state.profiles).filter(([id]) => id !== profileId),
  ) as Readonly<Record<string, ChildProfile>>;
  return {
    ...state,
    activeProfileId:
      state.activeProfileId === profileId
        ? (Object.keys(profiles)[0] ?? null)
        : state.activeProfileId,
    profiles,
  };
}

/** Restores a profile returned by the protected cloud backup endpoint. */
export function restoreCloudProfile(
  state: LearningState,
  profile: ChildProfile,
): LearningState {
  const candidate = profile as Partial<ChildProfile>;
  const profileId = typeof candidate.id === "string" ? candidate.id.trim() : "";
  const name = typeof candidate.name === "string" ? candidate.name.trim() : "";
  const avatar = typeof candidate.avatar === "string" ? candidate.avatar.trim() : "";
  if (
    !profileId ||
    !name ||
    !avatar ||
    !isStrictIsoTimestamp(candidate.createdAt) ||
    typeof candidate.progress !== "object" ||
    candidate.progress === null ||
    Array.isArray(candidate.progress)
  ) {
    throw new Error("INVALID_CLOUD_PROFILE");
  }
  if (!Object.hasOwn(state.profiles, profileId) && Object.keys(state.profiles).length >= 3) {
    throw new Error("MAX_PROFILES");
  }
  const restored = structuredClone(profile) as ChildProfile;
  return {
    ...state,
    activeProfileId: profileId,
    profiles: {
      ...state.profiles,
      [profileId]: {
        ...restored,
        id: profileId,
        name,
        avatar,
        priorPlacement: candidate.priorPlacement ?? null,
      },
    },
  };
}

export function setDiagnosticResult(
  state: LearningState,
  profileId: string,
  track: "meaning" | "phonics",
  result: DiagnosticResult,
): LearningState {
  if (track !== "meaning" && track !== "phonics") {
    throw new Error(`INVALID_DIAGNOSTIC:${track}`);
  }

  if (typeof result !== "object" || result === null) {
    throw new Error(`INVALID_DIAGNOSTIC_RESULT:${track}`);
  }
  const candidate = result as Readonly<{
    score?: unknown;
    supportLevel?: unknown;
  }>;
  const expectedSupportLevel = classifyDiagnostic(
    track,
    candidate.score as number,
  );
  if (
    candidate.supportLevel !== "support" &&
    candidate.supportLevel !== "standard" &&
    candidate.supportLevel !== "challenge"
  ) {
    throw new Error(`INVALID_DIAGNOSTIC_RESULT:${track}`);
  }
  if (candidate.supportLevel !== expectedSupportLevel) {
    throw new Error(`INVALID_DIAGNOSTIC_RESULT:${track}`);
  }
  const validatedResult: DiagnosticResult = {
    score: candidate.score as number,
    supportLevel: candidate.supportLevel,
  };

  const profile = requireProfile(state, profileId);
  return {
    ...state,
    profiles: {
      ...state.profiles,
      [profileId]: {
        ...profile,
        diagnostics: {
          ...profile.diagnostics,
          [track]: validatedResult,
        },
      },
    },
  };
}

const ISO_TIMESTAMP = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-](\d{2}):(\d{2}))$/;

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leapYear =
      year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    return leapYear ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function isStrictIsoTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = ISO_TIMESTAMP.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const offsetHour = match[8] === undefined ? 0 : Number(match[8]);
  const offsetMinute = match[9] === undefined ? 0 : Number(match[9]);
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month) ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    offsetHour > 23 ||
    offsetMinute > 59
  ) {
    return false;
  }

  return Number.isFinite(Date.parse(value));
}

function parseAnsweredAt(answeredAt: unknown): Date {
  if (!isStrictIsoTimestamp(answeredAt)) {
    throw new Error("INVALID_ANSWERED_AT");
  }
  return new Date(Date.parse(answeredAt));
}

function dateAfter(answeredAt: Date, days: number): string {
  const date = new Date(answeredAt.getTime());
  date.setUTCDate(date.getUTCDate() + days);
  const reviewYear = date.getUTCFullYear();
  if (reviewYear < 0 || reviewYear > 9999) {
    throw new Error("REVIEW_DATE_OUT_OF_RANGE");
  }
  return date.toISOString().slice(0, 10);
}

export function recordAnswer(
  state: LearningState,
  { profileId, wordId, track, correct, answeredAt }: AnswerInput,
): LearningState {
  const answerDate = parseAnsweredAt(answeredAt);
  if (!TRACKS.includes(track)) throw new Error(`INVALID_TRACK:${track}`);
  const normalizedWordId = typeof wordId === "string" ? wordId.trim() : "";
  if (!normalizedWordId) throw new Error("INVALID_WORD_ID");

  const profile = requireProfile(state, profileId);
  const wordProgress = Object.hasOwn(profile.progress, normalizedWordId)
    ? profile.progress[normalizedWordId]
    : blankWordProgress();
  const previousTrack = wordProgress[track];
  if (
    !Number.isSafeInteger(previousTrack.attempts) ||
    previousTrack.attempts < 0 ||
    previousTrack.attempts >= Number.MAX_SAFE_INTEGER
  ) {
    throw new Error(`ATTEMPTS_OVERFLOW:${normalizedWordId}:${track}`);
  }
  const mastery = (correct
    ? Math.min(3, previousTrack.mastery + 1)
    : Math.max(0, previousTrack.mastery - 1)) as Mastery;
  const nextReviewAt = correct
    ? dateAfter(answerDate, REVIEW_DAYS[mastery - 1])
    : dateAfter(answerDate, 0);

  return {
    ...state,
    profiles: {
      ...state.profiles,
      [profileId]: {
        ...profile,
        progress: {
          ...profile.progress,
          [normalizedWordId]: {
            ...wordProgress,
            [track]: {
              mastery,
              nextReviewAt,
              attempts: previousTrack.attempts + 1,
            },
          },
        },
      },
    },
  };
}

function copyPlacementSummary(summary: PlacementSummary): PlacementSummary {
  const bandScores = summary?.bandScores;
  const blockScores = summary?.blockScores;
  if (
    typeof summary !== "object" ||
    summary === null ||
    summary.version !== 5 ||
    !Array.isArray(bandScores) ||
    bandScores.length !== 5 ||
    !bandScores.every(
      (score, bandIndex) =>
        Number.isSafeInteger(score) &&
        score >= 0 &&
        score <= PLACEMENT_BAND_QUESTION_COUNTS[bandIndex]!,
    ) ||
    !Array.isArray(blockScores) ||
    blockScores.length !== 4 ||
    !blockScores.every(
      (score) => Number.isSafeInteger(score) && score >= 0 && score <= 20,
    ) ||
    !Number.isSafeInteger(summary.totalScore) ||
    summary.totalScore !== bandScores.reduce((sum, score) => sum + score, 0) ||
    summary.totalScore !== blockScores.reduce((sum, score) => sum + score, 0) ||
    !Number.isSafeInteger(summary.recommendedBandId) ||
    summary.recommendedBandId < 1 ||
    summary.recommendedBandId > 5 ||
    !Number.isSafeInteger(summary.recommendedLevelId) ||
    summary.recommendedLevelId < 1 ||
    summary.recommendedLevelId > 49 ||
    !isStrictIsoTimestamp(summary.completedAt)
  ) {
    throw new Error("INVALID_PLACEMENT_SUMMARY");
  }
  const recommendation = recommendPlacement(bandScores);
  if (
    recommendation.recommendedBandId !== summary.recommendedBandId ||
    recommendation.recommendedLevelId !== summary.recommendedLevelId
  ) {
    throw new Error("INVALID_PLACEMENT_SUMMARY");
  }
  return {
    version: 5,
    totalScore: summary.totalScore,
    bandScores: [...bandScores] as [number, number, number, number, number],
    blockScores: [...blockScores] as [number, number, number, number],
    recommendedBandId: summary.recommendedBandId,
    recommendedLevelId: summary.recommendedLevelId,
    completedAt: summary.completedAt,
  };
}

function copyPlacementSession(session: PlacementSession): PlacementSession {
  return Object.freeze({
    version: 5 as const,
    wordIds: Object.freeze([...session.wordIds]),
    index: session.index,
    bandScores: Object.freeze([...session.bandScores]) as PlacementSession["bandScores"],
    blockScores: Object.freeze([...session.blockScores]) as PlacementSession["blockScores"],
  });
}

export function setPlacementSession(
  state: LearningState,
  profileId: string,
  session: PlacementSession | null,
): LearningState {
  const profile = requireProfile(state, profileId);
  const copied = session === null ? null : copyPlacementSession(session);
  return {
    ...state,
    profiles: {
      ...state.profiles,
      [profileId]: {
        ...profile,
        placementSession: copied,
      },
    },
  };
}

export function setPlacementSummary(
  state: LearningState,
  profileId: string,
  summary: PlacementSummary,
): LearningState {
  const profile = requireProfile(state, profileId);
  const copied = copyPlacementSummary(summary);
  return {
    ...state,
    profiles: {
      ...state.profiles,
      [profileId]: {
        ...profile,
        placement: copied,
        priorPlacement:
          profile.placement?.version === 3
            ? structuredClone(profile.placement)
            : profile.priorPlacement,
        placementSession: null,
        unlockedThrough: Math.max(
          profile.unlockedThrough,
          copied.recommendedLevelId,
        ),
      },
    },
  };
}

export function awardCrown(
  state: LearningState,
  profileId: string,
  levelId: number,
): LearningState {
  if (!Number.isSafeInteger(levelId) || levelId < 1 || levelId > 49) {
    throw new Error(`INVALID_LEVEL_ID:${levelId}`);
  }
  const profile = requireProfile(state, profileId);
  const crowns = profile.crowns.includes(levelId)
    ? [...profile.crowns]
    : [...profile.crowns, levelId].sort((left, right) => left - right);
  return {
    ...state,
    profiles: {
      ...state.profiles,
      [profileId]: {
        ...profile,
        crowns,
        unlockedThrough: Math.max(
          profile.unlockedThrough,
          Math.min(49, levelId + 1),
        ),
      },
    },
  };
}

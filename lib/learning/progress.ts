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
  progress: Readonly<Record<string, WordProgress>>;
}>;

export type LearningState = Readonly<{
  version: 1;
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
  return { version: 1, activeProfileId: null, profiles: {} };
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
  if (!normalizedId || !normalizedName) {
    throw new Error("INVALID_PROFILE");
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
    avatar,
    createdAt: now,
    diagnostics: { meaning: null, phonics: null },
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

export function setDiagnosticResult(
  state: LearningState,
  profileId: string,
  track: "meaning" | "phonics",
  result: DiagnosticResult,
): LearningState {
  if (track !== "meaning" && track !== "phonics") {
    throw new Error(`INVALID_DIAGNOSTIC:${track}`);
  }

  const profile = requireProfile(state, profileId);
  return {
    ...state,
    profiles: {
      ...state.profiles,
      [profileId]: {
        ...profile,
        diagnostics: {
          ...profile.diagnostics,
          [track]: { ...result },
        },
      },
    },
  };
}

function dateAfter(answeredAt: string, days: number): string {
  const date = new Date(answeredAt);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function recordAnswer(
  state: LearningState,
  { profileId, wordId, track, correct, answeredAt }: AnswerInput,
): LearningState {
  if (!TRACKS.includes(track)) throw new Error(`INVALID_TRACK:${track}`);
  const normalizedWordId = typeof wordId === "string" ? wordId.trim() : "";
  if (!normalizedWordId) throw new Error("INVALID_WORD_ID");

  const profile = requireProfile(state, profileId);
  const wordProgress = Object.hasOwn(profile.progress, normalizedWordId)
    ? profile.progress[normalizedWordId]
    : blankWordProgress();
  const previousTrack = wordProgress[track];
  const mastery = (correct
    ? Math.min(3, previousTrack.mastery + 1)
    : Math.max(0, previousTrack.mastery - 1)) as Mastery;
  const nextReviewAt = correct
    ? dateAfter(answeredAt, REVIEW_DAYS[mastery - 1])
    : dateAfter(answeredAt, 0);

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

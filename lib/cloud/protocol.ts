import type { Track } from "../learning/progress";

export const CLOUD_CACHE_KEY = "bible-vocabulary-cloud-cache-v1";
export const CLOUD_CACHE_VERSION = 1 as const;
export const MAX_PENDING_EVENTS = 500;
export const MAX_EVENTS_PER_SYNC = 100;
export const CLOUD_PROFILE_SYNCED_EVENT = "bible-word-quest:cloud-profile-synced";

export type LearningEventMode = "placement" | "practice" | "challenge";

export type AnswerEvent = Readonly<{
  id: string;
  profileId: string;
  cardId: string;
  questionId: string;
  targetWord: string;
  track: Track;
  mode: LearningEventMode;
  correct: boolean;
  answeredAt: string;
}>;

export type CloudProfileCache = Readonly<{
  recoveryCode: string;
  pendingEvents: readonly AnswerEvent[];
}>;

export type CloudCache = Readonly<{
  version: typeof CLOUD_CACHE_VERSION;
  profiles: Readonly<Record<string, CloudProfileCache>>;
}>;

export function createInitialCloudCache(): CloudCache {
  return { version: CLOUD_CACHE_VERSION, profiles: {} };
}

export function isCanonicalString(value: unknown, maximum = 256): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maximum &&
    value === value.trim()
  );
}

export function isRecoveryCode(value: unknown): value is string {
  return (
    isCanonicalString(value, 128) &&
    /^BWQ1-[A-Za-z0-9_-]{32,120}$/.test(value)
  );
}

export function isLearningEventMode(value: unknown): value is LearningEventMode {
  return value === "placement" || value === "practice" || value === "challenge";
}

export function isAnswerEvent(value: unknown): value is AnswerEvent {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Partial<AnswerEvent>;
  return (
    isCanonicalString(candidate.id, 160) &&
    isCanonicalString(candidate.profileId, 160) &&
    isCanonicalString(candidate.cardId, 160) &&
    isCanonicalString(candidate.questionId, 160) &&
    isCanonicalString(candidate.targetWord, 160) &&
    (candidate.track === "meaning" ||
      candidate.track === "listening" ||
      candidate.track === "phonics" ||
      candidate.track === "spelling") &&
    isLearningEventMode(candidate.mode) &&
    typeof candidate.correct === "boolean" &&
    typeof candidate.answeredAt === "string" &&
    Number.isFinite(Date.parse(candidate.answeredAt))
  );
}

export function createAnswerEvent(event: AnswerEvent): AnswerEvent {
  if (!isAnswerEvent(event)) throw new Error("INVALID_ANSWER_EVENT");
  return { ...event };
}

export function appendPendingEvent(
  cache: CloudCache,
  event: AnswerEvent,
): CloudCache {
  const valid = createAnswerEvent(event);
  const profile = cache.profiles[valid.profileId];
  if (!profile) throw new Error("CLOUD_PROFILE_NOT_FOUND");
  if (profile.pendingEvents.some((candidate) => candidate.id === valid.id)) {
    return cache;
  }
  const pendingEvents = [...profile.pendingEvents, valid].slice(-MAX_PENDING_EVENTS);
  return {
    ...cache,
    profiles: {
      ...cache.profiles,
      [valid.profileId]: { ...profile, pendingEvents },
    },
  };
}

export function withCloudProfile(
  cache: CloudCache,
  profileId: string,
  recoveryCode: string,
): CloudCache {
  if (!isCanonicalString(profileId, 160) || !isRecoveryCode(recoveryCode)) {
    throw new Error("INVALID_CLOUD_PROFILE");
  }
  const previous = cache.profiles[profileId];
  if (previous?.recoveryCode === recoveryCode) return cache;
  return {
    ...cache,
    profiles: {
      ...cache.profiles,
      [profileId]: {
        recoveryCode,
        pendingEvents: previous?.pendingEvents ?? [],
      },
    },
  };
}

export function confirmPendingEvents(
  cache: CloudCache,
  profileId: string,
  eventIds: readonly string[],
): CloudCache {
  const profile = cache.profiles[profileId];
  if (!profile) return cache;
  const accepted = new Set(eventIds);
  return {
    ...cache,
    profiles: {
      ...cache.profiles,
      [profileId]: {
        ...profile,
        pendingEvents: profile.pendingEvents.filter((event) => !accepted.has(event.id)),
      },
    },
  };
}

export function removeCloudProfile(
  cache: CloudCache,
  profileId: string,
): CloudCache {
  if (!isCanonicalString(profileId, 160)) {
    throw new Error("INVALID_CLOUD_PROFILE");
  }
  if (!Object.hasOwn(cache.profiles, profileId)) return cache;
  const profiles = Object.fromEntries(
    Object.entries(cache.profiles).filter(([id]) => id !== profileId),
  ) as CloudCache["profiles"];
  return { ...cache, profiles };
}

export function makeRecoveryCode(randomBytes: Uint8Array): string {
  if (randomBytes.byteLength < 24) throw new Error("RECOVERY_CODE_RANDOMNESS");
  const payload = Array.from(randomBytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `BWQ1-${payload}`;
}

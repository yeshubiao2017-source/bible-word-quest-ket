import { classifyDiagnostic } from "./learning/learning";
import {
  TRACKS,
  createInitialState,
  isStrictIsoTimestamp,
  type DiagnosticResult,
  type LearningState,
} from "./learning/progress";

export type StorageLike = Readonly<{
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}>;

export type StoreLoadResult =
  | Readonly<{ state: LearningState; recovered: false }>
  | Readonly<{ state: LearningState; recovered: true }>;

type UnknownRecord = Record<string, unknown>;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(record: UnknownRecord, property: string): boolean {
  return Object.hasOwn(record, property);
}

function isCanonicalNonemptyString(value: unknown): value is string {
  return (
    typeof value === "string" && value.length > 0 && value === value.trim()
  );
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leapYear =
      year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    return leapYear ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = ISO_DATE.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return (
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

function isDiagnosticResult(
  value: unknown,
  track: "meaning" | "phonics",
): value is DiagnosticResult {
  if (
    !isRecord(value) ||
    !hasOwn(value, "score") ||
    !hasOwn(value, "supportLevel") ||
    !Number.isInteger(value.score) ||
    (value.supportLevel !== "support" &&
      value.supportLevel !== "standard" &&
      value.supportLevel !== "challenge")
  ) {
    return false;
  }

  try {
    return classifyDiagnostic(track, value.score as number) === value.supportLevel;
  } catch {
    return false;
  }
}

function hasValidDiagnostics(value: unknown): boolean {
  if (
    !isRecord(value) ||
    !hasOwn(value, "meaning") ||
    !hasOwn(value, "phonics")
  ) {
    return false;
  }

  return (
    (value.meaning === null ||
      isDiagnosticResult(value.meaning, "meaning")) &&
    (value.phonics === null ||
      isDiagnosticResult(value.phonics, "phonics"))
  );
}

function hasValidTrackProgress(value: unknown): boolean {
  if (
    !isRecord(value) ||
    !hasOwn(value, "mastery") ||
    !hasOwn(value, "attempts") ||
    !hasOwn(value, "nextReviewAt")
  ) {
    return false;
  }

  return (
    Number.isInteger(value.mastery) &&
    (value.mastery as number) >= 0 &&
    (value.mastery as number) <= 3 &&
    Number.isSafeInteger(value.attempts) &&
    (value.attempts as number) >= 0 &&
    (value.nextReviewAt === null || isIsoDate(value.nextReviewAt))
  );
}

function hasValidWordProgress(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return TRACKS.every(
    (track) => hasOwn(value, track) && hasValidTrackProgress(value[track]),
  );
}

function hasValidProgress(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return Object.keys(value).every(
    (wordId) =>
      isCanonicalNonemptyString(wordId) && hasValidWordProgress(value[wordId]),
  );
}

function hasValidProfile(value: unknown, profileId: string): boolean {
  if (
    !isRecord(value) ||
    !hasOwn(value, "id") ||
    !hasOwn(value, "name") ||
    !hasOwn(value, "avatar") ||
    !hasOwn(value, "createdAt") ||
    !hasOwn(value, "diagnostics") ||
    !hasOwn(value, "progress")
  ) {
    return false;
  }

  return (
    value.id === profileId &&
    isCanonicalNonemptyString(value.id) &&
    isCanonicalNonemptyString(value.name) &&
    isCanonicalNonemptyString(value.avatar) &&
    isStrictIsoTimestamp(value.createdAt) &&
    hasValidDiagnostics(value.diagnostics) &&
    hasValidProgress(value.progress)
  );
}

function isLearningState(value: unknown): value is LearningState {
  if (
    !isRecord(value) ||
    !hasOwn(value, "version") ||
    value.version !== 1 ||
    !hasOwn(value, "activeProfileId") ||
    !hasOwn(value, "profiles") ||
    !isRecord(value.profiles)
  ) {
    return false;
  }

  const profiles = value.profiles;
  const profileIds = Object.keys(profiles);
  if (
    profileIds.length > 3 ||
    !profileIds.every(
      (profileId) =>
        isCanonicalNonemptyString(profileId) &&
        hasValidProfile(profiles[profileId], profileId),
    )
  ) {
    return false;
  }

  return (
    value.activeProfileId === null ||
    (isCanonicalNonemptyString(value.activeProfileId) &&
      hasOwn(profiles, value.activeProfileId))
  );
}

export function createStore(
  storage: StorageLike,
  key = "bible-vocabulary-state",
) {
  function load(): StoreLoadResult {
    try {
      const raw: unknown = storage.getItem(key);
      if (raw === null) {
        return { state: createInitialState(), recovered: false };
      }
      if (typeof raw !== "string") throw new Error("INVALID_STATE");

      const state: unknown = JSON.parse(raw);
      if (!isLearningState(state)) throw new Error("INVALID_STATE");
      return { state, recovered: false };
    } catch {
      return { state: createInitialState(), recovered: true };
    }
  }

  function save(state: LearningState): void {
    storage.setItem(key, JSON.stringify(state));
  }

  function clear(): void {
    storage.removeItem(key);
  }

  return { load, save, clear };
}

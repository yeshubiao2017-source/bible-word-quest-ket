import { classifyDiagnostic } from "./learning/learning";
import {
  PLACEMENT_BAND_QUESTION_COUNTS,
  parsePlacementSession,
  recommendPlacement,
} from "./learning/placement";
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
  | Readonly<{
    state: LearningState;
    recovered: false;
    shouldPersist?: true;
  }>
  | Readonly<{
    state: LearningState;
    recovered: true;
    shouldPersist?: true;
  }>;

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

function hasValidLegacyProfile(value: unknown, profileId: string): boolean {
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

function hasValidLegacyPlacement(value: unknown): boolean {
  if (value === null) return true;
  if (
    !isRecord(value) ||
    !hasOwn(value, "totalScore") ||
    !hasOwn(value, "levelScores") ||
    !hasOwn(value, "recommendedLevelId") ||
    !hasOwn(value, "completedAt") ||
    !Array.isArray(value.levelScores) ||
    value.levelScores.length !== 10 ||
    !value.levelScores.every(
      (score) => Number.isSafeInteger(score) && score >= 0 && score <= 5,
    ) ||
    !Number.isSafeInteger(value.totalScore) ||
    value.totalScore !==
      value.levelScores.reduce<number>((sum, score) => sum + Number(score), 0) ||
    !Number.isSafeInteger(value.recommendedLevelId) ||
    (value.recommendedLevelId as number) < 1 ||
    (value.recommendedLevelId as number) > 10 ||
    !isStrictIsoTimestamp(value.completedAt)
  ) {
    return false;
  }
  return true;
}

function previousPlacementRecommendation(
  bandScores: readonly number[],
): Readonly<{ recommendedBandId: number; recommendedLevelId: number }> {
  for (let index = 0; index < bandScores.length; index += 1) {
    const score = bandScores[index]!;
    if (score < 8) {
      const firstLevelId = index * 10 + 1;
      return {
        recommendedBandId: index + 1,
        recommendedLevelId:
          firstLevelId + (score >= 7 ? 6 : score >= 4 ? 3 : 0),
      };
    }
  }
  return { recommendedBandId: 5, recommendedLevelId: 41 };
}

function hasValidPreviousPlacement(value: unknown): boolean {
  if (
    !isRecord(value) ||
    !hasOwn(value, "version") ||
    value.version !== 3 ||
    !hasOwn(value, "totalScore") ||
    !hasOwn(value, "bandScores") ||
    !hasOwn(value, "recommendedBandId") ||
    !hasOwn(value, "recommendedLevelId") ||
    !hasOwn(value, "completedAt") ||
    !Array.isArray(value.bandScores) ||
    value.bandScores.length !== 5 ||
    !value.bandScores.every(
      (score) => Number.isSafeInteger(score) && score >= 0 && score <= 10,
    ) ||
    !Number.isSafeInteger(value.totalScore) ||
    value.totalScore !==
      value.bandScores.reduce<number>((sum, score) => sum + Number(score), 0) ||
    !Number.isSafeInteger(value.recommendedBandId) ||
    (value.recommendedBandId as number) < 1 ||
    (value.recommendedBandId as number) > 5 ||
    !Number.isSafeInteger(value.recommendedLevelId) ||
    (value.recommendedLevelId as number) < 1 ||
    (value.recommendedLevelId as number) > 49 ||
    !isStrictIsoTimestamp(value.completedAt)
  ) {
    return false;
  }
  const recommendation = previousPlacementRecommendation(value.bandScores);
  return (
    recommendation.recommendedBandId === value.recommendedBandId &&
    recommendation.recommendedLevelId === value.recommendedLevelId
  );
}

function hasValidCurrentPlacement(value: unknown): boolean {
  if (
    !isRecord(value) ||
    !hasOwn(value, "version") ||
    value.version !== 5 ||
    !hasOwn(value, "totalScore") ||
    !hasOwn(value, "bandScores") ||
    !hasOwn(value, "blockScores") ||
    !hasOwn(value, "recommendedBandId") ||
    !hasOwn(value, "recommendedLevelId") ||
    !hasOwn(value, "completedAt") ||
    !Array.isArray(value.bandScores) ||
    value.bandScores.length !== 5 ||
    !value.bandScores.every(
      (score, bandIndex) =>
        Number.isSafeInteger(score) &&
        score >= 0 &&
        score <= PLACEMENT_BAND_QUESTION_COUNTS[bandIndex]!,
    ) ||
    !Array.isArray(value.blockScores) ||
    value.blockScores.length !== 4 ||
    !value.blockScores.every(
      (score) => Number.isSafeInteger(score) && score >= 0 && score <= 20,
    ) ||
    !Number.isSafeInteger(value.totalScore) ||
    value.totalScore !==
      value.bandScores.reduce<number>((sum, score) => sum + Number(score), 0) ||
    value.totalScore !==
      value.blockScores.reduce<number>((sum, score) => sum + Number(score), 0) ||
    !Number.isSafeInteger(value.recommendedBandId) ||
    (value.recommendedBandId as number) < 1 ||
    (value.recommendedBandId as number) > 5 ||
    !Number.isSafeInteger(value.recommendedLevelId) ||
    (value.recommendedLevelId as number) < 1 ||
    (value.recommendedLevelId as number) > 49 ||
    !isStrictIsoTimestamp(value.completedAt)
  ) {
    return false;
  }
  try {
    const recommendation = recommendPlacement(value.bandScores);
    return (
      recommendation.recommendedBandId === value.recommendedBandId &&
      recommendation.recommendedLevelId === value.recommendedLevelId
    );
  } catch {
    return false;
  }
}

function hasValidPlacement(value: unknown): boolean {
  if (value === null) return true;
  return hasValidPreviousPlacement(value) || hasValidCurrentPlacement(value);
}

function hasValidCrowns(
  value: unknown,
  unlockedThrough: unknown,
  maximumLevel: number,
): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (levelId) =>
        Number.isSafeInteger(levelId) &&
        levelId >= 1 &&
        levelId <= maximumLevel &&
        Number.isSafeInteger(unlockedThrough) &&
        levelId <= (unlockedThrough as number),
    ) &&
    new Set(value).size === value.length
  );
}

function hasValidOldProfileBase(value: unknown, profileId: string): boolean {
  return (
    hasValidLegacyProfile(value, profileId) &&
    isRecord(value) &&
    hasOwn(value, "unlockedThrough") &&
    hasOwn(value, "crowns") &&
    Number.isSafeInteger(value.unlockedThrough) &&
    (value.unlockedThrough as number) >= 1 &&
    (value.unlockedThrough as number) <= 10 &&
    hasValidCrowns(value.crowns, value.unlockedThrough, 10)
  );
}

function hasValidVersionFourProfileBase(
  value: unknown,
  profileId: string,
): boolean {
  return (
    hasValidLegacyProfile(value, profileId) &&
    isRecord(value) &&
    hasOwn(value, "unlockedThrough") &&
    hasOwn(value, "crowns") &&
    Number.isSafeInteger(value.unlockedThrough) &&
    (value.unlockedThrough as number) >= 1 &&
    (value.unlockedThrough as number) <= 49 &&
    hasValidCrowns(value.crowns, value.unlockedThrough, 49)
  );
}

function hasValidStateProfiles(
  value: UnknownRecord,
  profileValidator: (profile: unknown, profileId: string) => boolean,
): boolean {
  if (!hasOwn(value, "profiles") || !isRecord(value.profiles)) return false;
  const profiles = value.profiles;
  const profileIds = Object.keys(profiles);
  if (
    profileIds.length > 3 ||
    !profileIds.every(
      (profileId) =>
        isCanonicalNonemptyString(profileId) &&
        profileValidator(profiles[profileId], profileId),
    )
  ) {
    return false;
  }
  return (
    hasOwn(value, "activeProfileId") &&
    (value.activeProfileId === null ||
      (isCanonicalNonemptyString(value.activeProfileId) &&
        hasOwn(profiles, value.activeProfileId)))
  );
}

function isVersionFourBaseState(value: unknown): value is UnknownRecord {
  if (
    !isRecord(value) ||
    !hasOwn(value, "version") ||
    value.version !== 4
  ) {
    return false;
  }
  return hasValidStateProfiles(value, hasValidVersionFourProfileBase);
}

function isVersionThreeBaseState(value: unknown): value is UnknownRecord {
  if (
    !isRecord(value) ||
    !hasOwn(value, "version") ||
    value.version !== 3
  ) {
    return false;
  }
  return hasValidStateProfiles(value, hasValidOldProfileBase);
}

function isVersionTwoState(value: unknown): value is UnknownRecord {
  if (
    !isRecord(value) ||
    !hasOwn(value, "version") ||
    value.version !== 2
  ) {
    return false;
  }
  return hasValidStateProfiles(value, hasValidOldProfileBase);
}

function isLegacyState(value: unknown): value is UnknownRecord {
  if (
    !isRecord(value) ||
    !hasOwn(value, "version") ||
    value.version !== 1
  ) {
    return false;
  }
  return hasValidStateProfiles(value, hasValidLegacyProfile);
}

function migrateOldPlacementState(state: UnknownRecord): StoreLoadResult {
  const oldProfiles = state.profiles as UnknownRecord;
  let recovered = false;
  const profiles = Object.fromEntries(
    Object.keys(oldProfiles).map((profileId) => {
      const profile = oldProfiles[profileId] as UnknownRecord;
      const legacyPlacement = hasOwn(profile, "placement") &&
        hasValidLegacyPlacement(profile.placement)
        ? profile.placement
        : null;
      if (legacyPlacement === null && profile.placement !== null) {
        recovered = true;
      }
      const crowns = profile.crowns as readonly number[];
      const unlockedThrough = crowns.reduce(
        (highest, levelId) => Math.max(highest, Math.min(49, levelId + 1)),
        1,
      );
      return [
        profileId,
        {
          ...profile,
          placement: null,
          priorPlacement: null,
          legacyPlacement,
          placementSession: null,
          unlockedThrough,
        },
      ];
    }),
  );
  return {
    state: {
      ...state,
      version: 4,
      profiles,
    } as unknown as LearningState,
    recovered,
  } as StoreLoadResult;
}

function migrateLegacyState(state: UnknownRecord): LearningState {
  const legacyProfiles = state.profiles as UnknownRecord;
  const profiles = Object.fromEntries(
    Object.keys(legacyProfiles).map((profileId) => {
      const profile = legacyProfiles[profileId] as UnknownRecord;
      return [
        profileId,
        {
          ...profile,
          placement: null,
          priorPlacement: null,
          legacyPlacement: null,
          placementSession: null,
          unlockedThrough: 1,
          crowns: [],
        },
      ];
    }),
  );
  return {
    ...state,
    version: 4,
    profiles,
  } as unknown as LearningState;
}

function loadVersionFourState(state: UnknownRecord): StoreLoadResult {
  const storedProfiles = state.profiles as UnknownRecord;
  let recovered = false;
  let migrated = false;
  const profiles = Object.fromEntries(
    Object.keys(storedProfiles).map((profileId) => {
      const profile = storedProfiles[profileId] as UnknownRecord;
      const stalePlacement = isRecord(profile.placement) &&
        (profile.placement.version === 2 ||
          profile.placement.version === 4);
      const stalePlacementSession = isRecord(profile.placementSession) &&
        (profile.placementSession.version === 2 ||
          profile.placementSession.version === 3 ||
          profile.placementSession.version === 4);
      const placement = stalePlacement
        ? null
        : hasValidPlacement(profile.placement)
        ? profile.placement
        : null;
      const missingPriorPlacement = !hasOwn(profile, "priorPlacement");
      const priorPlacement = missingPriorPlacement
        ? null
        : profile.priorPlacement === null ||
          hasValidPreviousPlacement(profile.priorPlacement)
        ? profile.priorPlacement
        : null;
      const legacyPlacement = profile.legacyPlacement === null ||
        hasValidLegacyPlacement(profile.legacyPlacement)
        ? profile.legacyPlacement
        : null;
      const placementSession = stalePlacementSession
        ? null
        : profile.placementSession === null ||
        parsePlacementSession(profile.placementSession) !== null
        ? profile.placementSession
        : null;
      if (
        placement === profile.placement &&
        priorPlacement === profile.priorPlacement &&
        legacyPlacement === profile.legacyPlacement &&
        placementSession === profile.placementSession
      ) {
        return [profileId, profile];
      }
      migrated = true;
      if (
        !stalePlacement &&
        !stalePlacementSession &&
        !missingPriorPlacement
      ) {
        recovered = true;
      }
      return [profileId, {
        ...profile,
        placement,
        priorPlacement,
        legacyPlacement,
        placementSession,
      }];
    }),
  );

  if (!recovered && !migrated) {
    return { state: state as unknown as LearningState, recovered: false };
  }
  return {
    state: { ...state, version: 4, profiles } as unknown as LearningState,
    recovered,
    shouldPersist: migrated || undefined,
  };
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
      if (isVersionFourBaseState(state)) return loadVersionFourState(state);
      if (isVersionThreeBaseState(state)) {
        return migrateOldPlacementState(state);
      }
      if (isVersionTwoState(state)) {
        return migrateOldPlacementState(state);
      }
      if (isLegacyState(state)) {
        return { state: migrateLegacyState(state), recovered: false };
      }
      throw new Error("INVALID_STATE");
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

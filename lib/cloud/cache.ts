import {
  CLOUD_CACHE_KEY,
  CLOUD_CACHE_VERSION,
  createInitialCloudCache,
  isAnswerEvent,
  isCanonicalString,
  isRecoveryCode,
  type CloudCache,
} from "./protocol";

export type CloudStorageLike = Readonly<{
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}>;

function isCloudCache(value: unknown): value is CloudCache {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Partial<CloudCache>;
  if (
    candidate.version !== CLOUD_CACHE_VERSION ||
    typeof candidate.profiles !== "object" ||
    candidate.profiles === null ||
    Array.isArray(candidate.profiles)
  ) {
    return false;
  }
  return Object.entries(candidate.profiles).every(([profileId, profile]) => {
    if (
      !isCanonicalString(profileId, 160) ||
      typeof profile !== "object" ||
      profile === null ||
      Array.isArray(profile)
    ) {
      return false;
    }
    const cache = profile as { recoveryCode?: unknown; pendingEvents?: unknown };
    return (
      isRecoveryCode(cache.recoveryCode) &&
      Array.isArray(cache.pendingEvents) &&
      cache.pendingEvents.length <= 500 &&
      cache.pendingEvents.every(isAnswerEvent)
    );
  });
}

export function createCloudCacheStore(
  storage: CloudStorageLike,
  key = CLOUD_CACHE_KEY,
) {
  return {
    load(): CloudCache {
      try {
        const raw = storage.getItem(key);
        if (raw === null) return createInitialCloudCache();
        const parsed: unknown = JSON.parse(raw);
        return isCloudCache(parsed) ? parsed : createInitialCloudCache();
      } catch {
        return createInitialCloudCache();
      }
    },
    save(cache: CloudCache): void {
      if (!isCloudCache(cache)) throw new Error("INVALID_CLOUD_CACHE");
      storage.setItem(key, JSON.stringify(cache));
    },
  };
}

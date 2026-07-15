import type { SpeechSequence, SpeechSequenceResult } from "./speech";

const STORAGE_PREFIX = "bible-vocabulary-autoread-v1";

export type SessionStorageLike = Readonly<{
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}>;

export type QuestionAutoReadRequest = Readonly<{
  presentationKey: string;
  sentence: string;
  targetWord: string;
  allowVolatile: boolean;
  onUnavailable(): void;
}>;

export type StartSequence = (request: Readonly<{
  sentence: string;
  targetWord: string;
  onError(): void;
}>) => SpeechSequenceResult;

export type QuestionAutoReader = Readonly<{
  start(
    request: QuestionAutoReadRequest,
  ): Readonly<{ started: boolean; persistent: boolean }>;
  cancel(): void;
  placementScope(
    profileId: string,
    restart: boolean,
  ): Readonly<{ value: string; persistent: boolean }>;
}>;

export type QuestionAutoReaderOptions = Readonly<{
  storage: SessionStorageLike | null;
  startSequence: StartSequence;
  createScope(): string;
}>;

type StorageRead = Readonly<{
  available: boolean;
  value: string | null;
}>;

function storageRead(storage: SessionStorageLike | null, key: string): StorageRead {
  if (storage === null) return { available: false, value: null };
  try {
    return { available: true, value: storage.getItem(key) };
  } catch {
    return { available: false, value: null };
  }
}

function storageWrite(
  storage: SessionStorageLike | null,
  key: string,
  value: string,
): boolean {
  if (storage === null) return false;
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function isCanonicalString(value: unknown): value is string {
  return (
    typeof value === "string" && value.length > 0 && value === value.trim()
  );
}

function safeNotify(callback: () => void): void {
  try {
    callback();
  } catch {
    // Notification failures must not restart audio or interrupt the question.
  }
}

export function questionPresentationKey(
  scope: string,
  screenKind: "placement" | "round",
  index: number,
  wordId: string,
): string {
  return [scope, screenKind, String(index), wordId].join(":");
}

export function createQuestionAutoReader({
  storage,
  startSequence,
  createScope,
}: QuestionAutoReaderOptions): QuestionAutoReader {
  const seen = new Set<string>();
  const persistenceByKey = new Map<string, boolean>();
  const placementScopes = new Map<string, Readonly<{ value: string; persistent: boolean }>>();
  let activeSequence: SpeechSequence | null = null;
  let activeRun = 0;
  let fallbackScopeIndex = 0;

  function cancel(): void {
    activeRun += 1;
    const sequence = activeSequence;
    activeSequence = null;
    try {
      sequence?.cancel();
    } catch {
      // The incremented run token still invalidates stale callbacks.
    }
  }

  function newScope(): string {
    try {
      const scope = createScope();
      if (isCanonicalString(scope)) return scope;
    } catch {
      // Fall through to the process-local scope.
    }
    fallbackScopeIndex += 1;
    return `scope-${fallbackScopeIndex}`;
  }

  return {
    start(request) {
      const memoryPersistence = persistenceByKey.get(request.presentationKey);
      if (seen.has(request.presentationKey)) {
        return { started: false, persistent: memoryPersistence ?? false };
      }

      const seenStorageKey = `${STORAGE_PREFIX}:seen:${request.presentationKey}`;
      const stored = storageRead(storage, seenStorageKey);
      if (stored.available && stored.value === "1") {
        seen.add(request.presentationKey);
        persistenceByKey.set(request.presentationKey, true);
        return { started: false, persistent: true };
      }
      if (!stored.available && !request.allowVolatile) {
        return { started: false, persistent: false };
      }

      const persistent = stored.available && storageWrite(storage, seenStorageKey, "1");
      if (!persistent && !request.allowVolatile) {
        return { started: false, persistent: false };
      }

      cancel();
      seen.add(request.presentationKey);
      persistenceByKey.set(request.presentationKey, persistent);
      const run = activeRun;
      let notified = false;
      const notifyUnavailable = () => {
        if (run !== activeRun || notified) return;
        notified = true;
        activeSequence = null;
        safeNotify(request.onUnavailable);
      };
      const result = startSequence({
        sentence: request.sentence,
        targetWord: request.targetWord,
        onError: notifyUnavailable,
      });
      if (!result.ok) {
        notifyUnavailable();
        return { started: false, persistent };
      }
      if (notified) {
        try {
          result.sequence.cancel();
        } catch {
          // The run has already been invalidated by the failure callback.
        }
        return { started: true, persistent };
      }
      activeSequence = result.sequence;
      return { started: true, persistent };
    },

    cancel,

    placementScope(profileId, restart) {
      const storageKey = `${STORAGE_PREFIX}:placement:${profileId}`;
      const memorized = placementScopes.get(profileId);
      if (!restart && memorized) return memorized;

      if (!restart) {
        const stored = storageRead(storage, storageKey);
        if (stored.available && isCanonicalString(stored.value)) {
          const scope = { value: stored.value, persistent: true };
          placementScopes.set(profileId, scope);
          return scope;
        }
      }

      const value = newScope();
      const persistent = storageWrite(storage, storageKey, value);
      const scope = { value, persistent };
      placementScopes.set(profileId, scope);
      return scope;
    },
  };
}

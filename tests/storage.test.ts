import assert from "node:assert/strict";
import test from "node:test";
import type { LearningState } from "../lib/learning/progress";

const DEFAULT_KEY = "bible-vocabulary-state";
const NOW = "2026-07-11T12:00:00.000Z";

const loadStorage = async () => {
  const [storage, progress] = await Promise.all([
    import("../lib/storage"),
    import("../lib/learning/progress"),
  ]);
  return { ...storage, ...progress };
};

function memoryStorage(seed: Readonly<Record<string, string>> = {}) {
  const values = new Map(Object.entries(seed));

  return {
    getItem(key: string): string | null {
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      values.set(key, value);
    },
    removeItem(key: string): void {
      values.delete(key);
    },
  };
}

function legacyPersistedState() {
  return {
    version: 1,
    activeProfileId: "ester",
    profiles: {
      ester: {
        id: "ester",
        name: "Ester",
        avatar: "sun",
        createdAt: NOW,
        diagnostics: {
          meaning: { score: 4, supportLevel: "standard" },
          phonics: { score: 3, supportLevel: "standard" },
        },
        progress: {
          "a2-boat": {
            meaning: {
              mastery: 1,
              attempts: 1,
              nextReviewAt: "2026-07-12",
            },
            listening: { mastery: 0, attempts: 0, nextReviewAt: null },
            phonics: { mastery: 0, attempts: 0, nextReviewAt: null },
            spelling: { mastery: 0, attempts: 0, nextReviewAt: null },
          },
        },
      },
    },
  };
}

function completePersistedState() {
  const legacy = legacyPersistedState();
  return {
    ...legacy,
    version: 2 as const,
    profiles: {
      ester: {
        ...legacy.profiles.ester,
        placement: {
          totalScore: 31,
          levelScores: [5, 5, 4, 4, 3, 3, 2, 2, 2, 1],
          recommendedLevelId: 5,
          completedAt: NOW,
        },
        unlockedThrough: 6,
        crowns: [5],
      },
    },
  };
}

function placementWordIds(prefix = "placement", count = 80) {
  return Array.from({ length: count }, (_, index) => `${prefix}-${index + 1}`);
}

function completeVersionThreeState() {
  const complete = completePersistedState();
  return {
    ...complete,
    version: 3 as const,
    profiles: {
      ester: {
        ...complete.profiles.ester,
        placementSession: {
          wordIds: placementWordIds("old-placement", 50),
          index: 12,
          levelScores: [5, 4, 0, 0, 0, 0, 0, 0, 0, 0],
        },
      },
    },
  };
}

function completeVersionFourState() {
  const old = completeVersionThreeState();
  return {
    ...old,
    version: 4 as const,
    profiles: {
      ester: {
        ...old.profiles.ester,
        placement: {
          version: 3 as const,
          totalScore: 37,
          bandScores: [10, 9, 8, 7, 3] as const,
          recommendedBandId: 4 as const,
          recommendedLevelId: 37,
          completedAt: NOW,
        },
        priorPlacement: null,
        legacyPlacement: old.profiles.ester.placement,
        placementSession: null,
        unlockedThrough: 37,
      },
    },
  };
}

function previousDifficultyVersionFourState() {
  const current = completeVersionFourState();
  return {
    ...current,
    profiles: {
      ester: {
        ...current.profiles.ester,
        placement: {
          ...current.profiles.ester.placement,
          version: 2 as const,
        },
        placementSession: {
          version: 2 as const,
          wordIds: placementWordIds("previous-placement", 50),
          index: 7,
          bandScores: [7, 0, 0, 0, 0] as const,
        },
      },
    },
  };
}

function supersededEqualBandVersionFourState() {
  const current = completeVersionFourState();
  return {
    ...current,
    profiles: {
      ester: {
        ...current.profiles.ester,
        placement: {
          version: 4 as const,
          totalScore: 61,
          bandScores: [16, 14, 13, 12, 6] as const,
          blockScores: [16, 16, 15, 14] as const,
          recommendedBandId: 4 as const,
          recommendedLevelId: 37,
          completedAt: NOW,
        },
        priorPlacement: current.profiles.ester.placement,
        placementSession: {
          version: 4 as const,
          wordIds: placementWordIds("equal-band-placement"),
          index: 27,
          bandScores: [6, 6, 5, 5, 5] as const,
          blockScores: [20, 7, 0, 0] as const,
        },
      },
    },
  };
}

test("version one state migrates without losing profiles or word progress", async () => {
  const { createStore } = await loadStorage();
  const legacy = legacyPersistedState();
  const store = createStore(
    memoryStorage({ [DEFAULT_KEY]: JSON.stringify(legacy) }),
  );

  const loaded = store.load();
  assert.equal(loaded.recovered, false);
  assert.equal(loaded.state.version, 4);
  assert.equal(loaded.state.activeProfileId, "ester");
  assert.deepEqual(loaded.state.profiles.ester.diagnostics, legacy.profiles.ester.diagnostics);
  assert.deepEqual(loaded.state.profiles.ester.progress, legacy.profiles.ester.progress);
  assert.equal(loaded.state.profiles.ester.placement, null);
  assert.equal(loaded.state.profiles.ester.priorPlacement, null);
  assert.equal(loaded.state.profiles.ester.legacyPlacement, null);
  assert.equal(loaded.state.profiles.ester.placementSession, null);
  assert.equal(loaded.state.profiles.ester.unlockedThrough, 1);
  assert.deepEqual(loaded.state.profiles.ester.crowns, []);
});

test("version two state migrates to version four and preserves its completed result as legacy", async () => {
  const { createStore } = await loadStorage();
  const versionTwo = completePersistedState();
  const store = createStore(
    memoryStorage({ [DEFAULT_KEY]: JSON.stringify(versionTwo) }),
  );

  const loaded = store.load();

  assert.equal(loaded.recovered, false);
  assert.equal(loaded.state.version, 4);
  assert.equal(loaded.state.activeProfileId, versionTwo.activeProfileId);
  assert.equal(loaded.state.profiles.ester.id, versionTwo.profiles.ester.id);
  assert.equal(loaded.state.profiles.ester.name, versionTwo.profiles.ester.name);
  assert.equal(loaded.state.profiles.ester.avatar, versionTwo.profiles.ester.avatar);
  assert.equal(
    loaded.state.profiles.ester.createdAt,
    versionTwo.profiles.ester.createdAt,
  );
  assert.deepEqual(
    loaded.state.profiles.ester.diagnostics,
    versionTwo.profiles.ester.diagnostics,
  );
  assert.deepEqual(
    loaded.state.profiles.ester.legacyPlacement,
    versionTwo.profiles.ester.placement,
  );
  assert.equal(loaded.state.profiles.ester.placement, null);
  assert.equal(loaded.state.profiles.ester.priorPlacement, null);
  assert.equal(loaded.state.profiles.ester.placementSession, null);
  assert.equal(
    loaded.state.profiles.ester.unlockedThrough,
    versionTwo.profiles.ester.unlockedThrough,
  );
  assert.deepEqual(
    loaded.state.profiles.ester.crowns,
    versionTwo.profiles.ester.crowns,
  );
  assert.deepEqual(
    loaded.state.profiles.ester.progress,
    versionTwo.profiles.ester.progress,
  );
});

test("version three migration clears its old draft but preserves profile progress, crowns, and legacy result", async () => {
  const { createStore } = await loadStorage();
  const versionThree = completeVersionThreeState();
  const loaded = createStore(
    memoryStorage({ [DEFAULT_KEY]: JSON.stringify(versionThree) }),
  ).load();

  assert.equal(loaded.recovered, false);
  assert.equal(loaded.state.version, 4);
  assert.equal(loaded.state.activeProfileId, "ester");
  assert.equal(loaded.state.profiles.ester.placement, null);
  assert.equal(loaded.state.profiles.ester.priorPlacement, null);
  assert.deepEqual(
    loaded.state.profiles.ester.legacyPlacement,
    versionThree.profiles.ester.placement,
  );
  assert.equal(loaded.state.profiles.ester.placementSession, null);
  assert.equal(loaded.state.profiles.ester.unlockedThrough, 6);
  assert.deepEqual(loaded.state.profiles.ester.crowns, [5]);
  assert.deepEqual(
    loaded.state.profiles.ester.progress,
    versionThree.profiles.ester.progress,
  );
});

test("new course safely clears old placement version while retaining child progress and crowns", async () => {
  const { createStore } = await loadStorage();
  for (const previous of [
    previousDifficultyVersionFourState(),
    supersededEqualBandVersionFourState(),
  ]) {
    const loaded = createStore(
      memoryStorage({ [DEFAULT_KEY]: JSON.stringify(previous) }),
    ).load();

    assert.equal(loaded.recovered, false);
    assert.equal(loaded.shouldPersist, true);
    assert.equal(loaded.state.version, 4);
    assert.equal(loaded.state.profiles.ester.placement, null);
    assert.equal(loaded.state.profiles.ester.placementSession, null);
    assert.equal(
      loaded.state.profiles.ester.unlockedThrough,
      previous.profiles.ester.unlockedThrough,
    );
    assert.deepEqual(
      loaded.state.profiles.ester.priorPlacement,
      previous.profiles.ester.priorPlacement,
    );
    assert.deepEqual(
      loaded.state.profiles.ester.crowns,
      previous.profiles.ester.crowns,
    );
    assert.deepEqual(
      loaded.state.profiles.ester.progress,
      previous.profiles.ester.progress,
    );
  }
});

test("old placement recommendations do not keep levels unlocked without crowns", async () => {
  const { createStore } = await loadStorage();
  const old = completeVersionThreeState();
  const withoutCrowns = {
    ...old,
    profiles: {
      ester: {
        ...old.profiles.ester,
        crowns: [],
        unlockedThrough: 6,
      },
    },
  };
  const loaded = createStore(
    memoryStorage({ [DEFAULT_KEY]: JSON.stringify(withoutCrowns) }),
  ).load();

  assert.equal(loaded.recovered, false);
  assert.equal(loaded.state.profiles.ester.unlockedThrough, 1);
  assert.deepEqual(loaded.state.profiles.ester.crowns, []);
  assert.equal(loaded.state.profiles.ester.placement, null);
  assert.deepEqual(
    loaded.state.profiles.ester.legacyPlacement,
    old.profiles.ester.placement,
  );
});

test("store round-trips complete versioned state", async () => {
  const {
    addProfile,
    createInitialState,
    createStore,
    recordAnswer,
    setDiagnosticResult,
  } = await loadStorage();
  let state = addProfile(
    createInitialState(),
    { id: "ester", name: "Ester", avatar: "sun" },
    NOW,
  );
  state = setDiagnosticResult(state, "ester", "meaning", {
    score: 4,
    supportLevel: "standard",
  });
  state = setDiagnosticResult(state, "ester", "phonics", {
    score: 3,
    supportLevel: "standard",
  });
  state = recordAnswer(state, {
    profileId: "ester",
    wordId: "a2-boat",
    track: "meaning",
    correct: true,
    answeredAt: NOW,
  });

  const storage = memoryStorage();
  const store = createStore(storage);
  store.save(state);
  const firstLoad = store.load();
  const secondLoad = store.load();
  assert.deepEqual(firstLoad, { state, recovered: false });
  assert.deepEqual(secondLoad, firstLoad);
  assert.notStrictEqual(firstLoad, secondLoad);
  assert.notStrictEqual(firstLoad.state, secondLoad.state);
  assert.notStrictEqual(
    firstLoad.state.profiles.ester,
    secondLoad.state.profiles.ester,
  );

  const snapshot = structuredClone(state);
  store.save(snapshot);
  const mutableSnapshot = snapshot as unknown as {
    activeProfileId: string | null;
    profiles: Record<string, { name: string }>;
  };
  mutableSnapshot.activeProfileId = "changed";
  mutableSnapshot.profiles.ester.name = "Changed";
  const snapshotLoad = store.load();
  assert.equal(snapshotLoad.state.activeProfileId, "ester");
  assert.equal(snapshotLoad.state.profiles.ester.name, "Ester");

  const mutableLoad = snapshotLoad.state as unknown as {
    activeProfileId: string | null;
    profiles: Record<string, { name: string }>;
  };
  mutableLoad.activeProfileId = "changed-again";
  mutableLoad.profiles.ester.name = "Changed again";
  const untouchedLoad = store.load();
  assert.equal(untouchedLoad.state.activeProfileId, "ester");
  assert.equal(untouchedLoad.state.profiles.ester.name, "Ester");

  store.clear();
  const firstEmptyLoad = store.load();
  const secondEmptyLoad = store.load();
  assert.deepEqual(firstEmptyLoad, {
    state: createInitialState(),
    recovered: false,
  });
  assert.deepEqual(secondEmptyLoad, firstEmptyLoad);
  assert.notStrictEqual(firstEmptyLoad.state, secondEmptyLoad.state);

  const customStorage = memoryStorage();
  const customStore = createStore(customStorage, "custom-key");
  customStore.save(state);
  assert.equal(customStorage.getItem(DEFAULT_KEY), null);
  assert.equal(customStorage.getItem("custom-key"), JSON.stringify(state));
  assert.deepEqual(customStore.load(), { state, recovered: false });

  const writeError = new Error("WRITE_FAILED");
  const removeError = new Error("REMOVE_FAILED");
  const failingStore = createStore({
    getItem: () => null,
    setItem: () => {
      throw writeError;
    },
    removeItem: () => {
      throw removeError;
    },
  });
  assert.throws(() => failingStore.save(state), (error) => error === writeError);
  assert.throws(() => failingStore.clear(), (error) => error === removeError);
});

test("valid version five placement session round-trips as an isolated snapshot", async () => {
  const { createStore } = await loadStorage();
  const base = completeVersionFourState();
  const wordIds = placementWordIds();
  const bandScores: [number, number, number, number, number] = [4, 4, 5, 7, 7];
  const blockScores: [number, number, number, number] = [20, 7, 0, 0];
  const placementSession = {
    version: 5 as const,
    wordIds,
    index: 27,
    bandScores,
    blockScores,
  };
  const state = {
    ...base,
    profiles: {
      ester: {
        ...base.profiles.ester,
        placementSession,
      },
    },
  };
  const store = createStore(memoryStorage());

  store.save(state as LearningState);
  const firstLoad = store.load();

  assert.equal(firstLoad.recovered, false);
  assert.deepEqual(firstLoad.state.profiles.ester.placementSession, {
    version: 5,
    wordIds: placementWordIds(),
    index: 27,
    bandScores: [4, 4, 5, 7, 7],
    blockScores: [20, 7, 0, 0],
  });

  placementSession.index = 79;
  wordIds[0] = "mutated-word";
  bandScores[0] = 0;
  blockScores[0] = 0;

  const secondLoad = store.load();
  assert.equal(secondLoad.recovered, false);
  assert.deepEqual(
    secondLoad.state.profiles.ester.placementSession,
    firstLoad.state.profiles.ester.placementSession,
  );
});

test("eighty-question result round-trips with the previous fifty-question result kept separately", async () => {
  const { createStore } = await loadStorage();
  const base = completeVersionFourState();
  const previousPlacement = base.profiles.ester.placement;
  const currentPlacement = {
    version: 5 as const,
    totalScore: 61,
    bandScores: [12, 10, 13, 15, 11] as const,
    blockScores: [16, 16, 15, 14] as const,
    recommendedBandId: 4 as const,
    recommendedLevelId: 37,
    completedAt: NOW,
  };
  const state = {
    ...base,
    profiles: {
      ester: {
        ...base.profiles.ester,
        placement: currentPlacement,
        priorPlacement: previousPlacement,
        placementSession: null,
      },
    },
  };

  const loaded = createStore(
    memoryStorage({ [DEFAULT_KEY]: JSON.stringify(state) }),
  ).load();

  assert.equal(loaded.recovered, false);
  assert.deepEqual(loaded.state.profiles.ester.placement, currentPlacement);
  assert.deepEqual(
    loaded.state.profiles.ester.priorPlacement,
    previousPlacement,
  );
  assert.notStrictEqual(
    loaded.state.profiles.ester.placement,
    currentPlacement,
  );
  assert.notStrictEqual(
    loaded.state.profiles.ester.priorPlacement,
    previousPlacement,
  );
});

test("invalid version five placement sessions are cleared profile by profile", async () => {
  const { createStore } = await loadStorage();
  const base = completeVersionFourState();
  const wordIds = placementWordIds();
  const validSession = {
    version: 5 as const,
    wordIds,
    index: 12,
    bandScores: [2, 2, 2, 3, 3],
    blockScores: [12, 0, 0, 0],
  };
  const duplicateWordIds = [...wordIds];
  duplicateWordIds[79] = duplicateWordIds[0]!;
  const invalidSessions: ReadonlyArray<readonly [string, unknown]> = [
    ["index at eighty", { ...validSession, index: 80 }],
    ["seventy-nine word ids", { ...validSession, wordIds: wordIds.slice(0, 79) }],
    ["duplicate word ids", { ...validSession, wordIds: duplicateWordIds }],
    [
      "score above answered count",
      {
        ...validSession,
        index: 6,
        bandScores: [2, 1, 1, 1, 1],
        blockScores: [6, 0, 0, 0],
      },
    ],
    [
      "score above first-band maximum",
      {
        ...validSession,
        index: 79,
        bandScores: [13, 0, 0, 0, 0],
        blockScores: [13, 0, 0, 0],
      },
    ],
    ["missing placement session", undefined],
  ];
  const unchangedProfile = {
    ...base.profiles.ester,
    id: "sam",
    name: "Sam",
    placementSession: {
      version: 5,
      wordIds: placementWordIds("other"),
      index: 4,
      bandScores: [0, 0, 0, 0, 0],
      blockScores: [0, 0, 0, 0],
    },
  };

  for (const [name, placementSession] of invalidSessions) {
    const damagedProfile = {
      ...base.profiles.ester,
      placementSession,
    };
    const state = {
      ...base,
      profiles: { ester: damagedProfile, sam: unchangedProfile },
    };
    const loaded = createStore(
      memoryStorage({ [DEFAULT_KEY]: JSON.stringify(state) }),
    ).load();

    assert.equal(loaded.recovered, true, name);
    assert.deepEqual(
      loaded.state.profiles.ester,
      { ...base.profiles.ester, placementSession: null },
      name,
    );
    assert.deepEqual(
      loaded.state.profiles.ester.placement,
      base.profiles.ester.placement,
      name,
    );
    assert.deepEqual(
      loaded.state.profiles.ester.crowns,
      base.profiles.ester.crowns,
      name,
    );
    assert.deepEqual(
      loaded.state.profiles.ester.progress,
      base.profiles.ester.progress,
      name,
    );
    assert.deepEqual(loaded.state.profiles.sam, unchangedProfile, name);
  }
});

test("malformed state recovers without crashing", async () => {
  const { createInitialState, createStore } = await loadStorage();
  const valid = completeVersionFourState();
  const validProfile = valid.profiles.ester;
  const validTrack = validProfile.progress["a2-boat"].meaning;
  const validWordProgress = validProfile.progress["a2-boat"];

  const invalidStates: ReadonlyArray<readonly [string, unknown]> = [
    ["null", null],
    ["array", []],
    ["number", 1],
    ["string", "state"],
    ["boolean", true],
    ["wrong version", { ...valid, version: 5 }],
    ["missing version", { activeProfileId: null, profiles: {} }],
    ["null profiles", { ...valid, profiles: null }],
    ["array profiles", { ...valid, profiles: [] }],
    ["primitive profiles", { ...valid, profiles: "profiles" }],
    [
      "too many profiles",
      {
        ...valid,
        activeProfileId: "a",
        profiles: Object.fromEntries(
          ["a", "b", "c", "d"].map((id) => [
            id,
            { ...validProfile, id, progress: {} },
          ]),
        ),
      },
    ],
    ["empty active profile", { ...valid, activeProfileId: "" }],
    ["non-string active profile", { ...valid, activeProfileId: 1 }],
    ["missing active profile", { ...valid, activeProfileId: "missing" }],
    ["inherited active profile", { ...valid, activeProfileId: "toString", profiles: {} }],
    ["empty profile key", { ...valid, activeProfileId: null, profiles: { "": { ...validProfile, id: "" } } }],
    ["null profile", { ...valid, profiles: { ester: null } }],
    ["array profile", { ...valid, profiles: { ester: [] } }],
    ["profile id mismatch", { ...valid, profiles: { ester: { ...validProfile, id: "other" } } }],
    ["empty profile id", { ...valid, profiles: { ester: { ...validProfile, id: "" } } }],
    ["empty profile name", { ...valid, profiles: { ester: { ...validProfile, name: "" } } }],
    ["blank profile name", { ...valid, profiles: { ester: { ...validProfile, name: "   " } } }],
    ["non-canonical profile name", { ...valid, profiles: { ester: { ...validProfile, name: " Ester " } } }],
    [
      "blank profile key and id",
      {
        ...valid,
        activeProfileId: null,
        profiles: { "   ": { ...validProfile, id: "   " } },
      },
    ],
    [
      "non-canonical active profile key and id",
      {
        ...valid,
        activeProfileId: " ester ",
        profiles: { " ester ": { ...validProfile, id: " ester " } },
      },
    ],
    ["empty profile avatar", { ...valid, profiles: { ester: { ...validProfile, avatar: "" } } }],
    ["blank profile avatar", { ...valid, profiles: { ester: { ...validProfile, avatar: "   " } } }],
    ["non-canonical profile avatar", { ...valid, profiles: { ester: { ...validProfile, avatar: " sun " } } }],
    ["empty profile createdAt", { ...valid, profiles: { ester: { ...validProfile, createdAt: "" } } }],
    ["invalid profile createdAt", { ...valid, profiles: { ester: { ...validProfile, createdAt: "not-a-date" } } }],
    ["impossible profile createdAt", { ...valid, profiles: { ester: { ...validProfile, createdAt: "2026-02-30T12:00:00Z" } } }],
    ["missing diagnostics", { ...valid, profiles: { ester: { ...validProfile, diagnostics: undefined } } }],
    ["array diagnostics", { ...valid, profiles: { ester: { ...validProfile, diagnostics: [] } } }],
    ["missing meaning diagnostic", { ...valid, profiles: { ester: { ...validProfile, diagnostics: { phonics: null } } } }],
    ["fractional meaning score", { ...valid, profiles: { ester: { ...validProfile, diagnostics: { ...validProfile.diagnostics, meaning: { score: 1.5, supportLevel: "support" } } } } }],
    ["meaning score out of range", { ...valid, profiles: { ester: { ...validProfile, diagnostics: { ...validProfile.diagnostics, meaning: { score: 7, supportLevel: "challenge" } } } } }],
    ["phonics score out of range", { ...valid, profiles: { ester: { ...validProfile, diagnostics: { ...validProfile.diagnostics, phonics: { score: 5, supportLevel: "challenge" } } } } }],
    ["diagnostic support mismatch", { ...valid, profiles: { ester: { ...validProfile, diagnostics: { ...validProfile.diagnostics, meaning: { score: 0, supportLevel: "standard" } } } } }],
    ["invalid diagnostic support", { ...valid, profiles: { ester: { ...validProfile, diagnostics: { ...validProfile.diagnostics, meaning: { score: 0, supportLevel: "expert" } } } } }],
    ["array progress", { ...valid, profiles: { ester: { ...validProfile, progress: [] } } }],
    ["empty word id", { ...valid, profiles: { ester: { ...validProfile, progress: { "": validWordProgress } } } }],
    ["blank word id", { ...valid, profiles: { ester: { ...validProfile, progress: { "   ": validWordProgress } } } }],
    ["non-canonical word id", { ...valid, profiles: { ester: { ...validProfile, progress: { " boat ": validWordProgress } } } }],
    ["null word progress", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": null } } } }],
    ["missing track", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { meaning: validTrack, listening: validTrack, phonics: validTrack } } } } }],
    ["array track", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { ...validWordProgress, meaning: [] } } } } }],
    ["mastery below range", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { ...validWordProgress, meaning: { ...validTrack, mastery: -1 } } } } } }],
    ["mastery above range", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { ...validWordProgress, meaning: { ...validTrack, mastery: 4 } } } } } }],
    ["fractional mastery", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { ...validWordProgress, meaning: { ...validTrack, mastery: 1.5 } } } } } }],
    ["negative attempts", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { ...validWordProgress, meaning: { ...validTrack, attempts: -1 } } } } } }],
    ["fractional attempts", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { ...validWordProgress, meaning: { ...validTrack, attempts: 1.5 } } } } } }],
    ["unsafe attempts", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { ...validWordProgress, meaning: { ...validTrack, attempts: 2 ** 53 } } } } } }],
    ["invalid review format", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { ...validWordProgress, meaning: { ...validTrack, nextReviewAt: "2026-7-12" } } } } } }],
    ["impossible review date", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { ...validWordProgress, meaning: { ...validTrack, nextReviewAt: "2026-02-30" } } } } } }],
    ["timestamp review date", { ...valid, profiles: { ester: { ...validProfile, progress: { "a2-boat": { ...validWordProgress, meaning: { ...validTrack, nextReviewAt: NOW } } } } } }],
  ];

  const malformedJsonStore = createStore(
    memoryStorage({ [DEFAULT_KEY]: "{" }),
  );
  assert.deepEqual(malformedJsonStore.load(), {
    state: createInitialState(),
    recovered: true,
  });

  for (const [name, value] of invalidStates) {
    const store = createStore(
      memoryStorage({ [DEFAULT_KEY]: JSON.stringify(value) }),
    );
    const firstLoad = store.load();
    const secondLoad = store.load();
    assert.deepEqual(
      firstLoad,
      { state: createInitialState(), recovered: true },
      name,
    );
    assert.deepEqual(secondLoad, firstLoad, name);
    assert.notStrictEqual(firstLoad, secondLoad, name);
    assert.notStrictEqual(firstLoad.state, secondLoad.state, name);
  }

  const absentStore = createStore(memoryStorage());
  const firstAbsentLoad = absentStore.load();
  const secondAbsentLoad = absentStore.load();
  assert.deepEqual(firstAbsentLoad, {
    state: createInitialState(),
    recovered: false,
  });
  assert.notStrictEqual(firstAbsentLoad.state, secondAbsentLoad.state);

  const throwingStore = createStore({
    getItem(): string | null {
      throw new Error("READ_FAILED");
    },
    setItem(): void {},
    removeItem(): void {},
  });
  const firstThrowingLoad = throwingStore.load();
  const secondThrowingLoad = throwingStore.load();
  assert.deepEqual(firstThrowingLoad, {
    state: createInitialState(),
    recovered: true,
  });
  assert.notStrictEqual(firstThrowingLoad.state, secondThrowingLoad.state);

  const extraFields = {
    ...valid,
    ignored: true,
    profiles: {
      ester: {
        ...validProfile,
        ignored: "allowed",
        diagnostics: { ...validProfile.diagnostics, ignored: true },
      },
    },
  };
  assert.deepEqual(
    createStore(
      memoryStorage({ [DEFAULT_KEY]: JSON.stringify(extraFields) }),
    ).load(),
    { state: extraFields, recovered: false },
  );

  const internalSpaceState = {
    ...valid,
    profiles: {
      ester: { ...validProfile, name: "Mary Jane" },
    },
  };
  assert.deepEqual(
    createStore(
      memoryStorage({ [DEFAULT_KEY]: JSON.stringify(internalSpaceState) }),
    ).load(),
    { state: internalSpaceState, recovered: false },
  );

  const maximumSafeAttempts = {
    ...valid,
    profiles: {
      ester: {
        ...validProfile,
        progress: {
          "a2-boat": {
            ...validWordProgress,
            meaning: {
              ...validTrack,
              attempts: Number.MAX_SAFE_INTEGER,
            },
          },
        },
      },
    },
  };
  assert.deepEqual(
    createStore(
      memoryStorage({ [DEFAULT_KEY]: JSON.stringify(maximumSafeAttempts) }),
    ).load(),
    { state: maximumSafeAttempts, recovered: false },
  );

  const prototypeProfiles = Object.create(null) as Record<string, unknown>;
  prototypeProfiles.__proto__ = { ...validProfile, id: "__proto__" };
  const prototypeState = {
    ...valid,
    activeProfileId: "__proto__",
    profiles: prototypeProfiles,
  };
  const prototypeLoad = createStore(
    memoryStorage({ [DEFAULT_KEY]: JSON.stringify(prototypeState) }),
  ).load();
  assert.equal(prototypeLoad.recovered, false);
  assert.equal(prototypeLoad.state.activeProfileId, "__proto__");
  assert.equal(Object.hasOwn(prototypeLoad.state.profiles, "__proto__"), true);
  assert.equal(Object.hasOwn(Object.prototype, "ester"), false);
});

import assert from "node:assert/strict";
import test from "node:test";
import { LEVELS } from "../lib/content/levels";
import {
  continuePlacement,
  landingDestination,
  preparePlacement,
  reconcilePlacementSessions,
} from "../lib/learning/placement-flow";
import {
  advancePlacement,
  startPlacement,
  type PlacementSession,
  type PlacementSummary,
} from "../lib/learning/placement";
import {
  addProfile,
  awardCrown,
  createInitialState,
  recordAnswer,
  setPlacementSession,
  setPlacementSummary,
  type LearningState,
} from "../lib/learning/progress";

const CREATED_AT = "2026-07-12T12:00:00Z";
const COMPLETED_AT = "2026-07-12T13:00:00Z";
const SUMMARY: PlacementSummary = {
  version: 5,
  totalScore: 61,
  bandScores: [12, 10, 13, 15, 11],
  blockScores: [16, 16, 15, 14],
  recommendedBandId: 4,
  recommendedLevelId: 37,
  completedAt: "2026-07-11T13:00:00Z",
};

function addChild(state: LearningState, id: string): LearningState {
  return addProfile(
    state,
    { id, name: id.toUpperCase(), avatar: "🌟" },
    CREATED_AT,
  );
}

function sessionAt(
  index: number,
  answers: readonly boolean[],
): PlacementSession {
  let session = startPlacement(LEVELS);
  for (const correct of answers) {
    const advanced = advancePlacement(session, correct);
    if (advanced.done) throw new Error("TEST_SESSION_COMPLETED");
    session = advanced.session;
  }
  assert.equal(session.index, index);
  return session;
}

test("landing destination keeps every active profile on the feature home", () => {
  const empty = createInitialState();
  assert.equal(landingDestination(empty), "profiles");

  const fresh = addChild(empty, "fresh");
  assert.equal(landingDestination(fresh), "home");

  const withDraft = setPlacementSession(
    fresh,
    "fresh",
    sessionAt(1, [true]),
  );
  assert.equal(landingDestination(withDraft), "home");

  const withSummary = setPlacementSummary(fresh, "fresh", SUMMARY);
  assert.equal(landingDestination(withSummary), "home");
});

test("reconcile keeps compatible drafts and clears only incompatible drafts", () => {
  let state = addChild(createInitialState(), "compatible");
  state = recordAnswer(state, {
    profileId: "compatible",
    wordId: LEVELS[0]!.wordIds[0]!,
    track: "meaning",
    correct: true,
    answeredAt: CREATED_AT,
  });
  state = setPlacementSummary(state, "compatible", SUMMARY);
  state = awardCrown(state, "compatible", 1);
  const compatibleDraft = sessionAt(2, [true, false]);
  state = setPlacementSession(state, "compatible", compatibleDraft);

  state = addChild(state, "outdated");
  state = recordAnswer(state, {
    profileId: "outdated",
    wordId: LEVELS[0]!.wordIds[1]!,
    track: "meaning",
    correct: false,
    answeredAt: CREATED_AT,
  });
  state = setPlacementSummary(state, "outdated", SUMMARY);
  state = awardCrown(state, "outdated", 1);
  const outdatedDraft: PlacementSession = {
    version: 5,
    wordIds: Array.from(
      { length: 80 },
      (_, index) => `old-word-${index + 1}`,
    ),
    index: 2,
    bandScores: [1, 0, 0, 0, 0],
    blockScores: [1, 0, 0, 0],
  };
  state = setPlacementSession(state, "outdated", outdatedDraft);

  const compatibleBefore = state.profiles.compatible!;
  const outdatedBefore = state.profiles.outdated!;
  const reconciled = reconcilePlacementSessions(state, LEVELS);

  assert.notStrictEqual(reconciled, state);
  assert.strictEqual(reconciled.profiles.compatible, compatibleBefore);
  assert.deepEqual(
    reconciled.profiles.compatible?.placementSession,
    compatibleDraft,
  );
  assert.equal(reconciled.profiles.outdated?.placementSession, null);
  assert.strictEqual(
    reconciled.profiles.outdated?.placement,
    outdatedBefore.placement,
  );
  assert.strictEqual(
    reconciled.profiles.outdated?.crowns,
    outdatedBefore.crowns,
  );
  assert.strictEqual(
    reconciled.profiles.outdated?.progress,
    outdatedBefore.progress,
  );
  assert.equal(reconciled.activeProfileId, state.activeProfileId);
  assert.strictEqual(
    reconcilePlacementSessions(reconciled, LEVELS),
    reconciled,
  );
});

test("prepare creates, resumes, and restarts placement without erasing results", () => {
  const fresh = addChild(createInitialState(), "ester");
  const freshSnapshot = structuredClone(fresh);
  const created = preparePlacement(fresh, "ester", LEVELS, false);

  assert.notStrictEqual(created.state, fresh);
  assert.deepEqual(fresh, freshSnapshot);
  assert.equal(created.session.index, 0);
  assert.strictEqual(
    created.state.profiles.ester?.placementSession,
    created.session,
  );

  const resumed = preparePlacement(
    created.state,
    "ester",
    LEVELS,
    false,
  );
  assert.strictEqual(resumed.state, created.state);
  assert.strictEqual(resumed.session, created.session);

  let completed = setPlacementSummary(created.state, "ester", SUMMARY);
  completed = recordAnswer(completed, {
    profileId: "ester",
    wordId: LEVELS[0]!.wordIds[0]!,
    track: "meaning",
    correct: true,
    answeredAt: CREATED_AT,
  });
  completed = awardCrown(completed, "ester", 1);
  completed = setPlacementSession(
    completed,
    "ester",
    sessionAt(12, Array.from({ length: 12 }, () => true)),
  );
  const completedBefore = completed.profiles.ester!;
  const restarted = preparePlacement(
    completed,
    "ester",
    LEVELS,
    true,
  );

  assert.equal(restarted.session.index, 0);
  assert.strictEqual(
    restarted.state.profiles.ester?.placement,
    completedBefore.placement,
  );
  assert.strictEqual(
    restarted.state.profiles.ester?.crowns,
    completedBefore.crowns,
  );
  assert.strictEqual(
    restarted.state.profiles.ester?.progress,
    completedBefore.progress,
  );
  assert.equal(completed.profiles.ester?.placementSession?.index, 12);
});

test("continue persists each advance and atomically completes all eighty questions", () => {
  const fresh = addChild(createInitialState(), "ester");
  const prepared = preparePlacement(fresh, "ester", LEVELS, false);
  const beforeContinue = structuredClone(prepared.state);
  let state = prepared.state;
  let session = prepared.session;

  for (const correct of [true, false, true]) {
    const advanced = continuePlacement(
      state,
      "ester",
      session,
      correct,
      COMPLETED_AT,
    );
    if (advanced.done) assert.fail("placement completed too early");
    state = advanced.state;
    session = advanced.session;
  }

  assert.deepEqual(prepared.state, beforeContinue);
  assert.equal(session.index, 3);
  assert.deepEqual(session.bandScores, [1, 1, 0, 0, 0]);
  assert.deepEqual(session.blockScores, [2, 0, 0, 0]);
  assert.strictEqual(state.profiles.ester?.placementSession, session);

  while (session.index < 79) {
    const advanced = continuePlacement(
      state,
      "ester",
      session,
      false,
      COMPLETED_AT,
    );
    if (advanced.done) assert.fail("placement completed before question 80");
    state = advanced.state;
    session = advanced.session;
  }

  const completed = continuePlacement(
    state,
    "ester",
    session,
    false,
    COMPLETED_AT,
  );
  if (!completed.done) assert.fail("placement did not complete");
  assert.equal(completed.summary.totalScore, 2);
  assert.deepEqual(completed.summary.bandScores, [1, 1, 0, 0, 0]);
  assert.deepEqual(completed.summary.blockScores, [2, 0, 0, 0]);
  assert.equal(completed.summary.version, 5);
  assert.equal(completed.summary.recommendedBandId, 1);
  assert.equal(completed.summary.recommendedLevelId, 1);
  assert.equal(completed.summary.completedAt, COMPLETED_AT);
  assert.deepEqual(
    completed.state.profiles.ester?.placement,
    completed.summary,
  );
  assert.equal(completed.state.profiles.ester?.placementSession, null);

  const withOtherProfile = addChild(prepared.state, "other");
  const otherPrepared = preparePlacement(
    withOtherProfile,
    "other",
    LEVELS,
    false,
  );
  assert.deepEqual(otherPrepared.session, prepared.session);
  assert.notStrictEqual(otherPrepared.session, prepared.session);
  assert.throws(
    () =>
      continuePlacement(
        otherPrepared.state,
        "other",
        prepared.session,
        true,
        COMPLETED_AT,
      ),
    (error: unknown) =>
      error instanceof Error &&
      error.message === "PLACEMENT_SESSION_MISMATCH:other",
  );
});

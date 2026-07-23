import type { LevelDefinition } from "../content/levels";
import {
  advancePlacement,
  buildPlacementWordIds,
  isPlacementSessionCompatible,
  startPlacement,
  type PlacementSession,
  type PlacementSummary,
} from "./placement";
import {
  setPlacementSession,
  setPlacementSummary,
  type ChildProfile,
  type LearningState,
} from "./progress";

export type LandingDestination = "profiles" | "home";

export type PreparedPlacement = Readonly<{
  state: LearningState;
  session: PlacementSession;
}>;

export type ContinuedPlacement =
  | Readonly<{
      done: false;
      state: LearningState;
      session: PlacementSession;
    }>
  | Readonly<{
      done: true;
      state: LearningState;
      summary: PlacementSummary;
    }>;

export function landingDestination(
  state: LearningState,
): LandingDestination {
  const profileId = state.activeProfileId;
  return profileId && Object.hasOwn(state.profiles, profileId)
    ? "home"
    : "profiles";
}

export function reconcilePlacementSessions(
  state: LearningState,
  levels: readonly LevelDefinition[],
): LearningState {
  const expectedWordIds = buildPlacementWordIds(levels);
  let next = state;
  for (const profile of Object.values(state.profiles)) {
    if (
      profile.placementSession &&
      !isPlacementSessionCompatible(
        profile.placementSession,
        expectedWordIds,
      )
    ) {
      next = setPlacementSession(next, profile.id, null);
    }
  }
  return next;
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

export function preparePlacement(
  state: LearningState,
  profileId: string,
  levels: readonly LevelDefinition[],
  restart: boolean,
): PreparedPlacement {
  const profile = requireProfile(state, profileId);
  const expectedWordIds = buildPlacementWordIds(levels);
  if (
    !restart &&
    profile.placementSession &&
    isPlacementSessionCompatible(
      profile.placementSession,
      expectedWordIds,
    )
  ) {
    return { state, session: profile.placementSession };
  }

  const next = setPlacementSession(
    state,
    profileId,
    startPlacement(levels),
  );
  const session = requireProfile(next, profileId).placementSession;
  if (!session) throw new Error(`PLACEMENT_SESSION_MISSING:${profileId}`);
  return { state: next, session };
}

export function continuePlacement(
  state: LearningState,
  profileId: string,
  session: PlacementSession,
  correct: boolean,
  completedAt: string,
): ContinuedPlacement {
  const profile = requireProfile(state, profileId);
  if (profile.placementSession !== session) {
    throw new Error(`PLACEMENT_SESSION_MISMATCH:${profileId}`);
  }

  const advanced = advancePlacement(session, correct);
  if (!advanced.done) {
    const next = setPlacementSession(
      state,
      profileId,
      advanced.session,
    );
    const nextSession = requireProfile(next, profileId).placementSession;
    if (!nextSession) {
      throw new Error(`PLACEMENT_SESSION_MISSING:${profileId}`);
    }
    return { done: false, state: next, session: nextSession };
  }

  const summary: PlacementSummary = {
    version: 5,
    totalScore: advanced.bandScores.reduce(
      (sum, score) => sum + score,
      0,
    ),
    bandScores: advanced.bandScores,
    blockScores: advanced.blockScores,
    recommendedBandId: advanced.recommendedBandId,
    recommendedLevelId: advanced.recommendedLevelId,
    completedAt,
  };
  const next = setPlacementSummary(state, profileId, summary);
  const storedSummary = requireProfile(next, profileId).placement;
  if (!storedSummary || storedSummary.version !== 5) {
    throw new Error(`PLACEMENT_SUMMARY_MISSING:${profileId}`);
  }
  return { done: true, state: next, summary: storedSummary };
}

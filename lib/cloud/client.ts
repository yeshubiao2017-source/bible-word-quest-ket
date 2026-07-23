import type { ChildProfile } from "../learning/progress";
import {
  isLeaderboardPayload,
  type LeaderboardPayload,
} from "./leaderboard";
import {
  MAX_EVENTS_PER_SYNC,
  isAnswerEvent,
  isCanonicalString,
  isRecoveryCode,
  type AnswerEvent,
} from "./protocol";

export type CloudExportPayload = Readonly<{
  profile: ChildProfile;
  events: readonly AnswerEvent[];
}>;

type FetchLike = typeof fetch;

async function parseResponse<T>(response: Response): Promise<T> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    throw new Error("CLOUD_RESPONSE_INVALID");
  }
  if (!response.ok) {
    const message =
      typeof body === "object" && body !== null && "error" in body
        ? String((body as { error?: unknown }).error)
        : "CLOUD_REQUEST_FAILED";
    throw new Error(message);
  }
  return body as T;
}

function validProfile(profile: ChildProfile): boolean {
  return (
    typeof profile.id === "string" &&
    profile.id.length > 0 &&
    profile.name.length <= 24 &&
    profile.avatar.length <= 160
  );
}

export async function syncCloudProfile(
  fetcher: FetchLike,
  profile: ChildProfile,
  recoveryCode: string,
  events: readonly AnswerEvent[],
): Promise<readonly string[]> {
  if (
    !validProfile(profile) ||
    !isRecoveryCode(recoveryCode) ||
    events.length > MAX_EVENTS_PER_SYNC ||
    !events.every(isAnswerEvent)
  ) {
    throw new Error("INVALID_CLOUD_SYNC");
  }
  const response = await fetcher("/api/cloud/sync", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ profile, recoveryCode, events }),
  });
  const body = await parseResponse<{ acceptedEventIds?: unknown }>(response);
  if (!Array.isArray(body.acceptedEventIds) || !body.acceptedEventIds.every((id) => typeof id === "string")) {
    throw new Error("CLOUD_RESPONSE_INVALID");
  }
  return body.acceptedEventIds;
}

export async function syncCloudProfileBatches(
  fetcher: FetchLike,
  profile: ChildProfile,
  recoveryCode: string,
  events: readonly AnswerEvent[],
): Promise<readonly string[]> {
  if (
    !validProfile(profile) ||
    !isRecoveryCode(recoveryCode) ||
    !events.every(isAnswerEvent)
  ) {
    throw new Error("INVALID_CLOUD_SYNC");
  }
  const batches =
    events.length === 0
      ? [events]
      : Array.from(
          { length: Math.ceil(events.length / MAX_EVENTS_PER_SYNC) },
          (_, index) =>
            events.slice(
              index * MAX_EVENTS_PER_SYNC,
              (index + 1) * MAX_EVENTS_PER_SYNC,
            ),
        );
  const acceptedEventIds: string[] = [];
  for (const batch of batches) {
    acceptedEventIds.push(
      ...(await syncCloudProfile(fetcher, profile, recoveryCode, batch)),
    );
  }
  return acceptedEventIds;
}

export async function recoverCloudProfile(
  fetcher: FetchLike,
  recoveryCode: string,
): Promise<ChildProfile> {
  if (!isRecoveryCode(recoveryCode)) throw new Error("INVALID_RECOVERY_CODE");
  const response = await fetcher("/api/cloud/recover", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ recoveryCode }),
  });
  const body = await parseResponse<{ profile?: unknown }>(response);
  if (!body.profile || !validProfile(body.profile as ChildProfile)) {
    throw new Error("CLOUD_RESPONSE_INVALID");
  }
  return body.profile as ChildProfile;
}

export async function exportCloudProfile(
  fetcher: FetchLike,
  profileId: string,
  recoveryCode: string,
): Promise<CloudExportPayload> {
  if (!profileId || !isRecoveryCode(recoveryCode)) throw new Error("INVALID_CLOUD_EXPORT");
  const response = await fetcher("/api/cloud/export", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ profileId, recoveryCode }),
  });
  const body = await parseResponse<{ profile?: unknown; events?: unknown }>(response);
  if (
    !body.profile ||
    !validProfile(body.profile as ChildProfile) ||
    !Array.isArray(body.events) ||
    !body.events.every(isAnswerEvent)
  ) {
    throw new Error("CLOUD_RESPONSE_INVALID");
  }
  return { profile: body.profile as ChildProfile, events: body.events };
}

export async function deleteCloudProfile(
  fetcher: FetchLike,
  profileId: string,
  recoveryCode: string,
): Promise<void> {
  if (!isCanonicalString(profileId, 160) || !isRecoveryCode(recoveryCode)) {
    throw new Error("INVALID_CLOUD_DELETE");
  }
  const response = await fetcher("/api/cloud/delete", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ profileId, recoveryCode }),
  });
  const body = await parseResponse<{ deleted?: unknown }>(response);
  if (body.deleted !== true) throw new Error("CLOUD_RESPONSE_INVALID");
}

export async function fetchLeaderboard(
  fetcher: FetchLike,
): Promise<LeaderboardPayload> {
  const response = await fetcher("/api/cloud/leaderboard", {
    method: "GET",
    headers: { accept: "application/json" },
  });
  const body: unknown = await parseResponse(response);
  if (!isLeaderboardPayload(body)) throw new Error("CLOUD_RESPONSE_INVALID");
  return body;
}

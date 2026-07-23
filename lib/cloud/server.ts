import type { ChildProfile } from "../learning/progress";
import { leaderboardAvatarId } from "./avatars";
import {
  LEADERBOARD_LIMIT,
  anonymousAliasFor,
  isLeaderboardEntry,
  leaderboardStatsFor,
  type LeaderboardEntry,
} from "./leaderboard";
import {
  MAX_EVENTS_PER_SYNC,
  isAnswerEvent,
  isCanonicalString,
  isRecoveryCode,
  type AnswerEvent,
} from "./protocol";

type D1Result<T> = Readonly<{ results?: readonly T[] }>;

export interface D1PreparedStatementLike {
  bind(...values: readonly unknown[]): D1PreparedStatementLike;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch(statements: readonly D1PreparedStatementLike[]): Promise<unknown>;
}

export type CloudWorkerEnv = Readonly<{ DB?: D1DatabaseLike }>;

type CloudProfileRow = Readonly<{
  id: string;
  recovery_code_hash: string;
  snapshot_json: string;
  anonymous_alias: string | null;
}>;

type LeaderboardRow = Readonly<{
  anonymous_alias: string;
  avatar: string;
  highest_level: number;
  mastered_words: number;
}>;

type EventRow = Readonly<{
  id: string;
  profile_id: string;
  card_id: string;
  question_id: string;
  target_word: string;
  track: AnswerEvent["track"];
  mode: AnswerEvent["mode"];
  correct: number;
  answered_at: string;
}>;

const MAX_REQUEST_BYTES = 900_000;
const MAX_SNAPSHOT_BYTES = 800_000;
function response(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function error(message: string, status: number): Response {
  return response({ error: message }, status);
}

function methodNotAllowed(allow: "GET" | "POST"): Response {
  return new Response(null, { status: 405, headers: { allow } });
}

async function requestBody(request: Request): Promise<unknown> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > MAX_REQUEST_BYTES) {
    throw new Error("REQUEST_TOO_LARGE");
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_REQUEST_BYTES) {
    throw new Error("REQUEST_TOO_LARGE");
  }
  return JSON.parse(text) as unknown;
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function isCloudProfileSnapshot(value: unknown): value is ChildProfile {
  const profile = record(value);
  if (!profile) return false;
  const name = profile.name;
  const avatar = profile.avatar;
  const id = profile.id;
  const createdAt = profile.createdAt;
  const progress = profile.progress;
  return (
    isCanonicalString(id, 160) &&
    isCanonicalString(name, 24) &&
    isCanonicalString(avatar, 160) &&
    typeof createdAt === "string" &&
    Number.isFinite(Date.parse(createdAt)) &&
    typeof progress === "object" &&
    progress !== null &&
    !Array.isArray(progress) &&
    new TextEncoder().encode(JSON.stringify(profile)).byteLength <= MAX_SNAPSHOT_BYTES
  );
}

async function hashRecoveryCode(recoveryCode: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(recoveryCode),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function now(): string {
  return new Date().toISOString();
}

function eventFromRow(row: EventRow): AnswerEvent {
  return {
    id: row.id,
    profileId: row.profile_id,
    cardId: row.card_id,
    questionId: row.question_id,
    targetWord: row.target_word,
    track: row.track,
    mode: row.mode,
    correct: row.correct === 1,
    answeredAt: row.answered_at,
  };
}

async function requireProfile(
  db: D1DatabaseLike,
  profileId: string,
  recoveryCode: string,
): Promise<CloudProfileRow | Response> {
  if (!isCanonicalString(profileId, 160) || !isRecoveryCode(recoveryCode)) {
    return error("INVALID_RECOVERY_CODE", 400);
  }
  const row = await db
    .prepare(
      "SELECT id, recovery_code_hash, snapshot_json, anonymous_alias FROM cloud_profiles WHERE id = ?",
    )
    .bind(profileId)
    .first<CloudProfileRow>();
  if (!row) return error("PROFILE_NOT_FOUND", 404);
  const hash = await hashRecoveryCode(recoveryCode);
  if (row.recovery_code_hash !== hash) return error("RECOVERY_CODE_REJECTED", 403);
  return row;
}

async function sync(request: Request, db: D1DatabaseLike): Promise<Response> {
  const payload = record(await requestBody(request));
  const profile = payload?.profile;
  const recoveryCode = payload?.recoveryCode;
  const events = payload?.events;
  if (
    !isCloudProfileSnapshot(profile) ||
    !isRecoveryCode(recoveryCode) ||
    !Array.isArray(events) ||
    events.length > MAX_EVENTS_PER_SYNC ||
    !events.every(isAnswerEvent) ||
    !events.every((event) => event.profileId === profile.id)
  ) {
    return error("INVALID_CLOUD_SYNC", 400);
  }

  const timestamp = now();
  const snapshotJson = JSON.stringify(profile);
  const recoveryCodeHash = await hashRecoveryCode(recoveryCode);
  const leaderboardStats = leaderboardStatsFor(profile);
  const previous = await db
    .prepare(
      "SELECT id, recovery_code_hash, snapshot_json, anonymous_alias FROM cloud_profiles WHERE id = ?",
    )
    .bind(profile.id)
    .first<CloudProfileRow>();

  if (previous && previous.recovery_code_hash !== recoveryCodeHash) {
    return error("RECOVERY_CODE_REJECTED", 403);
  }
  const anonymousAlias =
    previous?.anonymous_alias ??
    (await anonymousAliasFor(profile.id, recoveryCodeHash));

  const statements: D1PreparedStatementLike[] = [
    previous
      ? db
          .prepare(
            "UPDATE cloud_profiles SET display_name = ?, avatar = ?, snapshot_json = ?, anonymous_alias = ?, leaderboard_eligible = ?, highest_level = ?, mastered_words = ?, updated_at = ? WHERE id = ?",
          )
          .bind(
            profile.name,
            profile.avatar,
            snapshotJson,
            anonymousAlias,
            leaderboardStats.eligible ? 1 : 0,
            leaderboardStats.highestLevel,
            leaderboardStats.masteredWords,
            timestamp,
            profile.id,
          )
      : db
          .prepare(
            "INSERT INTO cloud_profiles (id, recovery_code_hash, display_name, avatar, snapshot_json, anonymous_alias, leaderboard_eligible, highest_level, mastered_words, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          )
          .bind(
            profile.id,
            recoveryCodeHash,
            profile.name,
            profile.avatar,
            snapshotJson,
            anonymousAlias,
            leaderboardStats.eligible ? 1 : 0,
            leaderboardStats.highestLevel,
            leaderboardStats.masteredWords,
            timestamp,
            timestamp,
          ),
  ];
  for (const event of events) {
    statements.push(
      db
        .prepare(
          "INSERT INTO answer_events (id, profile_id, card_id, question_id, target_word, track, mode, correct, answered_at, received_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
        )
        .bind(
          event.id,
          event.profileId,
          event.cardId,
          event.questionId,
          event.targetWord,
          event.track,
          event.mode,
          event.correct ? 1 : 0,
          event.answeredAt,
          timestamp,
        ),
    );
  }
  await db.batch(statements);
  return response({ acceptedEventIds: events.map((event) => event.id) });
}

async function recover(request: Request, db: D1DatabaseLike): Promise<Response> {
  const payload = record(await requestBody(request));
  const recoveryCode = payload?.recoveryCode;
  if (!isRecoveryCode(recoveryCode)) return error("INVALID_RECOVERY_CODE", 400);
  const hash = await hashRecoveryCode(recoveryCode);
  const row = await db
    .prepare(
      "SELECT id, recovery_code_hash, snapshot_json, anonymous_alias FROM cloud_profiles WHERE recovery_code_hash = ?",
    )
    .bind(hash)
    .first<CloudProfileRow>();
  if (!row) return error("PROFILE_NOT_FOUND", 404);
  const profile: unknown = JSON.parse(row.snapshot_json);
  if (!isCloudProfileSnapshot(profile)) return error("CLOUD_SNAPSHOT_INVALID", 500);
  return response({ profile });
}

async function exportRecords(request: Request, db: D1DatabaseLike): Promise<Response> {
  const payload = record(await requestBody(request));
  const profileId = payload?.profileId;
  const recoveryCode = payload?.recoveryCode;
  if (!isCanonicalString(profileId, 160) || !isRecoveryCode(recoveryCode)) {
    return error("INVALID_CLOUD_EXPORT", 400);
  }
  const profileRow = await requireProfile(db, profileId, recoveryCode);
  if (profileRow instanceof Response) return profileRow;
  const profile: unknown = JSON.parse(profileRow.snapshot_json);
  if (!isCloudProfileSnapshot(profile)) return error("CLOUD_SNAPSHOT_INVALID", 500);
  const result = await db
    .prepare(
      "SELECT id, profile_id, card_id, question_id, target_word, track, mode, correct, answered_at FROM answer_events WHERE profile_id = ? ORDER BY answered_at ASC, id ASC",
    )
    .bind(profileId)
    .run<EventRow>();
  return response({ profile, events: (result.results ?? []).map(eventFromRow) });
}

async function deleteProfile(request: Request, db: D1DatabaseLike): Promise<Response> {
  const payload = record(await requestBody(request));
  const profileId = payload?.profileId;
  const recoveryCode = payload?.recoveryCode;
  if (!isCanonicalString(profileId, 160) || !isRecoveryCode(recoveryCode)) {
    return error("INVALID_CLOUD_DELETE", 400);
  }
  const profileRow = await requireProfile(db, profileId, recoveryCode);
  if (profileRow instanceof Response) {
    return profileRow.status === 404 ? response({ deleted: true }) : profileRow;
  }
  await db.batch([
    db
      .prepare("DELETE FROM answer_events WHERE profile_id = ?")
      .bind(profileId),
    db
      .prepare("DELETE FROM cloud_profiles WHERE id = ?")
      .bind(profileId),
  ]);
  return response({ deleted: true });
}

async function leaderboard(db: D1DatabaseLike): Promise<Response> {
  const result = await db
    .prepare(
      "SELECT anonymous_alias, avatar, highest_level, mastered_words FROM cloud_profiles WHERE leaderboard_eligible = 1 AND anonymous_alias IS NOT NULL ORDER BY highest_level DESC, mastered_words DESC, anonymous_alias ASC LIMIT 20",
    )
    .run<LeaderboardRow>();
  const safeRows = (result.results ?? [])
    .map((row) => ({
      rank: 1,
      anonymousAlias: row.anonymous_alias,
      avatarId: leaderboardAvatarId(row.avatar),
      highestLevel: row.highest_level,
      masteredWords: row.mastered_words,
    }))
    .filter(isLeaderboardEntry)
    .slice(0, LEADERBOARD_LIMIT);
  const entries: LeaderboardEntry[] = safeRows.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
  return response({ entries });
}

export async function handleCloudRequest(
  request: Request,
  env?: CloudWorkerEnv,
): Promise<Response | null> {
  const pathname = new URL(request.url).pathname;
  if (!pathname.startsWith("/api/cloud/")) return null;
  const db = env?.DB;
  if (!db) return error("CLOUD_STORAGE_UNAVAILABLE", 503);
  try {
    if (pathname === "/api/cloud/leaderboard") {
      if (request.method !== "GET") return methodNotAllowed("GET");
      return await leaderboard(db);
    }
    if (request.method !== "POST") return methodNotAllowed("POST");
    if (pathname === "/api/cloud/sync") return await sync(request, db);
    if (pathname === "/api/cloud/recover") return await recover(request, db);
    if (pathname === "/api/cloud/export") return await exportRecords(request, db);
    if (pathname === "/api/cloud/delete") return await deleteProfile(request, db);
    return error("CLOUD_ROUTE_NOT_FOUND", 404);
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "CLOUD_REQUEST_FAILED";
    if (message === "REQUEST_TOO_LARGE") return error(message, 413);
    if (caught instanceof SyntaxError || message === "Unexpected end of JSON input") {
      return error("INVALID_JSON", 400);
    }
    return error("CLOUD_REQUEST_FAILED", 500);
  }
}

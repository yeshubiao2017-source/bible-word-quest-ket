import assert from "node:assert/strict";
import test from "node:test";
import { strFromU8, unzipSync } from "fflate";
import type { ChildProfile } from "../lib/learning/progress";
import {
  createAnswerCsv,
  createExportArchive,
  createWrongSummaryCsv,
  mergeEvents,
} from "../lib/cloud/export";
import {
  appendPendingEvent,
  confirmPendingEvents,
  createInitialCloudCache,
  makeRecoveryCode,
  removeCloudProfile,
  withCloudProfile,
  type AnswerEvent,
} from "../lib/cloud/protocol";
import {
  anonymousAliasFor,
  isLeaderboardPayload,
  leaderboardStatsFor,
} from "../lib/cloud/leaderboard";
import {
  deleteCloudProfile,
  fetchLeaderboard,
  syncCloudProfile,
  syncCloudProfileBatches,
} from "../lib/cloud/client";
import {
  handleCloudRequest,
  type D1DatabaseLike,
  type D1PreparedStatementLike,
} from "../lib/cloud/server";

const PROFILE = {
  id: "profile-ester",
  name: "Ester",
  avatar: "girl-ribbon",
  createdAt: "2026-07-22T12:00:00.000Z",
  diagnostics: { meaning: null, phonics: null },
  placement: null,
  priorPlacement: null,
  legacyPlacement: null,
  placementSession: null,
  unlockedThrough: 1,
  crowns: [],
  progress: {
    "a2-boat": {
      meaning: { mastery: 1, nextReviewAt: "2026-07-23", attempts: 2 },
      listening: { mastery: 0, nextReviewAt: null, attempts: 0 },
      phonics: { mastery: 0, nextReviewAt: null, attempts: 0 },
      spelling: { mastery: 0, nextReviewAt: null, attempts: 0 },
    },
  },
} as const satisfies ChildProfile;

const CORRECT_EVENT: AnswerEvent = {
  id: "event-correct",
  profileId: PROFILE.id,
  cardId: "a2-boat",
  questionId: "a2-boat::meaning",
  targetWord: "boat",
  track: "meaning",
  mode: "practice",
  correct: true,
  answeredAt: "2026-07-22T12:00:00.000Z",
};

const WRONG_EVENT: AnswerEvent = {
  ...CORRECT_EVENT,
  id: "event-wrong",
  correct: false,
  answeredAt: "2026-07-22T12:01:00.000Z",
};

test("per-profile cloud queue is idempotent and never mixes profile IDs", () => {
  const recoveryCode = makeRecoveryCode(new Uint8Array(24).fill(7));
  const otherRecoveryCode = makeRecoveryCode(new Uint8Array(24).fill(8));
  let cache = withCloudProfile(createInitialCloudCache(), PROFILE.id, recoveryCode);
  cache = withCloudProfile(cache, "profile-other", otherRecoveryCode);
  cache = appendPendingEvent(cache, CORRECT_EVENT);
  cache = appendPendingEvent(cache, CORRECT_EVENT);
  cache = appendPendingEvent(cache, WRONG_EVENT);

  assert.equal(cache.profiles[PROFILE.id]?.pendingEvents.length, 2);
  assert.throws(
    () => appendPendingEvent(cache, { ...CORRECT_EVENT, profileId: "another-profile" }),
    /CLOUD_PROFILE_NOT_FOUND/,
  );

  const confirmed = confirmPendingEvents(cache, PROFILE.id, [CORRECT_EVENT.id]);
  assert.deepEqual(
    confirmed.profiles[PROFILE.id]?.pendingEvents.map((event) => event.id),
    [WRONG_EVENT.id],
  );

  const removed = removeCloudProfile(confirmed, PROFILE.id);
  assert.equal(Object.hasOwn(removed.profiles, PROFILE.id), false);
  assert.strictEqual(
    removed.profiles["profile-other"],
    confirmed.profiles["profile-other"],
  );
  assert.equal(Object.hasOwn(confirmed.profiles, PROFILE.id), true);
  assert.throws(
    () => removeCloudProfile(confirmed, " "),
    /INVALID_CLOUD_PROFILE/,
  );
});

test("export separates correct and wrong records and packs all four promised CSV files", () => {
  const events = [CORRECT_EVENT, WRONG_EVENT];
  const correctCsv = createAnswerCsv(events, "correct");
  const wrongCsv = createAnswerCsv(events, "incorrect");
  const summaryCsv = createWrongSummaryCsv(PROFILE, events);

  assert.match(correctCsv, /event-correct/);
  assert.doesNotMatch(correctCsv, /event-wrong/);
  assert.match(wrongCsv, /event-wrong/);
  assert.doesNotMatch(wrongCsv, /event-correct/);
  assert.match(summaryCsv, /a2-boat,boat,1/);
  assert.match(summaryCsv, /,1\r\n/);

  const archive = unzipSync(createExportArchive(PROFILE, events));
  assert.deepEqual(Object.keys(archive).sort(), [
    "全部答题记录.csv",
    "答对记录.csv",
    "错题汇总.csv",
    "错题记录.csv",
  ].sort());
  assert.match(strFromU8(archive["全部答题记录.csv"]!), /event-correct/);
  assert.match(strFromU8(archive["错题记录.csv"]!), /event-wrong/);
});

test("local pending events join cloud export by event ID without duplicate rows", () => {
  const merged = mergeEvents([CORRECT_EVENT], [CORRECT_EVENT, WRONG_EVENT]);
  assert.deepEqual(merged.map((event) => event.id), [CORRECT_EVENT.id, WRONG_EVENT.id]);
});

test("cloud client splits accumulated answer events into requests of at most one hundred", async () => {
  const recoveryCode = makeRecoveryCode(new Uint8Array(24).fill(9));
  const events = Array.from({ length: 205 }, (_, index) => ({
    ...CORRECT_EVENT,
    id: `event-batch-${index + 1}`,
    answeredAt: new Date(
      Date.parse(CORRECT_EVENT.answeredAt) + index * 1000,
    ).toISOString(),
  }));
  const batchSizes: number[] = [];
  const fetcher = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as {
      events: readonly AnswerEvent[];
    };
    batchSizes.push(body.events.length);
    return Response.json({
      acceptedEventIds: body.events.map((event) => event.id),
    });
  }) as typeof fetch;

  const accepted = await syncCloudProfileBatches(
    fetcher,
    PROFILE,
    recoveryCode,
    events,
  );

  assert.deepEqual(batchSizes, [100, 100, 5]);
  assert.deepEqual(accepted, events.map((event) => event.id));
  await assert.rejects(
    () => syncCloudProfile(fetcher, PROFILE, recoveryCode, events),
    /INVALID_CLOUD_SYNC/,
  );
  assert.deepEqual(batchSizes, [100, 100, 5]);
});

class FakeD1 implements D1DatabaseLike {
  readonly profiles = new Map<string, Record<string, unknown>>();
  readonly events = new Map<string, Record<string, unknown>>();

  prepare(query: string): D1PreparedStatementLike {
    const profiles = this.profiles;
    const events = this.events;
    let values: readonly unknown[] = [];
    return {
      bind(...next: readonly unknown[]) {
        values = next;
        return this;
      },
      async first<T>() {
        if (query.includes("WHERE id = ?")) {
          return (profiles.get(String(values[0])) ?? null) as T | null;
        }
        if (query.includes("WHERE recovery_code_hash = ?")) {
          const match = [...profiles.values()].find(
            (row) => row.recovery_code_hash === values[0],
          );
          return (match ?? null) as T | null;
        }
        return null;
      },
      async run<T>() {
        if (query.startsWith("INSERT INTO cloud_profiles")) {
          const [id, recoveryCodeHash, displayName, avatar, snapshotJson, anonymousAlias, leaderboardEligible, highestLevel, masteredWords, createdAt, updatedAt] = values;
          profiles.set(String(id), {
            id: String(id),
            recovery_code_hash: String(recoveryCodeHash),
            display_name: String(displayName),
            avatar: String(avatar),
            snapshot_json: String(snapshotJson),
            anonymous_alias: String(anonymousAlias),
            leaderboard_eligible: Number(leaderboardEligible),
            highest_level: Number(highestLevel),
            mastered_words: Number(masteredWords),
            created_at: String(createdAt),
            updated_at: String(updatedAt),
          });
        } else if (query.startsWith("UPDATE cloud_profiles")) {
          const [displayName, avatar, snapshotJson, anonymousAlias, leaderboardEligible, highestLevel, masteredWords, updatedAt, id] = values;
          const previous = profiles.get(String(id));
          if (previous) {
            profiles.set(String(id), {
              ...previous,
              display_name: String(displayName),
              avatar: String(avatar),
              snapshot_json: String(snapshotJson),
              anonymous_alias: String(anonymousAlias),
              leaderboard_eligible: Number(leaderboardEligible),
              highest_level: Number(highestLevel),
              mastered_words: Number(masteredWords),
              updated_at: String(updatedAt),
            });
          }
        } else if (query.startsWith("INSERT INTO answer_events")) {
          const [id, profileId, cardId, questionId, targetWord, track, mode, correct, answeredAt, receivedAt] = values;
          if (!events.has(String(id))) {
            events.set(String(id), {
              id,
              profile_id: profileId,
              card_id: cardId,
              question_id: questionId,
              target_word: targetWord,
              track,
              mode,
              correct,
              answered_at: answeredAt,
              received_at: receivedAt,
            });
          }
        } else if (query.startsWith("DELETE FROM answer_events")) {
          const profileId = String(values[0]);
          for (const [id, event] of events) {
            if (event.profile_id === profileId) events.delete(id);
          }
        } else if (query.startsWith("DELETE FROM cloud_profiles")) {
          profiles.delete(String(values[0]));
        } else if (query.startsWith("SELECT id, profile_id")) {
          const profileId = String(values[0]);
          return {
            results: [...events.values()].filter((event) => event.profile_id === profileId),
          } as { results: readonly T[] };
        } else if (query.startsWith("SELECT anonymous_alias")) {
          const ranked = [...profiles.values()]
            .filter((row) => row.leaderboard_eligible === 1 && typeof row.anonymous_alias === "string")
            .sort((left, right) =>
              Number(right.highest_level) - Number(left.highest_level) ||
              Number(right.mastered_words) - Number(left.mastered_words) ||
              String(left.anonymous_alias).localeCompare(String(right.anonymous_alias)),
            )
            .slice(0, 20)
            .map((row) => ({
              anonymous_alias: row.anonymous_alias,
              avatar: row.avatar,
              highest_level: row.highest_level,
              mastered_words: row.mastered_words,
            }));
          return { results: ranked } as unknown as { results: readonly T[] };
        }
        return { results: [] } as { results: readonly T[] };
      },
    };
  }

  async batch(statements: readonly D1PreparedStatementLike[]): Promise<unknown> {
    return Promise.all(statements.map((statement) => statement.run()));
  }
}

test("cloud routes return 503 when the worker env or D1 binding is unavailable", async () => {
  for (const env of [undefined, {}] as const) {
    for (const pathname of ["/api/cloud/leaderboard", "/api/cloud/delete"]) {
      const result = await handleCloudRequest(
        new Request(`https://example.test${pathname}`),
        env,
      );
      assert.equal(result?.status, 503);
      assert.deepEqual(await result?.json(), {
        error: "CLOUD_STORAGE_UNAVAILABLE",
      });
    }
  }

  assert.equal(
    await handleCloudRequest(new Request("https://example.test/"), undefined),
    null,
  );
});

test("protected cloud endpoints require the per-profile recovery code and deduplicate events", async () => {
  const database = new FakeD1();
  const recoveryCode = makeRecoveryCode(new Uint8Array(24).fill(9));
  const request = (pathname: string, body: unknown) =>
    new Request(`https://example.test${pathname}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  const sync = () =>
    handleCloudRequest(
      request("/api/cloud/sync", { profile: PROFILE, recoveryCode, events: [CORRECT_EVENT, WRONG_EVENT] }),
      { DB: database },
    );
  assert.equal((await sync())?.status, 200);
  assert.equal((await sync())?.status, 200);
  assert.equal(database.events.size, 2);

  const denied = await handleCloudRequest(
    request("/api/cloud/export", { profileId: PROFILE.id, recoveryCode: makeRecoveryCode(new Uint8Array(24).fill(2)) }),
    { DB: database },
  );
  assert.equal(denied?.status, 403);

  const allowed = await handleCloudRequest(
    request("/api/cloud/export", { profileId: PROFILE.id, recoveryCode }),
    { DB: database },
  );
  assert.equal(allowed?.status, 200);
  const payload = await allowed?.json() as { events: readonly AnswerEvent[] };
  assert.deepEqual(payload.events.map((event) => event.id).sort(), [CORRECT_EVENT.id, WRONG_EVENT.id]);
});

test("protected deletion removes the exact cloud profile and its events idempotently", async () => {
  const database = new FakeD1();
  const recoveryCode = makeRecoveryCode(new Uint8Array(24).fill(9));
  const wrongRecoveryCode = makeRecoveryCode(new Uint8Array(24).fill(2));
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(new URL(String(input), "https://example.test"), init);
    const result = await handleCloudRequest(request, { DB: database });
    return result ?? Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }) as typeof fetch;

  const synced = await handleCloudRequest(
    new Request("https://example.test/api/cloud/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        profile: PROFILE,
        recoveryCode,
        events: [CORRECT_EVENT, WRONG_EVENT],
      }),
    }),
    { DB: database },
  );
  assert.equal(synced?.status, 200);
  assert.equal(database.profiles.size, 1);
  assert.equal(database.events.size, 2);

  await assert.rejects(
    deleteCloudProfile(fetcher, PROFILE.id, wrongRecoveryCode),
    /RECOVERY_CODE_REJECTED/,
  );
  assert.equal(database.profiles.size, 1);
  assert.equal(database.events.size, 2);

  await deleteCloudProfile(fetcher, PROFILE.id, recoveryCode);
  assert.equal(database.profiles.size, 0);
  assert.equal(database.events.size, 0);

  await deleteCloudProfile(fetcher, PROFILE.id, recoveryCode);
  assert.equal(database.profiles.size, 0);
  assert.equal(database.events.size, 0);
});

test("leaderboard stats are server-derived from valid crowns and known mastered cards", async () => {
  const eligibleProfile = {
    ...PROFILE,
    crowns: [3, 10, 12],
    progress: {
      ...PROFILE.progress,
      "a2-boat": {
        ...PROFILE.progress["a2-boat"],
        meaning: { mastery: 2, nextReviewAt: "2026-07-23", attempts: 2 },
      },
      "not-a-course-card": {
        ...PROFILE.progress["a2-boat"],
        meaning: { mastery: 3, nextReviewAt: "2026-07-23", attempts: 3 },
      },
    },
  } as unknown as ChildProfile;
  assert.deepEqual(leaderboardStatsFor(eligibleProfile), {
    eligible: true,
    highestLevel: 12,
    masteredWords: 1,
  });

  const recoveryHash = "9".repeat(64);
  const alias = await anonymousAliasFor(PROFILE.id, recoveryHash);
  assert.equal(alias, await anonymousAliasFor(PROFILE.id, recoveryHash));
  assert.match(alias, /^[^-]+-\d{6}$/);
  assert.doesNotMatch(alias, /profile|ester/i);
});

test("public leaderboard defaults eligible profiles in and exposes only anonymous allowlisted fields", async () => {
  const database = new FakeD1();
  const request = (pathname: string, method: "GET" | "POST", body?: unknown) =>
    new Request(`https://example.test${pathname}`, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const first = {
    ...PROFILE,
    id: "profile-first-child",
    name: "Real Child One",
    avatar: "bible-lamb",
    crowns: [10, 12],
    progress: {
      ...PROFILE.progress,
      "a2-boat": {
        ...PROFILE.progress["a2-boat"],
        meaning: { mastery: 2, nextReviewAt: "2026-07-23", attempts: 2 },
      },
    },
  } as const satisfies ChildProfile;
  const second = {
    ...PROFILE,
    id: "profile-second-child",
    name: "Real Child Two",
    avatar: "private-user-string",
    crowns: [10, 20],
    progress: {},
  } as const satisfies ChildProfile;
  const notEligible = {
    ...PROFILE,
    id: "profile-not-eligible",
    name: "Hidden Child",
    crowns: [9, 30],
  } as const satisfies ChildProfile;
  const codes = [
    makeRecoveryCode(new Uint8Array(24).fill(3)),
    makeRecoveryCode(new Uint8Array(24).fill(4)),
    makeRecoveryCode(new Uint8Array(24).fill(5)),
  ];
  for (const [index, profile] of [first, second, notEligible].entries()) {
    const synced = await handleCloudRequest(
      request("/api/cloud/sync", "POST", {
        profile,
        recoveryCode: codes[index],
        events: [],
      }),
      { DB: database },
    );
    assert.equal(synced?.status, 200);
  }

  const result = await handleCloudRequest(
    request("/api/cloud/leaderboard", "GET"),
    { DB: database },
  );
  assert.equal(result?.status, 200);
  const payload: unknown = await result?.json();
  assert.equal(isLeaderboardPayload(payload), true);
  const entries = (payload as { entries: readonly Record<string, unknown>[] }).entries;
  assert.equal(entries.length, 2);
  assert.deepEqual(entries.map((entry) => entry.highestLevel), [20, 12]);
  assert.equal(entries[0]?.avatarId, "girl-ribbon");
  assert.equal(entries[1]?.avatarId, "bible-lamb");
  assert.deepEqual(Object.keys(entries[0] ?? {}).sort(), [
    "anonymousAlias",
    "avatarId",
    "highestLevel",
    "masteredWords",
    "rank",
  ]);
  const serialized = JSON.stringify(payload);
  for (const privateValue of [
    first.id,
    second.id,
    notEligible.id,
    first.name,
    second.name,
    notEligible.name,
    ...codes,
  ]) {
    assert.doesNotMatch(serialized, new RegExp(privateValue));
  }

  const deniedMethod = await handleCloudRequest(
    request("/api/cloud/leaderboard", "POST", {}),
    { DB: database },
  );
  assert.equal(deniedMethod?.status, 405);
  assert.equal(deniedMethod?.headers.get("allow"), "GET");
});

test("leaderboard client rejects any response that adds a profile identifier", async () => {
  const unsafe = {
    entries: [{
      rank: 1,
      anonymousAlias: "勇敢小舟-000001",
      avatarId: "bible-lamb",
      highestLevel: 10,
      masteredWords: 25,
      profileId: "must-not-leak",
    }],
  };
  await assert.rejects(
    fetchLeaderboard(async () => Response.json(unsafe)),
    /CLOUD_RESPONSE_INVALID/,
  );
});

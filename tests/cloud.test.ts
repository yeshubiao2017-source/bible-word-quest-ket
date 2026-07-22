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
  withCloudProfile,
  type AnswerEvent,
} from "../lib/cloud/protocol";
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
  let cache = withCloudProfile(createInitialCloudCache(), PROFILE.id, recoveryCode);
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

class FakeD1 implements D1DatabaseLike {
  readonly profiles = new Map<string, Record<string, string>>();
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
          const [id, recoveryCodeHash, displayName, avatar, snapshotJson, createdAt, updatedAt] = values.map(String);
          profiles.set(id, {
            id,
            recovery_code_hash: recoveryCodeHash,
            display_name: displayName,
            avatar,
            snapshot_json: snapshotJson,
            created_at: createdAt,
            updated_at: updatedAt,
          });
        } else if (query.startsWith("UPDATE cloud_profiles")) {
          const [displayName, avatar, snapshotJson, updatedAt, id] = values.map(String);
          const previous = profiles.get(id);
          if (previous) {
            profiles.set(id, {
              ...previous,
              display_name: displayName,
              avatar,
              snapshot_json: snapshotJson,
              updated_at: updatedAt,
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
        } else if (query.startsWith("SELECT id, profile_id")) {
          const profileId = String(values[0]);
          return {
            results: [...events.values()].filter((event) => event.profile_id === profileId),
          } as { results: readonly T[] };
        }
        return { results: [] } as { results: readonly T[] };
      },
    };
  }

  async batch(statements: readonly D1PreparedStatementLike[]): Promise<unknown> {
    return Promise.all(statements.map((statement) => statement.run()));
  }
}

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

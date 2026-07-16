import assert from "node:assert/strict";
import test from "node:test";

const loadAutoRead = () => import("../lib/question-autoread");

type SequenceInput = Readonly<{
  sentence: string;
  targetWord: string;
  onError(): void;
}>;

type FakeRun = {
  cancelled: boolean;
  input: SequenceInput;
};

test("reader deduplicates a question and ignores an obsolete error callback", async () => {
  const { createQuestionAutoReader } = await loadAutoRead();
  const values = new Map<string, string>();
  const runs: FakeRun[] = [];
  let unavailable = 0;
  const reader = createQuestionAutoReader({
    storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
    createScope: () => "scope",
    startSequence(input: SequenceInput) {
      const run: FakeRun = { cancelled: false, input };
      runs.push(run);
      return {
        ok: true as const,
        sequence: {
          cancel() {
            run.cancelled = true;
          },
        },
      };
    },
  });
  const request = {
    presentationKey: "round:one:0:a2-boat",
    sentence: "Jesus got into the boat.",
    targetWord: "boat",
    allowVolatile: true,
    onUnavailable() {
      unavailable += 1;
    },
  };

  assert.deepEqual(reader.start(request), { started: true, persistent: true });
  assert.deepEqual(reader.start(request), { started: false, persistent: true });
  assert.equal(runs.length, 1);

  assert.deepEqual(
    reader.start({ ...request, presentationKey: "round:one:1:a2-lake" }),
    { started: true, persistent: true },
  );
  assert.equal(runs.length, 2);
  assert.equal(runs[0]?.cancelled, true);

  runs[0]?.input.onError();
  assert.equal(unavailable, 0);
  runs[1]?.input.onError();
  assert.equal(unavailable, 1);
  runs[1]?.input.onError();
  assert.equal(unavailable, 1);
});

test("reader uses volatile dedupe only when the caller permits it", async () => {
  const { createQuestionAutoReader } = await loadAutoRead();
  let starts = 0;
  const reader = createQuestionAutoReader({
    storage: {
      getItem() {
        throw new Error("SESSION_READ_FAILED");
      },
      setItem() {
        throw new Error("SESSION_WRITE_FAILED");
      },
    },
    createScope: () => "scope",
    startSequence() {
      starts += 1;
      return { ok: true as const, sequence: { cancel() {} } };
    },
  });
  const request = {
    presentationKey: "placement:scope:0:a2-boat",
    sentence: "Jesus got into the boat.",
    targetWord: "boat",
    onUnavailable() {},
  };

  assert.deepEqual(
    reader.start({ ...request, allowVolatile: false }),
    { started: false, persistent: false },
  );
  assert.equal(starts, 0);
  assert.deepEqual(
    reader.start({ ...request, allowVolatile: true }),
    { started: true, persistent: false },
  );
  assert.deepEqual(
    reader.start({ ...request, allowVolatile: true }),
    { started: false, persistent: false },
  );
  assert.equal(starts, 1);
});

test("reader degrades a synchronous unavailable sequence without retrying it", async () => {
  const { createQuestionAutoReader } = await loadAutoRead();
  const values = new Map<string, string>();
  let starts = 0;
  let unavailable = 0;
  const reader = createQuestionAutoReader({
    storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
    createScope: () => "scope",
    startSequence() {
      starts += 1;
      return { ok: false as const, reason: "AUDIO_UNAVAILABLE" as const };
    },
  });
  const request = {
    presentationKey: "round:scope:0:a2-boat",
    sentence: "Jesus got into the boat.",
    targetWord: "boat",
    allowVolatile: true,
    onUnavailable() {
      unavailable += 1;
    },
  };

  assert.deepEqual(reader.start(request), { started: false, persistent: true });
  assert.deepEqual(reader.start(request), { started: false, persistent: true });
  assert.equal(starts, 1);
  assert.equal(unavailable, 1);
});

test("reader cancels an old speech sequence before its late context end", async () => {
  const { createQuestionAutoReader } = await loadAutoRead();
  const { speakInOrder } = await import("../lib/speech");
  const values = new Map<string, string>();
  const utterances: Array<{
    text: string;
    lang: string;
    onend: (() => void) | null;
    onerror: (() => void) | null;
  }> = [];
  class FakeUtterance {
    readonly text: string;
    lang = "";
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;

    constructor(text: string) {
      this.text = text;
      utterances.push(this);
    }
  }
  const calls: string[] = [];
  const reader = createQuestionAutoReader({
    storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
    createScope: () => "scope",
    startSequence({ sentence, targetWord, onError }: SequenceInput) {
      return speakInOrder(
        sentence,
        targetWord,
        {
          synth: {
            cancel: () => calls.push("cancel"),
            speak: (utterance: FakeUtterance) =>
              calls.push(`speak:${utterance.text}`),
          },
          Utterance: FakeUtterance,
        },
        onError,
      );
    },
  });
  const unavailable = () => assert.fail("current sequence should remain healthy");

  reader.start({
    presentationKey: "round:scope:0:a2-boat",
    sentence: "Boat context.",
    targetWord: "boat",
    allowVolatile: true,
    onUnavailable: unavailable,
  });
  reader.start({
    presentationKey: "round:scope:1:a2-lake",
    sentence: "Lake context.",
    targetWord: "lake",
    allowVolatile: true,
    onUnavailable: unavailable,
  });

  utterances[0]?.onend?.();
  utterances[1]?.onend?.();

  assert.deepEqual(calls, [
    "cancel",
    "speak:Boat context.",
    "cancel",
    "cancel",
    "speak:Lake context.",
    "speak:lake",
  ]);
});

test("placement scope survives resume and changes on restart", async () => {
  const { createQuestionAutoReader } = await loadAutoRead();
  const values = new Map<string, string>();
  let nextScope = 0;
  const reader = createQuestionAutoReader({
    storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
    createScope: () => `scope-${++nextScope}`,
    startSequence() {
      return { ok: true as const, sequence: { cancel() {} } };
    },
  });

  const initial = reader.placementScope("ester", false);
  const resumed = reader.placementScope("ester", false);
  const restarted = reader.placementScope("ester", true);

  assert.deepEqual(initial, { value: "scope-1", persistent: true });
  assert.deepEqual(resumed, initial);
  assert.deepEqual(restarted, { value: "scope-2", persistent: true });
});

test("presentation key distinguishes each screen position", async () => {
  const { questionPresentationKey } = await loadAutoRead();

  assert.equal(
    questionPresentationKey("placement-scope", "placement", 0, "a2-boat"),
    "placement-scope:placement:0:a2-boat",
  );
  assert.notEqual(
    questionPresentationKey("placement-scope", "placement", 1, "a2-boat"),
    questionPresentationKey("placement-scope", "placement", 0, "a2-boat"),
  );
  assert.notEqual(
    questionPresentationKey("placement-scope", "round", 0, "a2-boat"),
    questionPresentationKey("placement-scope", "placement", 0, "a2-boat"),
  );
  assert.notEqual(
    questionPresentationKey("round-scope", "round", 0, "a2-visit"),
    questionPresentationKey("round-scope", "round", 0, "a2-visit-n"),
  );
});

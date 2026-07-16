import assert from "node:assert/strict";
import test from "node:test";
import type { DiagnosticSession, WordRound } from "../lib/learning/session";

const NOW = "2026-07-11T12:00:00.000Z";
const fixedRng = () => 0.5;

const loadSession = async () => {
  const content = await import("../lib/content/words");
  const learning = await import("../lib/learning/learning");
  const progress = await import("../lib/learning/progress");
  const session = await import("../lib/learning/session");
  return { ...content, ...learning, ...progress, ...session };
};

const hasMessage = (expected: string) => (error: unknown): boolean =>
  error instanceof Error && error.message === expected;

test("a real profile completes meaning then phonics diagnostics independently", async () => {
  const {
    DIAGNOSTIC_IDS,
    WORDS,
    addProfile,
    advanceDiagnostic,
    createInitialState,
    isQuestionCorrect,
    makeDiagnosticQuestion,
    nextProfileStep,
    setDiagnosticResult,
    startDiagnostic,
  } = await loadSession();
  let state = addProfile(
    createInitialState(),
    { id: "ester", name: "Ester", avatar: "sun" },
    NOW,
  );
  const reversedWords = [...WORDS].reverse();
  const reversedIds = reversedWords.map((word) => word.id);

  assert.equal(nextProfileStep(state.profiles.ester), "meaning-diagnostic");
  let meaningSession: DiagnosticSession | null = startDiagnostic(
    state.profiles.ester,
  );
  assert.deepEqual(meaningSession, { track: "meaning", index: 0, score: 0 });
  assert.equal(DIAGNOSTIC_IDS.meaning.length, 6);
  const meaningAnswers = [true, false, true, true, false, true];
  let meaningResult;

  for (const [index, shouldBeCorrect] of meaningAnswers.entries()) {
    assert.ok(meaningSession);
    const inputSnapshot: DiagnosticSession = structuredClone(meaningSession);
    const question = makeDiagnosticQuestion(
      meaningSession,
      reversedWords,
      fixedRng,
    );
    assert.equal(question.type, "meaning");
    assert.equal(question.wordId, DIAGNOSTIC_IDS.meaning[index]);
    const answer = shouldBeCorrect
      ? question.correctAnswer
      : question.choices.find((choice) => choice !== question.correctAnswer);
    assert.ok(answer);
    const correct = isQuestionCorrect(question, answer);
    assert.equal(correct, shouldBeCorrect);

    const advanced = advanceDiagnostic(meaningSession, correct);
    assert.deepEqual(meaningSession, inputSnapshot);
    if (advanced.done) {
      assert.equal(index, DIAGNOSTIC_IDS.meaning.length - 1);
      assert.equal(advanced.track, "meaning");
      meaningResult = advanced.result;
    } else {
      assert.notStrictEqual(advanced.session, meaningSession);
      assert.equal(advanced.session.index, index + 1);
      meaningSession = advanced.session;
    }
  }

  assert.deepEqual(meaningResult, { score: 4, supportLevel: "standard" });
  state = setDiagnosticResult(
    state,
    "ester",
    "meaning",
    meaningResult!,
  );
  assert.equal(nextProfileStep(state.profiles.ester), "phonics-diagnostic");
  assert.deepEqual(state.profiles.ester.diagnostics.phonics, null);

  let phonicsSession: DiagnosticSession | null = startDiagnostic(
    state.profiles.ester,
  );
  assert.deepEqual(phonicsSession, { track: "phonics", index: 0, score: 0 });
  assert.equal(DIAGNOSTIC_IDS.phonics.length, 4);
  const phonicsAnswers = [true, false, true, true];
  let phonicsResult;

  for (const [index, shouldBeCorrect] of phonicsAnswers.entries()) {
    assert.ok(phonicsSession);
    const question = makeDiagnosticQuestion(
      phonicsSession,
      reversedWords,
      fixedRng,
    );
    assert.equal(question.type, "phonics-scaffold");
    assert.equal(question.wordId, DIAGNOSTIC_IDS.phonics[index]);
    const answer = shouldBeCorrect
      ? question.correctAnswer
      : question.choices.find((choice) => choice !== question.correctAnswer);
    assert.ok(answer);
    const correct = isQuestionCorrect(question, answer);
    assert.equal(correct, shouldBeCorrect);

    const advanced = advanceDiagnostic(phonicsSession, correct);
    if (advanced.done) {
      assert.equal(index, DIAGNOSTIC_IDS.phonics.length - 1);
      assert.equal(advanced.track, "phonics");
      phonicsResult = advanced.result;
    } else {
      phonicsSession = advanced.session;
    }
  }

  assert.deepEqual(phonicsResult, { score: 3, supportLevel: "standard" });
  state = setDiagnosticResult(
    state,
    "ester",
    "phonics",
    phonicsResult!,
  );
  assert.equal(nextProfileStep(state.profiles.ester), "home");
  assert.equal(startDiagnostic(state.profiles.ester), null);
  assert.deepEqual(state.profiles.ester.diagnostics, {
    meaning: { score: 4, supportLevel: "standard" },
    phonics: { score: 3, supportLevel: "standard" },
  });
  assert.deepEqual(
    reversedWords.map((word) => word.id),
    reversedIds,
  );
});

test("practice modes map to independent tracks and existing question builders", async () => {
  const {
    WORDS,
    isQuestionCorrect,
    makePracticeQuestion,
    trackForPractice,
  } = await loadSession();
  const boat = WORDS.find((word) => word.id === "a2-boat");
  assert.ok(boat);
  const snapshot = structuredClone(boat);
  const expectations = [
    ["meaning", "meaning", "meaning"],
    ["listening", "listening", "meaning"],
    ["phonics", "phonics", "phonics-scaffold"],
    ["spelling", "spelling", "phonics-ordering"],
  ] as const;

  for (const [mode, track, type] of expectations) {
    assert.equal(trackForPractice(mode), track);
    const question = makePracticeQuestion(mode, boat, fixedRng);
    assert.equal(question.type, type);
    assert.equal(question.wordId, boat.id);
    assert.equal(question.sentence, boat.contextSentence);
    assert.equal(question.reference, boat.reference);
    if (question.type === "phonics-ordering") {
      assert.deepEqual(question.acceptedAnswers, boat.acceptedSpellings);
      for (const spelling of boat.acceptedSpellings) {
        assert.equal(isQuestionCorrect(question, spelling), true);
      }
    }
  }

  assert.deepEqual(boat, snapshot);
  assert.equal(Object.isFrozen(boat), true);
});

test("masking and malformed runtime inputs fail safely without mutation", async () => {
  const {
    DIAGNOSTIC_IDS,
    WORDS,
    advanceDiagnostic,
    makeDiagnosticQuestion,
    makePracticeQuestion,
    maskTargetWord,
    trackForPractice,
  } = await loadSession();
  const boat = WORDS.find((word) => word.id === "a2-boat");
  assert.ok(boat);

  assert.equal(
    maskTargetWord(
      "Boat, boat! A boathouse, rowboat and BOAT-shaped sign.",
      "boat",
    ),
    "____, ____! A boathouse, rowboat and ____-shaped sign.",
  );
  assert.equal(maskTargetWord("The BOAT's sail is on the boat.", "BoAt"),
    "The ____'s sail is on the ____.");
  for (const target of ["", "   ", "船", "bo-at", "boat house", ".*"]) {
    assert.throws(
      () => maskTargetWord("A boat is here.", target),
      hasMessage("INVALID_MASK_TARGET"),
      JSON.stringify(target),
    );
  }

  const validSession = Object.freeze({
    track: "meaning" as const,
    index: 0,
    score: 0,
  });
  const validSnapshot = structuredClone(validSession);
  const advanced = advanceDiagnostic(validSession, true);
  assert.equal(advanced.done, false);
  if (!advanced.done) {
    assert.notStrictEqual(advanced.session, validSession);
    assert.equal(Object.isFrozen(advanced.session), true);
  }
  assert.deepEqual(validSession, validSnapshot);

  const missingWords = WORDS.filter(
    (word) => word.id !== DIAGNOSTIC_IDS.meaning[0],
  );
  assert.throws(
    () => makeDiagnosticQuestion(validSession, missingWords, fixedRng),
    hasMessage(`DIAGNOSTIC_WORD_NOT_FOUND:${DIAGNOSTIC_IDS.meaning[0]}`),
  );

  const hostileSession = Object.defineProperty({}, "track", {
    get() {
      throw new TypeError("hostile getter");
    },
  });
  assert.throws(
    () => makeDiagnosticQuestion(hostileSession as never, WORDS, fixedRng),
    hasMessage("INVALID_DIAGNOSTIC_SESSION"),
  );
  for (const track of ["listening", "constructor", undefined]) {
    assert.throws(
      () =>
        makeDiagnosticQuestion(
          { track, index: 0, score: 0 } as never,
          WORDS,
          fixedRng,
        ),
      hasMessage("INVALID_DIAGNOSTIC_TRACK"),
    );
  }
  for (const index of [
    -1,
    0.5,
    Number.NaN,
    Number.MAX_SAFE_INTEGER + 1,
    DIAGNOSTIC_IDS.meaning.length,
  ]) {
    assert.throws(
      () =>
        makeDiagnosticQuestion(
          { track: "meaning", index, score: 0 },
          WORDS,
          fixedRng,
        ),
      hasMessage("INVALID_DIAGNOSTIC_INDEX"),
      String(index),
    );
  }
  for (const score of [
    -1,
    0.5,
    Number.NaN,
    Number.MAX_SAFE_INTEGER + 1,
    2,
  ]) {
    assert.throws(
      () =>
        advanceDiagnostic(
          { track: "meaning", index: 1, score } as never,
          true,
        ),
      hasMessage("INVALID_DIAGNOSTIC_SCORE"),
      String(score),
    );
  }
  for (const correct of ["true", 1, null, undefined]) {
    assert.throws(
      () => advanceDiagnostic(validSession, correct as never),
      hasMessage("INVALID_DIAGNOSTIC_CORRECT"),
      String(correct),
    );
  }

  for (const mode of ["quiz", "constructor", undefined]) {
    assert.throws(
      () => trackForPractice(mode as never),
      hasMessage("INVALID_PRACTICE_MODE"),
    );
    assert.throws(
      () => makePracticeQuestion(mode as never, boat, fixedRng),
      hasMessage("INVALID_PRACTICE_MODE"),
    );
  }
  assert.deepEqual(validSession, validSnapshot);
});

test("word rounds advance without repeating ids and return a final score", async () => {
  const {
    advanceWordRound,
    currentRoundWordId,
    startWordRound,
  } = await loadSession();
  const ids = ["a2-a", "a2-b", "a2-c", "a2-d", "a2-e"] as const;
  let round: WordRound = startWordRound(3, ids, false);
  assert.deepEqual(round, {
    levelId: 3,
    wordIds: ids,
    index: 0,
    score: 0,
    challenge: false,
  });
  assert.equal(currentRoundWordId(round), "a2-a");
  assert.ok(Object.isFrozen(round));
  assert.ok(Object.isFrozen(round.wordIds));

  const answers = [true, false, true, true, false];
  let result:
    | Readonly<{
        done: true;
        levelId: number;
        score: number;
        total: number;
        challenge: boolean;
      }>
    | undefined;
  for (const answer of answers) {
    const snapshot: WordRound = structuredClone(round);
    const advanced = advanceWordRound(round, answer);
    assert.deepEqual(round, snapshot);
    if (advanced.done) result = advanced;
    else round = advanced.round;
  }
  assert.deepEqual(result, {
    done: true,
    levelId: 3,
    score: 3,
    total: 5,
    challenge: false,
  });
});

test("word rounds accept the final curriculum level and reject out-of-range levels", async () => {
  const { startWordRound } = await loadSession();

  assert.equal(startWordRound(49, ["a2-final"], false).levelId, 49);
  assert.throws(
    () => startWordRound(50, ["a2-final"], false),
    hasMessage("INVALID_WORD_ROUND"),
  );
});

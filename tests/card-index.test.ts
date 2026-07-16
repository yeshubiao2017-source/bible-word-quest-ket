import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCardIndex,
  progressIdForQuestion,
  questionIdForCard,
} from "../lib/content/card-index";

const variants = Object.freeze([
  Object.freeze({ id: "a2-may-n", cardId: "a2-may" }),
  Object.freeze({ id: "a2-may-modal-v", cardId: "a2-may" }),
  Object.freeze({ id: "a2-boat", cardId: "a2-boat" }),
]);

test("card index groups variants and rotates them by prior attempts", () => {
  const index = buildCardIndex(variants);

  assert.equal(index.byCardId.size, 2);
  assert.equal(index.cardIdByQuestionId.size, 3);
  assert.deepEqual(
    index.byCardId.get("a2-may")?.map(({ id }) => id),
    ["a2-may-n", "a2-may-modal-v"],
  );
  assert.equal(questionIdForCard(index, "a2-may", 0), "a2-may-n");
  assert.equal(questionIdForCard(index, "a2-may", 1), "a2-may-modal-v");
  assert.equal(questionIdForCard(index, "a2-may", 2), "a2-may-n");
  assert.equal(progressIdForQuestion(index, "a2-may-modal-v"), "a2-may");
  assert.equal(progressIdForQuestion(index, "a2-boat"), "a2-boat");
  assert.ok(Object.isFrozen(index));
  assert.ok(Object.isFrozen(index.byCardId.get("a2-may")));
});

test("card index rejects malformed ids, duplicates, and invalid attempts", () => {
  assert.throws(
    () => buildCardIndex([{ id: "a2-may", cardId: "bad id" }]),
    /INVALID_CARD_ID/,
  );
  assert.throws(
    () =>
      buildCardIndex([
        { id: "a2-may", cardId: "a2-may" },
        { id: "a2-may", cardId: "a2-other" },
      ]),
    /DUPLICATE_QUESTION_ID/,
  );
  const index = buildCardIndex(variants);
  assert.throws(
    () => questionIdForCard(index, "a2-missing", 0),
    /UNKNOWN_CARD_ID/,
  );
  assert.throws(
    () => questionIdForCard(index, "a2-may", -1),
    /INVALID_ATTEMPTS/,
  );
  assert.throws(
    () => progressIdForQuestion(index, "a2-missing"),
    /UNKNOWN_QUESTION_ID/,
  );
});

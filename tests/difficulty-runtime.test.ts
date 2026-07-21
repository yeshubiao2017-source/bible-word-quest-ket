import assert from "node:assert/strict";
import test from "node:test";

import rawCandidate from "../data/derived/level-difficulty-candidate.json";
import rawSelection from "../data/game/cambridge-a2-full-selection.json";
import { parseFullSelection } from "../lib/content/selection";
import { WORDS } from "../lib/content/words";

type CandidateCard = Readonly<{
  gameCardId: string;
  gameQuestionIds: readonly string[];
  candidateLevel: number;
  candidateBand: number;
  candidatePosition: number;
}>;

const candidate = rawCandidate as Readonly<{
  status: string;
  checks: Readonly<Record<string, boolean>>;
  cards: readonly CandidateCard[];
}>;
const selection = parseFullSelection(rawSelection);

function expectedRepresentativeQuestionIds(): ReadonlySet<string> {
  const expected = new Set<string>();
  for (let bandId = 1; bandId <= 5; bandId += 1) {
    const cards = candidate.cards
      .filter((card) => card.candidateBand === bandId)
      .sort(
        (left, right) =>
          left.candidateLevel - right.candidateLevel ||
          left.candidatePosition - right.candidatePosition ||
          left.gameCardId.localeCompare(right.gameCardId),
      );
    for (let index = 0; index < 10; index += 1) {
      const position = Math.round(index * (cards.length - 1) / 9);
      const questionId = cards[position]?.gameQuestionIds[0];
      assert.ok(questionId, `representative ${bandId}:${index}`);
      expected.add(questionId);
    }
  }
  return expected;
}

test("runtime course follows every approved candidate card assignment", () => {
  assert.equal(candidate.status, "review-only");
  assert.ok(Object.values(candidate.checks).every(Boolean));
  assert.equal(candidate.cards.length, 1722);
  const candidateByCardId = new Map(
    candidate.cards.map((card) => [card.gameCardId, card]),
  );

  assert.equal(candidateByCardId.size, 1722);
  assert.equal(selection.length, 1727);
  for (const row of selection) {
    const card = candidateByCardId.get(row.gameCardId);
    assert.ok(card, row.gameCardId);
    assert.equal(row.levelId, card.candidateLevel, row.gameQuestionId);
    assert.equal(row.bandId, card.candidateBand, row.gameQuestionId);
    assert.ok(card.gameQuestionIds.includes(row.gameQuestionId), row.gameQuestionId);
  }
  for (const word of WORDS) {
    const card = candidateByCardId.get(word.cardId);
    assert.ok(card, word.id);
    assert.equal(word.levelId, card.candidateLevel, word.id);
  }
});

test("new fixed placement set samples ten unique cards from each candidate band", () => {
  const expected = expectedRepresentativeQuestionIds();
  const actual = new Set(
    selection
      .filter((row) => row.placementRepresentative)
      .map((row) => row.gameQuestionId),
  );

  assert.equal(actual.size, 50);
  assert.deepEqual(actual, expected);
  for (let bandId = 1; bandId <= 5; bandId += 1) {
    const representatives = selection.filter(
      (row) => row.bandId === bandId && row.placementRepresentative,
    );
    assert.equal(representatives.length, 10, `band ${bandId}`);
    assert.equal(
      new Set(representatives.map((row) => row.gameCardId)).size,
      10,
      `band ${bandId}`,
    );
  }
});

import copy
import json
import unittest
from pathlib import Path

from tools.vocab.build_difficulty_candidate import (
    DifficultyCandidateError,
    WEIGHT_TOTAL,
    _difficulty_score,
    build_candidate,
    build_cards,
    render_json,
    render_tsv,
)


SELECTION_PATH = Path("data/game/cambridge-a2-full-selection.json")
CANDIDATE_PATH = Path("data/derived/level-difficulty-candidate.json")


def row(card_id, question_id, word, level_id, pos="n", stable_id=None):
    return {
        "gameCardId": card_id,
        "gameQuestionId": question_id,
        "spokenWord": word,
        "sourceStableId": stable_id or f"{word}::{pos}",
        "posRaw": pos,
        "levelId": level_id,
    }


class DifficultyScoreTest(unittest.TestCase):
    def test_weights_are_complete_and_word_form_is_dominant(self):
        self.assertAlmostEqual(WEIGHT_TOTAL, 1.0)
        short_score, _ = _difficulty_score(3, 1, False, 1, 20)
        long_score, _ = _difficulty_score(10, 1, False, 1, 20)
        phrase_score, _ = _difficulty_score(3, 2, True, 1, 20)

        self.assertGreater(long_score, short_score)
        self.assertGreater(phrase_score, short_score)

    def test_duplicate_questions_share_one_card_and_add_polysemy_load(self):
        selection = [
            row("a2-may", "a2-may-n", "May", 34, "n", "may::n"),
            row("a2-may", "a2-may-modal-v", "may", 34, "mv", "may::modal-v"),
        ]

        cards = build_cards(selection)

        self.assertEqual(len(cards), 1)
        self.assertEqual(cards[0]["questionCount"], 2)
        self.assertEqual(cards[0]["letterCount"], 3)
        self.assertEqual(cards[0]["scoreComponents"]["polysemy"], 60.0)

    def test_mismatched_duplicate_card_levels_are_rejected(self):
        selection = [
            row("a2-may", "a2-may-n", "May", 33),
            row("a2-may", "a2-may-modal-v", "may", 34, "mv"),
        ]

        with self.assertRaisesRegex(DifficultyCandidateError, "CARD_LEVEL_MISMATCH"):
            build_cards(selection)


class HistoricalCandidateArtifactTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.candidate = json.loads(CANDIDATE_PATH.read_text(encoding="utf-8"))

    def test_version_nine_candidate_preserves_every_card_question_and_capacity(self):
        checks = self.candidate["checks"]

        self.assertTrue(all(checks.values()), checks)
        self.assertEqual(self.candidate["counts"]["cards"], 1722)
        self.assertEqual(self.candidate["counts"]["questions"], 1727)
        self.assertEqual(len(self.candidate["candidateLevelSummaries"]), 49)

    def test_version_nine_candidate_removes_band_length_inversion(self):
        current = self.candidate["currentBandSummaries"]
        proposed = self.candidate["candidateBandSummaries"]

        self.assertLess(current[3]["medianLetters"], current[1]["medianLetters"])
        self.assertEqual(
            [row["medianLetters"] for row in proposed],
            sorted(row["medianLetters"] for row in proposed),
        )
        drops = self.candidate["adjacentMedianLetterDrops"]
        self.assertLess(len(drops["candidate"]), len(drops["current"]))
        self.assertLessEqual(max(row["drop"] for row in drops["candidate"]), 1)
        self.assertGreater(
            self.candidate["correlations"]["candidateLevelVsLetterCount"],
            self.candidate["correlations"]["currentLevelVsLetterCount"],
        )

class CandidateRecomputationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.selection = json.loads(SELECTION_PATH.read_text(encoding="utf-8"))

    def test_generation_is_deterministic_and_does_not_mutate_applied_input(self):
        snapshot = copy.deepcopy(self.selection)
        first = build_candidate(self.selection)
        second = build_candidate(self.selection)

        self.assertEqual(self.selection, snapshot)
        self.assertEqual(render_json(first), render_json(second))
        self.assertEqual(render_tsv(first), render_tsv(second))


if __name__ == "__main__":
    unittest.main()

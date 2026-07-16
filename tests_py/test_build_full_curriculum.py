import copy
import unittest

from tools.vocab.build_full_curriculum import (
    build_rows,
    level_card_capacities,
    select_placement_representatives,
    slugify_headword,
)


def entry(stable_id, headword, pos, page=4, entry_type="word"):
    return {
        "stableId": stable_id,
        "headwordDisplay": headword,
        "headwordNormalized": headword.casefold(),
        "posRaw": pos,
        "posCodes": [pos],
        "entryType": entry_type,
        "sourcePage": page,
    }


def existing_row(stable_id, game_word_id, headword, pos, level_id):
    return {
        "gameWordId": game_word_id,
        "headwordDisplay": headword,
        "posRaw": pos,
        "sourceStableId": stable_id,
        "sourcePage": 4,
        "levelId": level_id,
        "placementRepresentative": True,
        "reviewStatus": "reviewed",
    }


class LevelCapacityTest(unittest.TestCase):
    def test_capacities_define_exactly_1722_cards_across_49_levels(self):
        capacities = level_card_capacities()

        self.assertEqual(list(capacities), list(range(1, 50)))
        self.assertEqual(sum(capacities.values()), 1722)
        self.assertEqual([capacities[level] for level in range(1, 11)], [25] * 10)
        self.assertEqual([capacities[level] for level in range(11, 21)], [30] * 10)
        self.assertEqual([capacities[level] for level in range(21, 31)], [35] * 10)
        self.assertEqual([capacities[level] for level in range(31, 41)], [40] * 10)
        self.assertEqual([capacities[level] for level in range(41, 49)], [50] * 8)
        self.assertEqual(capacities[49], 22)

    def test_slugify_headword_is_canonical_and_rejects_empty_results(self):
        self.assertEqual(slugify_headword("May"), "may")
        self.assertEqual(slugify_headword("listen (to)"), "listen-to")
        self.assertEqual(slugify_headword("driver’s licence"), "driver-s-licence")
        with self.assertRaisesRegex(ValueError, "EMPTY_HEADWORD_SLUG"):
            slugify_headword("---")


class BuildRowsTest(unittest.TestCase):
    def test_spoken_words_exclude_usage_notes_and_keep_real_spelling_variants(self):
        master = {
            "entries": [
                entry("listen (to)::v", "listen (to)", "v"),
                entry("kilogramme (kg)::n", "kilogramme (kg)", "n"),
                entry("television (tv)::n", "television (TV)", "n"),
                entry("yog(h)urt::n", "yog(h)urt", "n"),
                entry(
                    "driving/driver's licence::n",
                    "driving/driver’s licence",
                    "n",
                ),
                entry(
                    "give somebody a call/ring::phrase",
                    "give somebody a call/ring",
                    "phrase",
                ),
                entry("lots/a lot::phrase", "lots / a lot", "phrase"),
                entry("poor thing/you::phrase", "poor thing/you", "phrase"),
                entry("smart (clever)::adj", "smart (clever)", "adj"),
            ],
            "topics": [],
        }

        rows = build_rows(master, [])
        forms = {
            row["headwordDisplay"]: (
                row["spokenWord"],
                row["acceptedSpellings"],
            )
            for row in rows
        }

        self.assertEqual(forms["listen (to)"], ("listen", ["listen"]))
        self.assertEqual(
            forms["kilogramme (kg)"],
            ("kilogramme", ["kilogramme", "kg"]),
        )
        self.assertEqual(
            forms["television (TV)"],
            ("television", ["television", "TV"]),
        )
        self.assertEqual(
            forms["yog(h)urt"],
            ("yoghurt", ["yoghurt", "yogurt"]),
        )
        self.assertEqual(
            forms["driving/driver’s licence"],
            (
                "driving licence",
                ["driving licence", "driver's licence"],
            ),
        )
        self.assertEqual(
            forms["give somebody a call/ring"],
            (
                "give somebody a call",
                ["give somebody a call", "give somebody a ring"],
            ),
        )
        self.assertEqual(
            forms["lots / a lot"],
            ("lots", ["lots", "a lot"]),
        )
        self.assertEqual(
            forms["poor thing/you"],
            ("poor thing", ["poor thing", "poor you"]),
        )
        self.assertEqual(forms["smart (clever)"], ("smart", ["smart"]))

    def test_duplicate_headwords_share_a_card_and_keep_distinct_question_ids(self):
        master = {
            "entries": [
                entry("boat::n", "boat", "n", 5),
                entry("may::n", "May", "n", 14),
                entry("may::modal-v", "may", "modal v", 14),
            ],
            "topics": [],
        }
        existing = [existing_row("boat::n", "a2-boat", "boat", "n", 1)]
        master_before = copy.deepcopy(master)
        existing_before = copy.deepcopy(existing)

        rows = build_rows(master, existing)

        self.assertEqual(len(rows), 3)
        self.assertEqual(len({row["gameCardId"] for row in rows}), 2)
        self.assertEqual(
            {
                row["gameQuestionId"]
                for row in rows
                if row["gameCardId"] == "a2-may"
            },
            {"a2-may-n", "a2-may-modal-v"},
        )
        boat = next(row for row in rows if row["sourceStableId"] == "boat::n")
        self.assertEqual(boat["gameCardId"], "a2-boat")
        self.assertEqual(boat["gameQuestionId"], "a2-boat")
        self.assertEqual(boat["levelId"], 1)
        self.assertFalse(boat["placementRepresentative"])
        self.assertEqual(master, master_before)
        self.assertEqual(existing, existing_before)
        self.assertEqual(rows, build_rows(master, existing))

    def test_an_existing_duplicate_keeps_its_original_question_and_level(self):
        master = {
            "entries": [
                entry("visit::v", "visit", "v", 22),
                entry("visit::n", "visit", "n", 22),
            ],
            "topics": [],
        }
        existing = [existing_row("visit::v", "a2-visit", "visit", "v", 8)]

        rows = build_rows(master, existing)

        self.assertEqual({row["gameCardId"] for row in rows}, {"a2-visit"})
        self.assertEqual({row["levelId"] for row in rows}, {8})
        self.assertEqual(
            {row["gameQuestionId"] for row in rows},
            {"a2-visit", "a2-visit-n"},
        )

    def test_representatives_are_exactly_ten_primary_questions_per_band(self):
        rows = []
        for band_id in range(1, 6):
            for index in range(12):
                card_id = f"a2-band-{band_id}-card-{index}"
                rows.append(
                    {
                        "gameCardId": card_id,
                        "gameQuestionId": card_id,
                        "bandId": band_id,
                        "placementRepresentative": False,
                    }
                )
        snapshot = copy.deepcopy(rows)

        selected = select_placement_representatives(rows)

        self.assertEqual(rows, snapshot)
        self.assertEqual(
            sum(row["placementRepresentative"] for row in selected),
            50,
        )
        for band_id in range(1, 6):
            band = [row for row in selected if row["bandId"] == band_id]
            self.assertEqual(
                sum(row["placementRepresentative"] for row in band),
                10,
            )


if __name__ == "__main__":
    unittest.main()

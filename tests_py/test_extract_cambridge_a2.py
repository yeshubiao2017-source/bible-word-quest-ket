import os
import unittest

from tools.vocab.extract_cambridge_a2 import (
    apply_green_rectangles,
    assemble_topic_cells,
    assign_stable_ids,
    extract_document,
    match_topic_item,
    parse_entry_lines,
)


OFFICIAL_PDF = "/tmp/bible-ket-research/a2-key-vocabulary-2025.pdf"


class ParseEntryLinesTest(unittest.TestCase):
    def test_examples_attach_to_the_previous_entry_and_do_not_become_entries(self):
        entries = parse_entry_lines(
            [
                "message (n, v)",
                "• a message from a friend",
                "mobile (phone) (n)",
                "yog(h)urt (n)",
            ],
            page=12,
            column="left",
        )

        self.assertEqual(
            [entry["headwordDisplay"] for entry in entries],
            ["message", "mobile (phone)", "yog(h)urt"],
        )
        self.assertEqual(entries[0]["exampleTexts"], ["a message from a friend"])
        self.assertEqual(entries[1]["exampleTexts"], [])

    def test_special_valid_rows_parse_and_pos_only_continuation_is_ignored(self):
        entries = parse_entry_lines(
            [
                "driving/driver’s licence (Br Eng) (Am Eng driver's license) (n)",
                "jacket(n)",
                "kilogramme (kg) (n)",
                "maths (Br Eng) (Am Eng math) (n)",
                "suggest (v) + ing",
                "swimming costume (Br Eng) (Am Eng bathing suit) (n)",
                "(adv)",
            ],
            page=19,
            column="right",
        )

        self.assertEqual(
            [entry["headwordDisplay"] for entry in entries],
            [
                "driving/driver’s licence",
                "jacket",
                "kilogramme (kg)",
                "maths",
                "suggest",
                "swimming costume",
            ],
        )
        self.assertEqual(entries[0]["regionalVariant"], "Br Eng; Am Eng driver's license")
        self.assertEqual(entries[3]["regionalVariant"], "Br Eng; Am Eng math")
        self.assertEqual(entries[4]["posCodes"], ["v"])
        self.assertEqual(entries[4]["sourceRowText"], "suggest (v) + ing")

    def test_entry_type_distinguishes_words_phrases_and_phrasal_verbs(self):
        entries = parse_entry_lines(
            ["apple (n)", "all the time (det)", "work out (phr v)"],
            page=23,
            column="left",
        )

        self.assertEqual(
            [entry["entryType"] for entry in entries],
            ["word", "phrase", "phrasalVerb"],
        )


class StableIdTest(unittest.TestCase):
    def test_duplicate_base_ids_use_source_sorted_ordinals_not_array_positions(self):
        entries = [
            {
                "headwordNormalized": "test",
                "posRaw": "n",
                "posCodes": ["n"],
                "sourcePage": 9,
                "sourceColumn": "right",
                "sourceRowText": "test (n) second",
            },
            {
                "headwordNormalized": "test",
                "posRaw": "n",
                "posCodes": ["n"],
                "sourcePage": 9,
                "sourceColumn": "left",
                "sourceRowText": "test (n) first",
            },
            {
                "headwordNormalized": "test",
                "posRaw": "v",
                "posCodes": ["v"],
                "sourcePage": 9,
                "sourceColumn": "right",
                "sourceRowText": "test (v)",
            },
        ]

        forward = assign_stable_ids(entries)
        reversed_result = assign_stable_ids(list(reversed(entries)))
        forward_by_row = {entry["sourceRowText"]: entry["stableId"] for entry in forward}
        reversed_by_row = {
            entry["sourceRowText"]: entry["stableId"] for entry in reversed_result
        }

        self.assertEqual(forward_by_row, reversed_by_row)
        self.assertEqual(forward_by_row["test (n) first"], "test::n::01")
        self.assertEqual(forward_by_row["test (n) second"], "test::n::02")
        self.assertEqual(forward_by_row["test (v)"], "test::v")


class TopicCellTest(unittest.TestCase):
    def test_words_on_the_same_top_and_column_form_one_complete_cell(self):
        cells = assemble_topic_cells(
            [
                {"text": "mobile", "x0": 49.5, "top": 100.0},
                {"text": "(phone)", "x0": 83.0, "top": 100.1},
                {"text": "television", "x0": 181.1, "top": 100.0},
                {"text": "/", "x0": 225.0, "top": 100.0},
                {"text": "TV", "x0": 232.0, "top": 100.0},
                {"text": "washing", "x0": 313.4, "top": 111.0},
                {"text": "machine", "x0": 351.0, "top": 111.1},
            ]
        )

        self.assertEqual(
            [(cell["column"], cell["text"]) for cell in cells],
            [(0, "mobile (phone)"), (1, "television / TV"), (2, "washing machine")],
        )

    def test_optional_parentheses_slashes_and_pos_markers_match_entries(self):
        entries = assign_stable_ids(
            parse_entry_lines(
                [
                    "message (n)",
                    "message (v)",
                    "metre/meter (n)",
                    "mobile (phone) (n)",
                    "yog(h)urt (n)",
                    "listen (v)",
                ],
                page=10,
                column="left",
            )
        )

        message = match_topic_item("message (v)", entries)
        self.assertEqual(message["status"], "matched")
        self.assertEqual(message["stableIds"], ["message::v"])
        for topic_text in (
            "metre / meter",
            "mobile(phone)",
            "yoghurt",
            "listen (to)",
        ):
            with self.subTest(topic_text=topic_text):
                self.assertEqual(match_topic_item(topic_text, entries)["status"], "matched")

    def test_optional_slash_content_does_not_map_a_short_preposition_by_itself(self):
        entries = assign_stable_ids(
            parse_entry_lines(
                ["quarter (n)", "past (prep)", "to (prep)"],
                page=10,
                column="left",
            )
        )

        link = match_topic_item("quarter (past/to)", entries)

        self.assertEqual(link["status"], "matched")
        self.assertEqual(link["stableIds"], ["quarter::n"])


class GreenAdditionTest(unittest.TestCase):
    def test_headword_overlap_marks_entry_and_pos_only_overlap_marks_pos(self):
        entries = [
            {
                "headwordDisplay": "jacket",
                "sourcePage": 13,
                "_headwordBbox": [40.0, 100.0, 78.0, 112.0],
                "_posBboxes": [{"code": "n", "bbox": [80.0, 100.0, 94.0, 112.0]}],
                "is2025Addition": False,
                "additionScope": None,
            },
            {
                "headwordDisplay": "message",
                "sourcePage": 15,
                "_headwordBbox": [40.0, 200.0, 90.0, 212.0],
                "_posBboxes": [
                    {"code": "n", "bbox": [92.0, 200.0, 102.0, 212.0]},
                    {"code": "v", "bbox": [106.0, 200.0, 116.0, 212.0]},
                ],
                "is2025Addition": False,
                "additionScope": None,
            },
        ]
        rectangles = [
            {"page": 13, "x0": 39.0, "top": 99.0, "x1": 79.0, "bottom": 113.0},
            {"page": 15, "x0": 104.0, "top": 199.0, "x1": 118.0, "bottom": 213.0},
        ]

        marked = apply_green_rectangles(entries, rectangles)

        self.assertEqual(marked[0]["additionScope"], "entry")
        self.assertEqual(marked[0]["is2025Addition"], True)
        self.assertEqual(marked[1]["additionScope"], "pos")
        self.assertEqual(marked[1]["is2025Addition"], True)


@unittest.skipUnless(os.path.exists(OFFICIAL_PDF), "official PDF fixture is unavailable")
class OfficialPdfRegressionTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.document = extract_document(OFFICIAL_PDF)

    def test_official_alphabetical_and_green_baselines(self):
        entries = self.document["entries"]
        self.assertEqual(len(entries), 1727)
        self.assertEqual(len({entry["headwordNormalized"] for entry in entries}), 1722)
        duplicates = sorted(
            headword
            for headword in {entry["headwordNormalized"] for entry in entries}
            if sum(entry["headwordNormalized"] == headword for entry in entries) > 1
        )
        self.assertEqual(duplicates, ["coat", "it", "may", "miss", "visit"])
        scopes = [entry["additionScope"] for entry in entries if entry["is2025Addition"]]
        self.assertEqual(scopes.count("entry"), 37)
        self.assertEqual(scopes.count("pos"), 1)

    def test_official_topics_have_25_titles_and_regression_items_are_linked(self):
        topics = self.document["topics"]
        self.assertEqual(len(topics), 25)
        entries_by_display = {
            entry["headwordDisplay"]: entry for entry in self.document["entries"]
        }
        self.assertEqual(entries_by_display["message"]["posCodes"], ["n", "v"])
        self.assertEqual(entries_by_display["listen (to)"]["entryType"], "phrase")
        links_by_text = {
            link["topicItem"]: link for topic in topics for link in topic["links"]
        }
        for item in (
            "message",
            "metre / meter",
            "mobile (phone)",
            "yog(h)urt",
            "listen to",
        ):
            with self.subTest(item=item):
                self.assertIn(item, links_by_text)
                self.assertNotEqual(links_by_text[item]["status"], "unmatched")


if __name__ == "__main__":
    unittest.main()

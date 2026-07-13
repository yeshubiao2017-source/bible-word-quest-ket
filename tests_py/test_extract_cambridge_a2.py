import copy
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from tools.vocab import extract_cambridge_a2 as extractor
from tools.vocab.extract_cambridge_a2 import (
    BaselineError,
    apply_green_rectangles,
    assemble_topic_cells,
    assign_stable_ids,
    extract_document,
    match_topic_item,
    parse_entry_lines,
)


OFFICIAL_PDF = "/tmp/bible-ket-research/a2-key-vocabulary-2025.pdf"


class OutputPathSafetyTest(unittest.TestCase):
    def assert_rejected_before_extract(
        self, pdf: Path, private_output: Path, audit_output: Path
    ):
        source_before = pdf.read_bytes()
        with mock.patch.object(
            extractor,
            "extract_document",
            side_effect=AssertionError("extract must not run for aliased paths"),
        ) as extract:
            with self.assertRaises(SystemExit):
                extractor.main(
                    [
                        "--pdf",
                        str(pdf),
                        "--private-output",
                        str(private_output),
                        "--audit-output",
                        str(audit_output),
                    ]
                )
        extract.assert_not_called()
        self.assertEqual(pdf.read_bytes(), source_before)

    def test_pdf_cannot_alias_either_output_by_resolved_path_or_symlink(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            pdf = root / "source.pdf"
            pdf.write_bytes(b"read-only source")
            (root / "nested").mkdir()

            with self.subTest(alias="resolved private path"):
                self.assert_rejected_before_extract(
                    pdf,
                    root / "nested" / ".." / "source.pdf",
                    root / "audit.json",
                )

            private_output = root / "private.json"
            private_output.symlink_to(pdf)
            with self.subTest(alias="private symlink"):
                self.assert_rejected_before_extract(
                    pdf, private_output, root / "audit.json"
                )

            audit_output = root / "audit-link.json"
            audit_output.symlink_to(pdf)
            with self.subTest(alias="audit symlink"):
                self.assert_rejected_before_extract(
                    pdf, root / "private-new.json", audit_output
                )

    def test_private_and_audit_outputs_cannot_be_the_same_path_or_hardlink(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            pdf = root / "source.pdf"
            pdf.write_bytes(b"read-only source")
            same_output = root / "same.json"
            with self.subTest(alias="same unresolved output"):
                self.assert_rejected_before_extract(pdf, same_output, same_output)

            private_output = root / "private.json"
            audit_output = root / "audit.json"
            private_output.write_bytes(b"old output")
            try:
                os.link(private_output, audit_output)
            except OSError as error:
                self.skipTest(f"hardlinks unavailable: {error}")
            with self.subTest(alias="existing hardlink outputs"):
                self.assert_rejected_before_extract(pdf, private_output, audit_output)


class JsonTransactionTest(unittest.TestCase):
    def test_success_publishes_two_reparseable_json_documents(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            private_output = root / "private.json"
            audit_output = root / "audit.json"

            extractor._publish_json_transaction(
                private_output,
                {"entries": [{"stableId": "word::n"}]},
                audit_output,
                {"alphabetical": {"entryRows": 1}},
            )

            self.assertEqual(
                json.loads(private_output.read_text(encoding="utf-8")),
                {"entries": [{"stableId": "word::n"}]},
            )
            self.assertEqual(
                json.loads(audit_output.read_text(encoding="utf-8")),
                {"alphabetical": {"entryRows": 1}},
            )
            self.assertEqual(
                sorted(path.name for path in root.iterdir()),
                ["audit.json", "private.json"],
            )

    def test_second_publish_failure_rolls_both_outputs_back_without_temp_files(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            private_output = root / "private.json"
            audit_output = root / "audit.json"
            private_output.write_bytes(b"OLD PRIVATE")
            audit_output.write_bytes(b"OLD AUDIT")
            real_replace = os.replace

            def fail_second_temp_publish(source, destination):
                if (
                    Path(destination) == audit_output
                    and ".tmp-" in Path(source).name
                ):
                    raise OSError("injected second publish failure")
                return real_replace(source, destination)

            with mock.patch.object(
                extractor.os, "replace", side_effect=fail_second_temp_publish
            ):
                with self.assertRaisesRegex(OSError, "second publish failure"):
                    extractor._publish_json_transaction(
                        private_output,
                        {"new": "private"},
                        audit_output,
                        {"new": "audit"},
                    )

            self.assertEqual(private_output.read_bytes(), b"OLD PRIVATE")
            self.assertEqual(audit_output.read_bytes(), b"OLD AUDIT")
            self.assertEqual(
                sorted(path.name for path in root.iterdir()),
                ["audit.json", "private.json"],
            )

    def test_temp_preparation_failure_does_not_remove_existing_outputs(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            private_output = root / "private.json"
            audit_output = root / "audit.json"
            private_output.write_bytes(b"OLD PRIVATE")
            audit_output.write_bytes(b"OLD AUDIT")

            with self.assertRaises(TypeError):
                extractor._publish_json_transaction(
                    private_output,
                    {"new": "private"},
                    audit_output,
                    {"notJsonSerializable": object()},
                )

            self.assertEqual(private_output.read_bytes(), b"OLD PRIVATE")
            self.assertEqual(audit_output.read_bytes(), b"OLD AUDIT")
            self.assertEqual(
                sorted(path.name for path in root.iterdir()),
                ["audit.json", "private.json"],
            )

    def test_backup_cleanup_failure_after_commit_never_rolls_back_one_output(self):
        for failed_name in ("private.json", "audit.json"):
            with self.subTest(failed_backup=failed_name):
                with tempfile.TemporaryDirectory() as directory:
                    root = Path(directory)
                    private_output = root / "private.json"
                    audit_output = root / "audit.json"
                    private_output.write_bytes(b"OLD PRIVATE")
                    audit_output.write_bytes(b"OLD AUDIT")
                    real_unlink = Path.unlink
                    failed = False

                    def fail_backup_cleanup(path, *args, **kwargs):
                        nonlocal failed
                        if (
                            path.name.startswith(f".{failed_name}.bak-")
                            and not failed
                        ):
                            failed = True
                            raise OSError("injected backup cleanup failure")
                        return real_unlink(path, *args, **kwargs)

                    with mock.patch.object(
                        extractor.Path, "unlink", new=fail_backup_cleanup
                    ):
                        extractor._publish_json_transaction(
                            private_output,
                            {"new": "private"},
                            audit_output,
                            {"new": "audit"},
                        )

                    self.assertEqual(
                        json.loads(private_output.read_text(encoding="utf-8")),
                        {"new": "private"},
                    )
                    self.assertEqual(
                        json.loads(audit_output.read_text(encoding="utf-8")),
                        {"new": "audit"},
                    )
                    self.assertEqual(
                        sorted(path.name for path in root.iterdir()),
                        ["audit.json", "private.json"],
                    )

    def test_a_retry_cleans_a_backup_left_after_committed_cleanup_error(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            private_output = root / "private.json"
            audit_output = root / "audit.json"
            private_output.write_bytes(b"OLD PRIVATE")
            audit_output.write_bytes(b"OLD AUDIT")
            real_unlink = Path.unlink

            def always_fail_audit_backup_cleanup(path, *args, **kwargs):
                if path.name.startswith(".audit.json.bak-"):
                    raise OSError("persistent audit backup cleanup failure")
                return real_unlink(path, *args, **kwargs)

            with mock.patch.object(
                extractor.Path, "unlink", new=always_fail_audit_backup_cleanup
            ):
                with self.assertRaisesRegex(BaselineError, "pair was committed"):
                    extractor._publish_json_transaction(
                        private_output,
                        {"new": "private"},
                        audit_output,
                        {"new": "audit"},
                    )

            self.assertEqual(
                json.loads(private_output.read_text(encoding="utf-8")),
                {"new": "private"},
            )
            self.assertEqual(
                json.loads(audit_output.read_text(encoding="utf-8")),
                {"new": "audit"},
            )
            names_after_failure = sorted(path.name for path in root.iterdir())
            self.assertEqual(names_after_failure[1:], ["audit.json", "private.json"])
            self.assertTrue(names_after_failure[0].startswith(".audit.json.bak-"))

            extractor._publish_json_transaction(
                private_output,
                {"retry": "private"},
                audit_output,
                {"retry": "audit"},
            )

            self.assertEqual(
                json.loads(private_output.read_text(encoding="utf-8")),
                {"retry": "private"},
            )
            self.assertEqual(
                json.loads(audit_output.read_text(encoding="utf-8")),
                {"retry": "audit"},
            )
            self.assertEqual(
                sorted(path.name for path in root.iterdir()),
                ["audit.json", "private.json"],
            )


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

    def test_duplicate_base_ids_sort_by_complete_bbox_locator(self):
        def located_entry(x0):
            return {
                "headwordNormalized": "coat",
                "posRaw": "n",
                "posCodes": ["n"],
                "sourcePage": 7,
                "sourceColumn": "right",
                "sourceRowText": "coat (n)",
                "_lineBbox": [x0, 100.0, x0 + 40.0, 111.0],
            }

        right_first = assign_stable_ids([located_entry(360.0), located_entry(315.6)])
        left_first = assign_stable_ids([located_entry(315.6), located_entry(360.0)])
        for result in (right_first, left_first):
            by_x = {entry["_lineBbox"][0]: entry["stableId"] for entry in result}
            self.assertEqual(by_x[315.6], "coat::n::01")
            self.assertEqual(by_x[360.0], "coat::n::02")

    def test_duplicate_base_ids_reject_an_identical_source_locator(self):
        entry = {
            "headwordNormalized": "coat",
            "posRaw": "n",
            "posCodes": ["n"],
            "sourcePage": 7,
            "sourceColumn": "right",
            "sourceRowText": "coat (n)",
            "_lineBbox": [315.6, 100.0, 355.6, 111.0],
        }

        with self.assertRaisesRegex(extractor.BaselineError, "source locator"):
            assign_stable_ids([entry, copy.deepcopy(entry)])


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

    def test_compound_slash_and_trailing_preposition_do_not_create_aliases(self):
        driving_entries = assign_stable_ids(
            parse_entry_lines(
                ["driving/driver’s licence (n)"], page=9, column="left"
            )
        )
        self.assertEqual(
            match_topic_item("driving", driving_entries)["status"], "unmatched"
        )
        self.assertEqual(
            match_topic_item("driving/driver’s licence", driving_entries)["status"],
            "matched",
        )

        look_entries = assign_stable_ids(
            parse_entry_lines(["look (v)", "look for (phr v)"], page=13, column="left")
        )
        self.assertEqual(
            match_topic_item("look", look_entries)["stableIds"], ["look::v"]
        )
        self.assertEqual(
            match_topic_item("look", [look_entries[1]])["status"], "unmatched"
        )

    def test_safe_slash_aliases_still_map_independent_alternatives(self):
        entries = assign_stable_ids(
            parse_entry_lines(
                ["ad (n)", "advertisement (n)", "metre (n)", "listen (to) (v)"],
                page=10,
                column="left",
            )
        )

        ad_link = match_topic_item("ad / advertisement", entries)
        self.assertEqual(ad_link["status"], "multiMapped")
        self.assertEqual(ad_link["stableIds"], ["ad::n", "advertisement::n"])
        self.assertEqual(match_topic_item("metre/meter", entries)["status"], "matched")
        self.assertEqual(match_topic_item("listen to", entries)["status"], "matched")

    def test_trailing_slash_cells_merge_only_at_the_next_topic_row(self):
        near_cells = assemble_topic_cells(
            [
                {"text": "centimetre", "x0": 49.5, "top": 100.0},
                {"text": "/", "x0": 105.0, "top": 100.0},
                {"text": "centimeter", "x0": 49.5, "top": 114.5},
                {"text": "/", "x0": 105.0, "top": 114.5},
                {"text": "cm", "x0": 112.0, "top": 114.5},
            ]
        )
        far_cells = assemble_topic_cells(
            [
                {"text": "centimetre", "x0": 49.5, "top": 100.0},
                {"text": "/", "x0": 105.0, "top": 100.0},
                {"text": "centimeter", "x0": 49.5, "top": 150.0},
                {"text": "/", "x0": 105.0, "top": 150.0},
                {"text": "cm", "x0": 112.0, "top": 150.0},
            ]
        )

        self.assertEqual(
            [cell["text"] for cell in near_cells],
            ["centimetre / centimeter / cm"],
        )
        self.assertEqual(
            [cell["text"] for cell in far_cells],
            ["centimetre /", "centimeter / cm"],
        )


class SourceMetadataTest(unittest.TestCase):
    def test_parser_loads_the_committed_manifest_as_its_single_metadata_source(self):
        manifest_path = (
            Path(extractor.__file__).resolve().parents[2]
            / "data"
            / "sources"
            / "cambridge-a2-2025.json"
        )
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

        self.assertEqual(extractor.load_source_metadata(), manifest)
        self.assertEqual(extractor.SOURCE_METADATA, manifest)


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

    def test_official_topic_statuses_and_private_structure_digest_are_frozen(self):
        audit = extractor.build_audit(self.document)
        status_counts = {
            status: audit["topics"][status]
            for status in ("matched", "unmatched", "ambiguous", "multiMapped")
        }

        self.assertEqual(audit["topics"]["topicItems"], 1141)
        self.assertEqual(status_counts, extractor.EXPECTED_TOPIC_STATUS_COUNTS)
        self.assertEqual(
            self.document["privateStructureSha256"],
            extractor.EXPECTED_PRIVATE_STRUCTURE_SHA256,
        )
        self.assertEqual(
            audit["privateStructureSha256"],
            extractor.EXPECTED_PRIVATE_STRUCTURE_SHA256,
        )

    def test_content_baseline_rejects_a_green_identity_swap(self):
        tampered = copy.deepcopy(self.document)
        pos_addition = next(
            entry for entry in tampered["entries"] if entry["additionScope"] == "pos"
        )
        entry_addition = next(
            entry
            for entry in tampered["entries"]
            if entry["additionScope"] == "entry"
        )
        pos_addition["additionScope"] = "entry"
        entry_addition["additionScope"] = "pos"

        with self.assertRaises(extractor.BaselineError):
            extractor._validate_document(tampered)

    def test_content_baseline_rejects_a_topic_link_status_change(self):
        tampered = copy.deepcopy(self.document)
        link = next(
            link
            for topic in tampered["topics"]
            for link in topic["links"]
            if link["status"] == "matched"
        )
        link["status"] = "unmatched"

        with self.assertRaises(extractor.BaselineError):
            extractor._validate_document(tampered)

    def test_content_baseline_rejects_a_duplicate_stable_id(self):
        tampered = copy.deepcopy(self.document)
        tampered["entries"][1]["stableId"] = tampered["entries"][0]["stableId"]

        with self.assertRaises(extractor.BaselineError):
            extractor._validate_document(tampered)


if __name__ == "__main__":
    unittest.main()

import csv
import json
import tempfile
import unittest
from pathlib import Path

from tools.vocab.build_word_seed_levels import (
    build_level_modules,
    ContentDraftError,
    draft_seed,
    load_dictionary,
    main,
    render_level_module,
    validate_overrides,
)


FIELDNAMES = [
    "word",
    "phonetic",
    "definition",
    "translation",
    "pos",
    "collins",
    "oxford",
    "tag",
    "bnc",
    "frq",
    "exchange",
    "detail",
    "audio",
]


def selection_row(**overrides):
    row = {
        "gameCardId": "a2-aunt",
        "gameQuestionId": "a2-aunt",
        "headwordDisplay": "aunt",
        "spokenWord": "aunt",
        "acceptedSpellings": ["aunt"],
        "posRaw": "n",
        "sourceStableId": "aunt::n",
        "sourcePage": 4,
        "levelId": 11,
        "bandId": 2,
        "placementRepresentative": True,
        "reviewStatus": "reviewed",
    }
    row.update(overrides)
    return row


class BuildWordSeedLevelsTest(unittest.TestCase):
    def write_dictionary(self, rows):
        temporary = tempfile.TemporaryDirectory()
        path = Path(temporary.name) / "dictionary.csv"
        with path.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=FIELDNAMES)
            writer.writeheader()
            for row in rows:
                writer.writerow({field: row.get(field, "") for field in FIELDNAMES})
        self.addCleanup(temporary.cleanup)
        return path

    def test_dictionary_candidate_creates_a_static_original_seed(self):
        path = self.write_dictionary(
            [
                {
                    "word": "aunt",
                    "definition": "n. the sister of your father or mother",
                    "translation": "n. 阿姨, 姨妈, 舅妈, 姑妈",
                }
            ]
        )
        dictionary = load_dictionary(path, {"aunt"})

        seed = draft_seed(selection_row(), dictionary, {})

        self.assertEqual(seed[0:6], [
            "a2-aunt",
            "a2-aunt",
            "aunt",
            "n",
            "the sister of your father or mother",
            "阿姨",
        ])
        self.assertIn("aunt", seed[6].casefold())
        self.assertIn("sister", seed[6].casefold())
        self.assertNotIn("the word", seed[6].casefold())
        self.assertEqual(seed[7:], [
            "faith-life",
            "faith-life-level-11",
            "Faith-life context · original",
            [],
        ])

    def test_stable_id_override_controls_ambiguous_meaning_and_context(self):
        path = self.write_dictionary(
            [
                {
                    "word": "miss",
                    "definition": "n. a failure to hit\nv. fail to catch",
                    "translation": "n. 失误, 小姐\nv. 错过, 想念",
                }
            ]
        )
        dictionary = load_dictionary(path, {"miss"})
        row = selection_row(
            gameCardId="a2-miss",
            gameQuestionId="a2-miss-n",
            headwordDisplay="Miss",
            spokenWord="Miss",
            sourceStableId="miss::n",
        )
        overrides = {
            "miss::n": {
                "sense": "a title for an unmarried woman",
                "meaningZh": "小姐",
                "contextSentence": "Miss Green welcomes the children at church.",
            }
        }

        seed = draft_seed(row, dictionary, overrides)

        self.assertEqual(seed[4:7], [
            "a title for an unmarried woman",
            "小姐",
            "Miss Green welcomes the children at church.",
        ])

    def test_translation_only_dictionary_rows_keep_a_reviewable_fallback_sense(self):
        path = self.write_dictionary(
            [
                {
                    "word": "penfriend",
                    "translation": "n. <英>笔友",
                }
            ]
        )
        dictionary = load_dictionary(path, {"penfriend"})
        row = selection_row(
            gameCardId="a2-penfriend",
            gameQuestionId="a2-penfriend",
            headwordDisplay="penfriend",
            spokenWord="penfriend",
            sourceStableId="penfriend::n",
        )

        seed = draft_seed(row, dictionary, {})

        self.assertEqual(seed[4], "a Cambridge A2 noun used in everyday English")
        self.assertEqual(seed[5], "笔友")

    def test_literal_newline_markers_keep_part_of_speech_lines_separate(self):
        path = self.write_dictionary(
            [
                {
                    "word": "train",
                    "definition": "n. railway transport\\nv. teach a skill",
                    "translation": "n. 火车\\nv. 训练, 培训",
                }
            ]
        )
        dictionary = load_dictionary(path, {"train"})
        row = selection_row(
            gameCardId="a2-train",
            gameQuestionId="a2-train",
            headwordDisplay="train",
            spokenWord="train",
            posRaw="v",
            sourceStableId="train::v",
        )

        seed = draft_seed(row, dictionary, {})

        self.assertEqual(seed[4], "teach a skill")
        self.assertEqual(seed[5], "训练")

    def test_translation_only_adverb_is_not_mislabelled_as_an_adjective(self):
        path = self.write_dictionary(
            [{"word": "as well", "translation": "adv. 也"}]
        )
        dictionary = load_dictionary(path, {"as well"})
        row = selection_row(
            gameCardId="a2-as-well",
            gameQuestionId="a2-as-well",
            headwordDisplay="as well",
            spokenWord="as well",
            posRaw="adv",
            sourceStableId="as well::adv",
        )

        seed = draft_seed(row, dictionary, {})

        self.assertEqual(seed[4], "a Cambridge A2 adverb used in everyday English")

    def test_missing_dictionary_content_requires_an_explicit_override(self):
        with self.assertRaisesRegex(ContentDraftError, "MISSING_CONTENT_SOURCE:dvd player::n"):
            draft_seed(
                selection_row(
                    gameCardId="a2-dvd-player",
                    gameQuestionId="a2-dvd-player",
                    spokenWord="DVD player",
                    sourceStableId="dvd player::n",
                ),
                {},
                {},
            )

    def test_overrides_must_use_known_stable_ids_and_exact_fields(self):
        validate_overrides(
            [selection_row()],
            {"aunt::n": {"sense": "a relative", "meaningZh": "阿姨"}},
        )
        with self.assertRaisesRegex(ContentDraftError, "UNKNOWN_CONTENT_OVERRIDE:bad::n"):
            validate_overrides(
                [selection_row()],
                {"bad::n": {"sense": "bad", "meaningZh": "坏"}},
            )
        with self.assertRaisesRegex(ContentDraftError, "INVALID_OVERRIDE_FIELDS:aunt::n"):
            validate_overrides(
                [selection_row()],
                {"aunt::n": {"meaningZh": "阿姨", "extra": True}},
            )

    def test_cli_rejects_duplicate_json_override_keys(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        root = Path(temporary.name)
        selection_path = root / "selection.json"
        selection_path.write_text("[]\n", encoding="utf-8")
        dictionary_path = self.write_dictionary([])
        overrides_path = root / "overrides.json"
        overrides_path.write_text(
            '{"aunt::n": {}, "aunt::n": {}}\n', encoding="utf-8"
        )

        with self.assertRaisesRegex(ContentDraftError, "DUPLICATE_JSON_KEY:aunt::n"):
            main(
                [
                    "--selection",
                    str(selection_path),
                    "--dictionary",
                    str(dictionary_path),
                    "--overrides",
                    str(overrides_path),
                    "--output-dir",
                    str(root / "levels"),
                    "--from-level",
                    "11",
                    "--to-level",
                    "11",
                ]
            )

    def test_renderer_emits_a_deterministic_level_module(self):
        seed = [
            "a2-aunt",
            "a2-aunt",
            "aunt",
            "n",
            "a parent's sister",
            "姑妈",
            "Mia's aunt helps at church.",
            "faith-life",
            "faith-life-level-11",
            "Faith-life context · original",
            [],
        ]

        rendered = render_level_module(11, 30, [seed])

        self.assertIn('import { defineFullLevelSeeds } from "./define";', rendered)
        self.assertIn("defineFullLevelSeeds(11, 30, [", rendered)
        self.assertIn("Mia's aunt helps at church.", rendered)
        self.assertTrue(rendered.endswith("] as const);\n"))

    def test_level_builder_writes_only_the_requested_static_modules(self):
        path = self.write_dictionary(
            [
                {
                    "word": "aunt",
                    "definition": "n. the sister of your father or mother",
                    "translation": "n. 阿姨",
                }
            ]
        )
        dictionary = load_dictionary(path, {"aunt"})
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        output_dir = Path(temporary.name)

        written = build_level_modules(
            [selection_row()],
            dictionary,
            {},
            output_dir,
            {11: 1},
        )

        self.assertEqual(written, [output_dir / "level-11.ts"])
        self.assertTrue((output_dir / "level-11.ts").is_file())
        self.assertFalse((output_dir / "level-12.ts").exists())
        self.assertIn(
            "defineFullLevelSeeds(11, 1, [",
            (output_dir / "level-11.ts").read_text(encoding="utf-8"),
        )

    def test_cli_builds_an_official_capacity_level(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        root = Path(temporary.name)
        selection = []
        dictionary_rows = []
        for index in range(30):
            word = f"item{index}"
            selection.append(
                selection_row(
                    gameCardId=f"a2-{word}",
                    gameQuestionId=f"a2-{word}",
                    headwordDisplay=word,
                    spokenWord=word,
                    acceptedSpellings=[word],
                    sourceStableId=f"{word}::n",
                )
            )
            dictionary_rows.append(
                {
                    "word": word,
                    "definition": f"n. a practice item numbered {index}",
                    "translation": f"n. 项目{index}",
                }
            )
        selection_path = root / "selection.json"
        selection_path.write_text(
            json.dumps(selection, ensure_ascii=False), encoding="utf-8"
        )
        dictionary_path = self.write_dictionary(dictionary_rows)
        overrides_path = root / "overrides.json"
        overrides_path.write_text("{}\n", encoding="utf-8")
        output_dir = root / "levels"

        result = main(
            [
                "--selection",
                str(selection_path),
                "--dictionary",
                str(dictionary_path),
                "--overrides",
                str(overrides_path),
                "--output-dir",
                str(output_dir),
                "--from-level",
                "11",
                "--to-level",
                "11",
            ]
        )

        self.assertEqual(result, 0)
        self.assertTrue((output_dir / "level-11.ts").is_file())


if __name__ == "__main__":
    unittest.main()

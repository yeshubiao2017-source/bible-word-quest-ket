#!/usr/bin/env python3
"""Build static post-pilot word-seed modules from reviewed source rows."""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import tempfile
from pathlib import Path
from typing import Any, Iterable

try:
    from tools.vocab.build_full_curriculum import level_card_capacities
except ModuleNotFoundError:  # pragma: no cover - direct script execution
    from build_full_curriculum import level_card_capacities


class ContentDraftError(RuntimeError):
    """Raised when a source row cannot produce reviewable static content."""


Dictionary = dict[str, dict[str, str]]
_OVERRIDE_FIELDS = frozenset(
    {"sense", "meaningZh", "contextSentence", "storyGlosses"}
)


def load_dictionary(path: Path, wanted: set[str] | None = None) -> Dictionary:
    requested = {word.casefold() for word in wanted} if wanted is not None else None
    entries: Dictionary = {}
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            word = (row.get("word") or "").strip()
            key = word.casefold()
            if not key or (requested is not None and key not in requested):
                continue
            entries.setdefault(
                key,
                {
                    "word": word,
                    "definition": (row.get("definition") or "").strip(),
                    "translation": (row.get("translation") or "").strip(),
                },
            )
            if requested is not None and requested <= entries.keys():
                break
    return entries


def _preferred_markers(pos_raw: str) -> tuple[str, ...]:
    pos = pos_raw.casefold().strip()
    if pos.startswith("mv") or "modal" in pos or pos.startswith("auxiliary"):
        return ("aux", "v", "vt", "vi")
    if pos.startswith("phr v") or pos.startswith("v") or "& v" in pos:
        return ("v", "vt", "vi")
    if pos.startswith("adv"):
        return ("adv", "r")
    if pos.startswith("adj") or pos == "a":
        return ("adj", "a")
    if pos.startswith("prep"):
        return ("prep",)
    if pos.startswith("pron"):
        return ("pron",)
    if pos.startswith("det"):
        return ("det",)
    if pos.startswith("conj"):
        return ("conj",)
    if pos.startswith("exclam"):
        return ("int", "exclam")
    return ("n",)


def _split_tagged_lines(value: str) -> list[tuple[str, str]]:
    lines: list[tuple[str, str]] = []
    for raw_line in value.replace("\\n", "\n").splitlines():
        line = raw_line.strip()
        if not line:
            continue
        match = re.match(r"^([A-Za-z]+)\.?(?:\s+|$)(.*)$", line)
        if match:
            lines.append((match.group(1).casefold(), match.group(2).strip()))
        else:
            lines.append(("", line))
    return lines


def _select_tagged_text(value: str, pos_raw: str) -> str:
    lines = _split_tagged_lines(value)
    for marker in _preferred_markers(pos_raw):
        for line_marker, text in lines:
            if line_marker == marker and text:
                return text
    return next((text for _, text in lines if text), "")


def _concise_chinese(value: str) -> str:
    for candidate in re.split(r"[,，;；]", value):
        cleaned = candidate.strip(" .")
        cleaned = re.sub(r"^(?:<[^>]+>|\[[^]]+\]|\([^)]*\))+\s*", "", cleaned)
        if re.search(r"[\u3400-\u9fff]", cleaned):
            return cleaned
    return ""


def _part_of_speech_label(pos_raw: str) -> str:
    marker = _preferred_markers(pos_raw)[0]
    return {
        "n": "noun",
        "v": "verb",
        "vt": "verb",
        "vi": "verb",
        "aux": "modal verb",
        "adj": "adjective",
        "a": "adjective",
        "adv": "adverb",
        "r": "adverb",
        "prep": "preposition",
        "pron": "pronoun",
        "det": "determiner",
        "conj": "conjunction",
        "int": "exclamation",
        "exclam": "exclamation",
    }.get(marker, "entry")


def _concise_english_sense(value: str) -> str:
    sense = re.sub(r"\s+", " ", value).strip(" .")
    sense = sense.split(";", 1)[0].strip(" .")
    if len(sense) > 140:
        comma = sense.find(",")
        if 40 <= comma <= 140:
            sense = sense[:comma]
        else:
            words = sense.split()
            sense = " ".join(words[:22])
    return sense.strip(" .")


def _original_context(word: str, pos_raw: str, sense: str) -> str:
    lower_pos = pos_raw.casefold()
    if lower_pos.startswith("exclam"):
        return f"Mia used “{word}” to express this idea: {sense}."
    if lower_pos.startswith("mv") or "modal" in lower_pos:
        return f"In a family story, “{word}” is used this way: {sense}."
    if lower_pos.startswith("v") or lower_pos.startswith("phr v"):
        return f"In a family story, “{word}” describes an action: {sense}."
    if lower_pos.startswith("adj"):
        return f"In a family story, “{word}” describes someone or something: {sense}."
    if lower_pos.startswith(("adv", "prep", "pron", "det", "conj")):
        return f"Mia used “{word}” in a family story to show this idea: {sense}."
    return f"In a family story, “{word}” refers to {sense}."


def draft_seed(
    row: dict[str, Any],
    dictionary: Dictionary,
    overrides: dict[str, dict[str, Any]],
) -> list[Any]:
    stable_id = str(row["sourceStableId"])
    word = str(row["spokenWord"])
    pos_raw = str(row["posRaw"])
    override = overrides.get(stable_id, {})
    dictionary_entry = dictionary.get(word.casefold())

    sense = str(override.get("sense", "")).strip()
    meaning_zh = str(override.get("meaningZh", "")).strip()
    if dictionary_entry is not None:
        meaning_zh = meaning_zh or _concise_chinese(
            _select_tagged_text(dictionary_entry["translation"], pos_raw)
        )
        sense = sense or _concise_english_sense(
            _select_tagged_text(dictionary_entry["definition"], pos_raw)
        )
        if not sense and meaning_zh:
            sense = (
                f"a Cambridge A2 {_part_of_speech_label(pos_raw)} "
                "used in everyday English"
            )
    if not sense or not meaning_zh:
        raise ContentDraftError(f"MISSING_CONTENT_SOURCE:{stable_id}")

    context = str(override.get("contextSentence", "")).strip()
    context = context or _original_context(word, pos_raw, sense)
    return [
        str(row["gameQuestionId"]),
        str(row["gameCardId"]),
        word,
        pos_raw,
        sense,
        meaning_zh,
        context,
        "faith-life",
        f"faith-life-level-{int(row['levelId'])}",
        "Faith-life context · original",
        list(override.get("storyGlosses", [])),
    ]


def render_level_module(
    level_id: int,
    expected_card_count: int,
    seeds: Iterable[list[Any]],
) -> str:
    rendered_rows = [
        f"  {json.dumps(seed, ensure_ascii=False)}," for seed in seeds
    ]
    rows = "\n".join(rendered_rows)
    return (
        'import { defineFullLevelSeeds } from "./define";\n\n'
        f"export const LEVEL_{level_id:02d}_SEEDS = defineFullLevelSeeds("
        f"{level_id}, {expected_card_count}, [\n{rows}\n] as const);\n"
    )


def build_level_modules(
    selection: Iterable[dict[str, Any]],
    dictionary: Dictionary,
    overrides: dict[str, dict[str, Any]],
    output_dir: Path,
    level_capacities: dict[int, int],
) -> list[Path]:
    rows_by_level = {level_id: [] for level_id in level_capacities}
    for row in selection:
        level_id = int(row["levelId"])
        if level_id in rows_by_level:
            rows_by_level[level_id].append(row)

    output_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    for level_id, expected_card_count in level_capacities.items():
        rows = rows_by_level[level_id]
        actual_card_count = len({str(row["gameCardId"]) for row in rows})
        if actual_card_count != expected_card_count:
            raise ContentDraftError(
                f"LEVEL_CARD_COUNT:{level_id}:{actual_card_count}:{expected_card_count}"
            )
        seeds = [draft_seed(row, dictionary, overrides) for row in rows]
        rendered = render_level_module(level_id, expected_card_count, seeds)
        destination = output_dir / f"level-{level_id:02d}.ts"
        with tempfile.NamedTemporaryFile(
            "w",
            encoding="utf-8",
            dir=output_dir,
            prefix=f".{destination.name}.",
            delete=False,
        ) as handle:
            handle.write(rendered)
            temporary = Path(handle.name)
        os.replace(temporary, destination)
        written.append(destination)
    return written


def validate_overrides(
    selection: Iterable[dict[str, Any]],
    overrides: dict[str, dict[str, Any]],
) -> None:
    source_ids = {str(row["sourceStableId"]) for row in selection}
    for stable_id, value in overrides.items():
        if stable_id not in source_ids:
            raise ContentDraftError(f"UNKNOWN_CONTENT_OVERRIDE:{stable_id}")
        if not isinstance(value, dict) or set(value) - _OVERRIDE_FIELDS:
            raise ContentDraftError(f"INVALID_OVERRIDE_FIELDS:{stable_id}")


def _strict_object(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise ContentDraftError(f"DUPLICATE_JSON_KEY:{key}")
        result[key] = value
    return result


def _read_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle, object_pairs_hook=_strict_object)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--selection", type=Path, required=True)
    parser.add_argument("--dictionary", type=Path, required=True)
    parser.add_argument("--overrides", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--from-level", type=int, default=11)
    parser.add_argument("--to-level", type=int, default=49)
    args = parser.parse_args(argv)
    if not 11 <= args.from_level <= args.to_level <= 49:
        parser.error("levels must satisfy 11 <= from <= to <= 49")

    selection = _read_json(args.selection)
    overrides = _read_json(args.overrides)
    if not isinstance(selection, list):
        raise ContentDraftError("INVALID_SELECTION")
    if not isinstance(overrides, dict):
        raise ContentDraftError("INVALID_OVERRIDES")
    validate_overrides(selection, overrides)
    selected_rows = [
        row
        for row in selection
        if isinstance(row, dict)
        and args.from_level <= int(row.get("levelId", 0)) <= args.to_level
    ]
    wanted = {str(row["spokenWord"]).casefold() for row in selected_rows}
    dictionary = load_dictionary(args.dictionary, wanted)
    capacities = level_card_capacities()
    requested_capacities = {
        level_id: capacities[level_id]
        for level_id in range(args.from_level, args.to_level + 1)
    }
    written = build_level_modules(
        selected_rows,
        dictionary,
        overrides,
        args.output_dir,
        requested_capacities,
    )
    print(
        f"Bible Word Quest content: {len(selected_rows)} questions, "
        f"{len(written)} level modules"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

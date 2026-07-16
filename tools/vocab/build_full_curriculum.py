#!/usr/bin/env python3
"""Build the committed Bible Word Quest curriculum mapping from the private master."""

from __future__ import annotations

import argparse
import copy
import json
import os
import re
import tempfile
import unicodedata
from collections import defaultdict
from pathlib import Path
from typing import Any, Iterable, Sequence


TOPIC_ORDER = (
    "Family and Friends",
    "House and Home",
    "Education",
    "Food and Drink",
    "Colours",
    "Time",
    "Places: Buildings",
    "Places: Town and City",
    "Places: Countryside",
    "The Natural World",
    "Weather",
    "Clothes and Accessories",
    "Health, Medicine and Exercise",
    "Hobbies and Leisure",
    "Sport",
    "Entertainment and Media",
    "Appliances",
    "Communication and Technology",
    "Travel and Transport",
    "Shopping",
    "Services",
    "Work and Jobs",
    "Documents and Texts",
    "Measurements",
    "Personal Feelings, Opinions and Experiences (adjectives)",
)


class CurriculumError(RuntimeError):
    """Raised when source data cannot produce the approved curriculum."""


def level_card_capacities() -> dict[int, int]:
    capacities = {level: 25 for level in range(1, 11)}
    capacities.update({level: 30 for level in range(11, 21)})
    capacities.update({level: 35 for level in range(21, 31)})
    capacities.update({level: 40 for level in range(31, 41)})
    capacities.update({level: 50 for level in range(41, 49)})
    capacities[49] = 22
    return capacities


def band_for_level(level_id: int) -> int:
    if not isinstance(level_id, int) or isinstance(level_id, bool):
        raise CurriculumError("INVALID_LEVEL_ID")
    if level_id < 1 or level_id > 49:
        raise CurriculumError("INVALID_LEVEL_ID")
    return min(5, (level_id - 1) // 10 + 1)


def slugify_headword(headword: str) -> str:
    normalized = unicodedata.normalize("NFKD", headword)
    normalized = normalized.replace("’", "'").replace("‘", "'").casefold()
    slug = re.sub(r"[^a-z0-9]+", "-", normalized).strip("-")
    if not slug:
        raise ValueError("EMPTY_HEADWORD_SLUG")
    return slug


_PARENTHETICAL_SPELLING_ALIASES = {"cm", "kg", "km", "tv", "£"}


def _collapse_word_form(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def _segment_word_forms(segment: str) -> list[str]:
    segment = segment.replace("’", "'").replace("‘", "'").strip()
    embedded = re.compile(r"(?<=[A-Za-z])\(([A-Za-z]+)\)")
    without_embedded = embedded.sub("", segment)
    preferred = embedded.sub(lambda match: match.group(1), segment)
    parenthetical = re.findall(r"\(([^()]*)\)", preferred)
    preferred = _collapse_word_form(re.sub(r"\([^()]*\)", " ", preferred))
    alternate = _collapse_word_form(
        re.sub(r"\([^()]*\)", " ", without_embedded)
    )

    forms = [preferred]
    if alternate and alternate != preferred:
        forms.append(alternate)
    for raw_alias in parenthetical:
        alias = _collapse_word_form(raw_alias)
        if (
            alias.casefold() in _PARENTHETICAL_SPELLING_ALIASES
            and alias not in forms
        ):
            forms.append(alias)
    return [form for form in forms if form]


def _word_forms(headword: str) -> tuple[str, list[str]]:
    forms: list[str] = []
    segment_groups = [
        _segment_word_forms(segment) for segment in headword.split("/")
    ]
    if len(segment_groups) > 1 and segment_groups[0] and segment_groups[1]:
        first = segment_groups[0][0]
        second = segment_groups[1][0]
        if " " not in first and " " in second:
            shared_noun = second.rsplit(" ", 1)[1]
            if (
                first.casefold() == "driving"
                and shared_noun.casefold() == "licence"
            ):
                segment_groups[0][0] = f"{first} {shared_noun}"

    for segment_index, segment_forms in enumerate(segment_groups):
        if segment_index > 0 and forms and " " in forms[0]:
            prefix = forms[0].rsplit(" ", 1)[0]
            segment_forms = [
                f"{prefix} {form}" if " " not in form else form
                for form in segment_forms
            ]
        for form in segment_forms:
            if form not in forms:
                forms.append(form)
    if not forms:
        raise CurriculumError("EMPTY_SPOKEN_WORD")
    return forms[0], forms


def _source_order(entry: dict[str, Any]) -> tuple[Any, ...]:
    return (
        int(entry.get("sourcePage", 0)),
        0 if entry.get("sourceColumn") == "left" else 1,
        str(entry.get("stableId", "")),
    )


def _entry_groups(entries: Sequence[dict[str, Any]]) -> list[list[dict[str, Any]]]:
    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for source_index, raw_entry in enumerate(entries):
        if not isinstance(raw_entry, dict):
            raise CurriculumError(f"INVALID_MASTER_ENTRY:{source_index}")
        entry = copy.deepcopy(raw_entry)
        stable_id = entry.get("stableId")
        normalized = entry.get("headwordNormalized")
        if not isinstance(stable_id, str) or not stable_id:
            raise CurriculumError(f"INVALID_MASTER_STABLE_ID:{source_index}")
        if not isinstance(normalized, str) or not normalized:
            raise CurriculumError(f"INVALID_MASTER_HEADWORD:{stable_id}")
        entry["_sourceIndex"] = source_index
        grouped[normalized].append(entry)
    return [
        sorted(group, key=lambda entry: int(entry["_sourceIndex"]))
        for _, group in sorted(
            grouped.items(),
            key=lambda item: min(int(entry["_sourceIndex"]) for entry in item[1]),
        )
    ]


def _topic_ranks(master: dict[str, Any]) -> dict[str, int]:
    title_rank = {title: index for index, title in enumerate(TOPIC_ORDER)}
    ranks: dict[str, int] = {}
    topics = master.get("topics", [])
    if not isinstance(topics, list):
        raise CurriculumError("INVALID_MASTER_TOPICS")
    for topic in topics:
        if not isinstance(topic, dict):
            raise CurriculumError("INVALID_MASTER_TOPIC")
        rank = title_rank.get(str(topic.get("title", "")), len(TOPIC_ORDER))
        links = topic.get("links", [])
        if not isinstance(links, list):
            raise CurriculumError("INVALID_MASTER_TOPIC_LINKS")
        for link in links:
            if not isinstance(link, dict):
                raise CurriculumError("INVALID_MASTER_TOPIC_LINK")
            stable_ids = link.get("stableIds", [])
            if not isinstance(stable_ids, list):
                raise CurriculumError("INVALID_MASTER_TOPIC_STABLE_IDS")
            for stable_id in stable_ids:
                if isinstance(stable_id, str):
                    ranks[stable_id] = min(rank, ranks.get(stable_id, rank))
    return ranks


def _difficulty_key(
    group: Sequence[dict[str, Any]], topic_ranks: dict[str, int]
) -> tuple[Any, ...]:
    first = group[0]
    normalized = str(first["headwordNormalized"])
    topic_rank = min(
        (topic_ranks.get(str(entry["stableId"]), len(TOPIC_ORDER) + 1) for entry in group),
        default=len(TOPIC_ORDER) + 1,
    )
    entry_type = str(first.get("entryType", "word"))
    type_rank = {"word": 0, "phrase": 1, "phrasalVerb": 2}.get(entry_type, 3)
    word_count = len(re.findall(r"[A-Za-z0-9]+", normalized))
    return (
        topic_rank,
        type_rank,
        word_count,
        len(normalized),
        normalized,
        _source_order(first),
    )


def _allocate_card_id(base: str, used: set[str]) -> str:
    if base not in used:
        used.add(base)
        return base
    suffix = 2
    while f"{base}-{suffix}" in used:
        suffix += 1
    card_id = f"{base}-{suffix}"
    used.add(card_id)
    return card_id


def _question_suffix(stable_id: str) -> str:
    parts = stable_id.split("::")[1:]
    suffix = slugify_headword("-".join(parts)) if parts else "variant"
    return suffix


def _allocate_question_id(base: str, used: set[str]) -> str:
    if base not in used:
        used.add(base)
        return base
    suffix = 2
    while f"{base}-{suffix}" in used:
        suffix += 1
    question_id = f"{base}-{suffix}"
    used.add(question_id)
    return question_id


def _level_assignments(
    groups: Sequence[Sequence[dict[str, Any]]],
    existing_by_stable_id: dict[str, dict[str, Any]],
    topic_ranks: dict[str, int],
) -> dict[str, int]:
    assignments: dict[str, int] = {}
    remaining: list[Sequence[dict[str, Any]]] = []
    for group in groups:
        normalized = str(group[0]["headwordNormalized"])
        existing_levels = {
            int(existing_by_stable_id[str(entry["stableId"])]["levelId"])
            for entry in group
            if str(entry["stableId"]) in existing_by_stable_id
        }
        if len(existing_levels) > 1:
            raise CurriculumError(f"EXISTING_GROUP_LEVEL_MISMATCH:{normalized}")
        if existing_levels:
            assignments[normalized] = next(iter(existing_levels))
        else:
            remaining.append(group)

    remaining.sort(key=lambda group: _difficulty_key(group, topic_ranks))
    remaining_index = 0
    capacities = level_card_capacities()
    for level_id in range(11, 50):
        for _ in range(capacities[level_id]):
            if remaining_index >= len(remaining):
                break
            group = remaining[remaining_index]
            assignments[str(group[0]["headwordNormalized"])] = level_id
            remaining_index += 1
    if remaining_index < len(remaining):
        raise CurriculumError(
            f"CURRICULUM_CAPACITY_EXCEEDED:{len(remaining) - remaining_index}"
        )
    return assignments


def select_placement_representatives(
    rows: Sequence[dict[str, Any]],
) -> list[dict[str, Any]]:
    selected = [copy.deepcopy(row) for row in rows]
    for row in selected:
        row["placementRepresentative"] = False

    card_rows_by_band: dict[int, list[tuple[str, int]]] = defaultdict(list)
    seen_cards: set[str] = set()
    for index, row in enumerate(selected):
        card_id = row.get("gameCardId")
        band_id = row.get("bandId")
        if not isinstance(card_id, str) or not isinstance(band_id, int):
            raise CurriculumError("INVALID_PLACEMENT_ROW")
        if card_id not in seen_cards:
            card_rows_by_band[band_id].append((card_id, index))
            seen_cards.add(card_id)

    for band_id in range(1, 6):
        candidates = card_rows_by_band.get(band_id, [])
        if len(candidates) < 10:
            raise CurriculumError(f"PLACEMENT_BAND_TOO_SMALL:{band_id}")
        positions = [round(index * (len(candidates) - 1) / 9) for index in range(10)]
        if len(set(positions)) != 10:
            raise CurriculumError(f"PLACEMENT_POSITIONS_COLLIDE:{band_id}")
        for position in positions:
            _, row_index = candidates[position]
            selected[row_index]["placementRepresentative"] = True
    return selected


def build_rows(
    master: dict[str, Any], existing_selection: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    if not isinstance(master, dict) or not isinstance(master.get("entries"), list):
        raise CurriculumError("INVALID_MASTER")
    if not isinstance(existing_selection, list):
        raise CurriculumError("INVALID_EXISTING_SELECTION")

    entries = master["entries"]
    groups = _entry_groups(entries)
    existing_by_stable_id: dict[str, dict[str, Any]] = {}
    for index, raw_row in enumerate(existing_selection):
        if not isinstance(raw_row, dict):
            raise CurriculumError(f"INVALID_EXISTING_ROW:{index}")
        stable_id = raw_row.get("sourceStableId")
        if not isinstance(stable_id, str) or stable_id in existing_by_stable_id:
            raise CurriculumError(f"INVALID_EXISTING_STABLE_ID:{index}")
        existing_by_stable_id[stable_id] = copy.deepcopy(raw_row)

    master_stable_ids = {str(entry["stableId"]) for entry in entries}
    missing_existing = set(existing_by_stable_id) - master_stable_ids
    if missing_existing:
        raise CurriculumError(
            "EXISTING_SOURCE_MISSING:" + ",".join(sorted(missing_existing))
        )

    topic_ranks = _topic_ranks(master)
    assignments = _level_assignments(groups, existing_by_stable_id, topic_ranks)
    used_card_ids = {
        str(row["gameWordId"])
        for row in existing_selection
        if isinstance(row.get("gameWordId"), str)
    }
    used_question_ids: set[str] = set()
    rows: list[dict[str, Any]] = []

    for group in groups:
        normalized = str(group[0]["headwordNormalized"])
        existing_rows = [
            existing_by_stable_id[str(entry["stableId"])]
            for entry in group
            if str(entry["stableId"]) in existing_by_stable_id
        ]
        existing_card_ids = {str(row["gameWordId"]) for row in existing_rows}
        if len(existing_card_ids) > 1:
            raise CurriculumError(f"EXISTING_GROUP_CARD_MISMATCH:{normalized}")
        if existing_card_ids:
            card_id = next(iter(existing_card_ids))
        else:
            card_id = _allocate_card_id(f"a2-{slugify_headword(normalized)}", used_card_ids)

        level_id = assignments[normalized]
        band_id = band_for_level(level_id)
        multiple_variants = len(group) > 1
        for entry in group:
            stable_id = str(entry["stableId"])
            existing = existing_by_stable_id.get(stable_id)
            if existing is not None:
                question_id = _allocate_question_id(str(existing["gameWordId"]), used_question_ids)
            elif multiple_variants:
                question_id = _allocate_question_id(
                    f"{card_id}-{_question_suffix(stable_id)}", used_question_ids
                )
            else:
                question_id = _allocate_question_id(card_id, used_question_ids)
            headword = str(entry["headwordDisplay"])
            spoken_word, accepted_spellings = _word_forms(headword)
            rows.append(
                {
                    "gameCardId": card_id,
                    "gameQuestionId": question_id,
                    "headwordDisplay": headword,
                    "spokenWord": spoken_word,
                    "acceptedSpellings": accepted_spellings,
                    "posRaw": str(entry["posRaw"]),
                    "sourceStableId": stable_id,
                    "sourcePage": int(entry["sourcePage"]),
                    "levelId": level_id,
                    "bandId": band_id,
                    "placementRepresentative": False,
                    "reviewStatus": "reviewed",
                    "_sourceIndex": int(entry["_sourceIndex"]),
                }
            )

    rows.sort(key=lambda row: (int(row["levelId"]), int(row["_sourceIndex"])))
    for row in rows:
        row.pop("_sourceIndex")
    bands = {int(row["bandId"]) for row in rows}
    if bands == {1, 2, 3, 4, 5}:
        rows = select_placement_representatives(rows)
    return rows


def validate_rows(rows: list[dict[str, Any]], master: dict[str, Any]) -> None:
    entries = master.get("entries")
    if not isinstance(entries, list):
        raise CurriculumError("INVALID_MASTER")
    source_ids = [str(entry.get("stableId")) for entry in entries]
    row_source_ids = [str(row.get("sourceStableId")) for row in rows]
    question_ids = [str(row.get("gameQuestionId")) for row in rows]
    card_ids = [str(row.get("gameCardId")) for row in rows]
    checks = (
        (len(rows) == 1727, "INVALID_SOURCE_ROW_COUNT"),
        (len(set(question_ids)) == 1727, "INVALID_QUESTION_ID_COUNT"),
        (len(set(card_ids)) == 1722, "INVALID_CARD_ID_COUNT"),
        (len(set(row_source_ids)) == 1727, "INVALID_SOURCE_ID_COUNT"),
        (set(row_source_ids) == set(source_ids), "SOURCE_ID_SET_MISMATCH"),
    )
    for valid, message in checks:
        if not valid:
            raise CurriculumError(message)

    capacities = level_card_capacities()
    for level_id, expected in capacities.items():
        actual = len(
            {
                str(row["gameCardId"])
                for row in rows
                if int(row["levelId"]) == level_id
            }
        )
        if actual != expected:
            raise CurriculumError(
                f"LEVEL_CARD_COUNT:{level_id}:{actual}:{expected}"
            )
    for band_id in range(1, 6):
        actual = sum(
            row.get("placementRepresentative") is True
            for row in rows
            if int(row["bandId"]) == band_id
        )
        if actual != 10:
            raise CurriculumError(f"PLACEMENT_COUNT:{band_id}:{actual}:10")


def _read_json(path: str | Path) -> Any:
    with Path(path).open(encoding="utf-8") as handle:
        return json.load(handle)


def _write_json_atomic(path: str | Path, payload: Any) -> None:
    destination = Path(path)
    destination.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary_name = tempfile.mkstemp(
        dir=destination.parent, prefix=f".{destination.name}.tmp-"
    )
    temporary = Path(temporary_name)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as handle:
            json.dump(payload, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, destination)
    except BaseException:
        temporary.unlink(missing_ok=True)
        raise


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--master", required=True)
    parser.add_argument("--existing", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args(argv)

    master = _read_json(args.master)
    existing = _read_json(args.existing)
    rows = build_rows(master, existing)
    validate_rows(rows, master)
    _write_json_atomic(args.output, rows)
    print(
        f"Bible Word Quest curriculum: {len(rows)} source rows, "
        f"{len({row['gameCardId'] for row in rows})} cards, "
        f"{len({row['levelId'] for row in rows})} levels"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

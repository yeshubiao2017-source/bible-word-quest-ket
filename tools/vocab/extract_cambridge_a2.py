#!/usr/bin/env python3
"""Extract and audit the Cambridge A2 Key August 2025 vocabulary PDF.

The official PDF and the complete structured extract are local, ignored inputs and
outputs.  Git only receives this reproducible extractor, source metadata, tests,
and a count/exception audit that does not reproduce the complete vocabulary list.
"""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any, Iterable, Sequence

import pdfplumber


EXPECTED_SHA256 = "2abe174d067cd17ffa061cfc4bbbc0e5a55185ac696a5ef8ba49372c753a3ad6"
EXPECTED_PAGE_COUNT = 32
EXPECTED_ENTRY_ROWS = 1727
EXPECTED_NORMALIZED_HEADWORDS = 1722
EXPECTED_GREEN_RECTANGLES = 38
EXPECTED_ENTRY_ADDITIONS = 37
EXPECTED_POS_ADDITIONS = 1
EXPECTED_TOPIC_TITLES = 25

ALPHABETICAL_PAGES = range(4, 24)
TOPIC_PAGES = range(25, 33)
TOPIC_COLUMN_STARTS = (49.5, 181.1, 313.4, 445.4)

SOURCE_METADATA = {
    "id": "cambridge-a2-key-vocabulary-2025-08",
    "officialPreparationPage": (
        "https://www.cambridgeenglish.org/exams-and-tests/qualifications/key/preparation/"
    ),
    "pdfUrl": (
        "https://www.cambridgeenglish.org/Images/506886-a2-key-2020-vocabulary-list.pdf"
    ),
    "title": "A2 Key and A2 Key for Schools Vocabulary List",
    "version": "August 2025",
    "copyright": "© UCLES 2025",
    "pageCount": EXPECTED_PAGE_COUNT,
    "sha256": EXPECTED_SHA256,
    "downloadedAt": "2026-07-12",
    "redistributionNotice": (
        "该 PDF 可从官方网页公开下载，但公开下载不等于允许再分发；"
        "仓库不提交 PDF 或完整抽取词表。"
    ),
}

_POS_ALIASES = {
    "mv": "modal v",
    "modal verb": "modal v",
    "av": "auxiliary v",
}
_ALLOWED_POS_CODES = {
    "n",
    "v",
    "adj",
    "adv",
    "prep",
    "pron",
    "det",
    "conj",
    "exclam",
    "mv",
    "modal v",
    "modal verb",
    "av",
    "auxiliary v",
    "phr v",
    "number",
    "ordinal number",
    "n pl",
    "prep phr",
    "unc n",
}
_PARENTHESIS_RE = re.compile(r"\(([^()]*)\)")
_REGIONAL_RE = re.compile(r"\((Br Eng|Am Eng)([^()]*)\)", re.IGNORECASE)
_OPTIONAL_FUNCTION_WORDS = {"at", "for", "in", "on", "past", "to", "with"}


class BaselineError(RuntimeError):
    """Raised when the input no longer matches the audited official PDF."""


def _collapse_spaces(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def normalize_headword(text: str) -> str:
    """Normalize a headword for duplicate detection without losing variants."""

    normalized = unicodedata.normalize("NFKC", text)
    normalized = normalized.replace("’", "'").replace("‘", "'")
    normalized = _collapse_spaces(normalized)
    normalized = re.sub(r"\s*/\s*", "/", normalized)
    return normalized.casefold()


def _parse_pos_group(content: str) -> list[str] | None:
    raw = _collapse_spaces(content).casefold()
    core = re.split(r"\s+[–—-]\s+", raw, maxsplit=1)[0]
    parts = [part.strip() for part in re.split(r"\s*(?:,|&)\s*", core)]
    if not parts or any(part not in _ALLOWED_POS_CODES for part in parts):
        return None
    return [_POS_ALIASES.get(part, part) for part in parts]


def _find_pos_match(text: str) -> tuple[re.Match[str], list[str]] | None:
    for match in _PARENTHESIS_RE.finditer(text):
        if not text[: match.start()].strip():
            continue
        codes = _parse_pos_group(match.group(1))
        if codes:
            return match, codes
    return None


def _pull_regional_markers(text: str) -> tuple[str, list[str]]:
    markers: list[str] = []

    def replace(match: re.Match[str]) -> str:
        label = "Br Eng" if match.group(1).casefold().startswith("br") else "Am Eng"
        suffix = _collapse_spaces(match.group(2))
        separator = "" if not suffix or suffix.startswith(":") else " "
        markers.append(f"{label}{separator}{suffix}")
        return " "

    remaining = _REGIONAL_RE.sub(replace, text)
    return _collapse_spaces(remaining), markers


def _bbox(chars: Sequence[dict[str, Any]]) -> list[float] | None:
    visible = [char for char in chars if char.get("text", "").strip()]
    if not visible:
        return None
    return [
        min(float(char["x0"]) for char in visible),
        min(float(char["top"]) for char in visible),
        max(float(char["x1"]) for char in visible),
        max(float(char["bottom"]) for char in visible),
    ]


def _line_geometry(
    line: dict[str, Any] | None, pos_codes: Sequence[str]
) -> dict[str, Any]:
    if not line or not line.get("chars"):
        return {}

    chars = list(line["chars"])
    first_bold_index = next(
        (
            index
            for index, char in enumerate(chars)
            if "Arial-Bold" in str(char.get("fontname", ""))
        ),
        None,
    )
    if first_bold_index is None:
        return {
            "_lineBbox": [
                float(line["x0"]),
                float(line["top"]),
                float(line["x1"]),
                float(line["bottom"]),
            ]
        }

    headword_chars = chars[:first_bold_index]
    pos_chars: list[dict[str, Any]] = []
    for char in chars[first_bold_index:]:
        pos_chars.append(char)
        if char.get("text") == ")":
            break

    pos_bbox = _bbox(pos_chars)
    return {
        "_lineBbox": [
            float(line["x0"]),
            float(line["top"]),
            float(line["x1"]),
            float(line["bottom"]),
        ],
        "_headwordBbox": _bbox(headword_chars),
        "_posBboxes": [
            {"code": code, "bbox": list(pos_bbox)}
            for code in pos_codes
            if pos_bbox is not None
        ],
    }


def _parse_entry_text(
    text: str,
    *,
    page: int,
    column: str,
    line: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    text = _collapse_spaces(text)
    pos_result = _find_pos_match(text)
    if pos_result is None:
        return None

    pos_match, pos_codes = pos_result
    prefix = text[: pos_match.start()].strip()
    suffix = text[pos_match.end() :].strip()
    prefix, prefix_regions = _pull_regional_markers(prefix)
    _, suffix_regions = _pull_regional_markers(suffix)
    if not prefix:
        return None

    if "phr v" in pos_codes:
        entry_type = "phrasalVerb"
    elif re.search(r"\s", prefix):
        entry_type = "phrase"
    else:
        entry_type = "word"

    entry: dict[str, Any] = {
        "headwordDisplay": prefix,
        "headwordNormalized": normalize_headword(prefix),
        "posRaw": _collapse_spaces(pos_match.group(1)),
        "posCodes": pos_codes,
        "entryType": entry_type,
        "regionalVariant": (
            "; ".join(prefix_regions + suffix_regions)
            if prefix_regions or suffix_regions
            else None
        ),
        "exampleTexts": [],
        "sourcePage": page,
        "sourceColumn": column,
        "sourceRowText": text,
        "is2025Addition": False,
        "additionScope": None,
        "stableId": None,
    }
    entry.update(_line_geometry(line, pos_codes))
    return entry


def parse_entry_lines(
    rows: Sequence[str | dict[str, Any]], *, page: int, column: str
) -> list[dict[str, Any]]:
    """Parse one alphabetical column while keeping examples with their entry."""

    entries: list[dict[str, Any]] = []
    last_was_example = False

    for row in rows:
        line = row if isinstance(row, dict) else None
        text = str(row.get("text", "") if isinstance(row, dict) else row).strip()
        if not text:
            continue

        if text.startswith("•"):
            if entries:
                entries[-1]["exampleTexts"].append(text.lstrip("•").strip())
                last_was_example = True
            continue

        parsed = _parse_entry_text(text, page=page, column=column, line=line)
        if parsed is not None:
            entries.append(parsed)
            last_was_example = False
            continue

        if (
            entries
            and entries[-1]["sourceRowText"].count("(")
            > entries[-1]["sourceRowText"].count(")")
            and text.endswith(")")
        ):
            combined = f'{entries[-1]["sourceRowText"]} {text}'
            reparsed = _parse_entry_text(
                combined,
                page=page,
                column=column,
            )
            if reparsed is not None:
                preserved = {
                    key: value
                    for key, value in entries[-1].items()
                    if key.startswith("_") or key == "exampleTexts"
                }
                entries[-1].update(reparsed)
                entries[-1].update(preserved)
                entries[-1]["sourceRowText"] = combined
                last_was_example = False
                continue

        if entries and last_was_example and entries[-1]["exampleTexts"]:
            entries[-1]["exampleTexts"][-1] = _collapse_spaces(
                f'{entries[-1]["exampleTexts"][-1]} {text}'
            )

    return entries


def _stable_pos_key(entry: dict[str, Any]) -> str:
    codes = entry.get("posCodes") or []
    if codes:
        raw = "+".join(str(code) for code in codes)
    else:
        raw = str(entry.get("posRaw", "unknown"))
    raw = normalize_headword(raw)
    return re.sub(r"\s+", "-", raw)


def _source_sort_key(entry: dict[str, Any]) -> tuple[Any, ...]:
    line_bbox = entry.get("_lineBbox") or [0.0, 0.0, 0.0, 0.0]
    return (
        int(entry.get("sourcePage", 0)),
        0 if entry.get("sourceColumn") == "left" else 1,
        float(line_bbox[1]),
        str(entry.get("sourceRowText", "")),
        str(entry.get("regionalVariant") or ""),
    )


def assign_stable_ids(entries: Sequence[dict[str, Any]]) -> list[dict[str, Any]]:
    """Assign source-stable IDs; ordinal suffixes only resolve true base collisions."""

    result = [copy.deepcopy(entry) for entry in entries]
    groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for entry in result:
        base = f'{entry["headwordNormalized"]}::{_stable_pos_key(entry)}'
        entry["_stableBase"] = base
        groups[base].append(entry)

    for base, group in groups.items():
        if len(group) == 1:
            group[0]["stableId"] = base
            continue
        for ordinal, entry in enumerate(sorted(group, key=_source_sort_key), start=1):
            entry["stableId"] = f"{base}::{ordinal:02d}"

    for entry in result:
        entry.pop("_stableBase", None)
    return result


def _union_bbox(boxes: Iterable[Sequence[float] | None]) -> list[float] | None:
    present = [list(box) for box in boxes if box is not None]
    if not present:
        return None
    return [
        min(box[0] for box in present),
        min(box[1] for box in present),
        max(box[2] for box in present),
        max(box[3] for box in present),
    ]


def _entry_bbox(entry: dict[str, Any]) -> list[float] | None:
    if entry.get("_lineBbox"):
        return list(entry["_lineBbox"])
    return _union_bbox(
        [entry.get("_headwordBbox")]
        + [part.get("bbox") for part in entry.get("_posBboxes", [])]
    )


def _horizontal_overlap(first: Sequence[float], second: Sequence[float]) -> float:
    return max(0.0, min(first[2], second[2]) - max(first[0], second[0]))


def apply_green_rectangles(
    entries: Sequence[dict[str, Any]], rectangles: Sequence[dict[str, Any]]
) -> list[dict[str, Any]]:
    """Map green rectangles to the nearest entry row and classify entry/POS scope."""

    result = [copy.deepcopy(entry) for entry in entries]
    for rectangle in rectangles:
        rect_bbox = [
            float(rectangle["x0"]),
            float(rectangle["top"]),
            float(rectangle["x1"]),
            float(rectangle["bottom"]),
        ]
        rect_column = "left" if (rect_bbox[0] + rect_bbox[2]) / 2 < 297.5 else "right"
        candidates: list[tuple[float, dict[str, Any]]] = []
        for entry in result:
            if int(entry.get("sourcePage", -1)) != int(rectangle["page"]):
                continue
            bbox = _entry_bbox(entry)
            if bbox is None:
                continue
            entry_column = entry.get("sourceColumn")
            if entry_column is None:
                entry_column = "left" if (bbox[0] + bbox[2]) / 2 < 297.5 else "right"
            if entry_column != rect_column:
                continue
            vertical_distance = abs(
                (rect_bbox[1] + rect_bbox[3]) / 2 - (bbox[1] + bbox[3]) / 2
            )
            candidates.append((vertical_distance, entry))

        if not candidates:
            raise BaselineError(
                f"green rectangle on page {rectangle['page']} has no entry candidate"
            )
        distance, target = min(candidates, key=lambda candidate: candidate[0])
        if distance > 8.0:
            raise BaselineError(
                f"green rectangle on page {rectangle['page']} is {distance:.2f}pt "
                "from the nearest entry"
            )

        headword_bbox = target.get("_headwordBbox")
        pos_bboxes = [part["bbox"] for part in target.get("_posBboxes", [])]
        if headword_bbox and _horizontal_overlap(rect_bbox, headword_bbox) > 0:
            scope = "entry"
        elif any(_horizontal_overlap(rect_bbox, bbox) > 0 for bbox in pos_bboxes):
            scope = "pos"
        else:
            scope = "entry"
        target["is2025Addition"] = True
        target["additionScope"] = scope
    return result


def _normalise_surface(text: str, *, casefold: bool = True) -> str:
    value = unicodedata.normalize("NFKC", text)
    value = value.replace("’", "'").replace("‘", "'")
    value = _collapse_spaces(value)
    value = re.sub(r"\s*/\s*", "/", value)
    value = re.sub(r"\s*\(\s*", "(", value)
    value = re.sub(r"\s*\)\s*", ")", value)
    return value.casefold() if casefold else value


def _surface_variants(text: str) -> set[str]:
    pending = {text}
    expanded = {text}
    for _ in range(8):
        next_pending: set[str] = set()
        for value in pending:
            match = _PARENTHESIS_RE.search(value)
            if match is None:
                continue
            without = f"{value[:match.start()]}{value[match.end():]}"
            with_content = (
                f"{value[:match.start()]}{match.group(1)}{value[match.end():]}"
            )
            for candidate in (without, with_content):
                if candidate not in expanded:
                    expanded.add(candidate)
                    next_pending.add(candidate)
        if not next_pending:
            break
        pending = next_pending

    variants: set[str] = set()
    for value in expanded:
        normalized = _normalise_surface(value)
        if normalized:
            variants.add(normalized)
        for alternative in value.split("/"):
            normalized_alternative = _normalise_surface(alternative)
            if (
                normalized_alternative
                and normalized_alternative not in _OPTIONAL_FUNCTION_WORDS
            ):
                variants.add(normalized_alternative)
        for preposition in (" to", " at", " for", " on", " in", " with"):
            if normalized.endswith(preposition):
                variants.add(normalized[: -len(preposition)].rstrip())
    return variants


def _regional_aliases(regional_variant: str | None) -> list[str]:
    if not regional_variant:
        return []
    aliases: list[str] = []
    for part in regional_variant.split(";"):
        part = part.strip()
        if ":" in part:
            alias = part.split(":", 1)[1].strip()
        else:
            match = re.match(r"^(?:Br Eng|Am Eng)\s+(.+)$", part, re.IGNORECASE)
            alias = match.group(1).strip() if match else ""
        if alias:
            aliases.append(alias)
    return aliases


def _topic_surface_and_pos(text: str) -> tuple[str, list[str]]:
    for match in reversed(list(_PARENTHESIS_RE.finditer(text))):
        codes = _parse_pos_group(match.group(1))
        if codes:
            surface = _collapse_spaces(f"{text[:match.start()]} {text[match.end():]}")
            return surface, codes
    return text, []


def match_topic_item(
    topic_text: str, entries: Sequence[dict[str, Any]]
) -> dict[str, Any]:
    """Reverse-link one topic cell to alphabetical entries with explicit status."""

    surface, requested_pos = _topic_surface_and_pos(topic_text)
    topic_exact_case = _normalise_surface(surface, casefold=False)
    topic_exact = _normalise_surface(surface)
    topic_variants = _surface_variants(surface)
    scored: list[tuple[int, dict[str, Any]]] = []

    for entry in entries:
        if requested_pos and not set(requested_pos).issubset(set(entry["posCodes"])):
            continue
        display = entry["headwordDisplay"]
        entry_exact_case = _normalise_surface(display, casefold=False)
        entry_exact = _normalise_surface(display)
        entry_variants = _surface_variants(display)
        for alias in _regional_aliases(entry.get("regionalVariant")):
            entry_variants.update(_surface_variants(alias))

        if topic_exact_case == entry_exact_case:
            score = 0
        elif topic_exact == entry_exact:
            score = 1
        elif topic_variants & entry_variants:
            score = 2
        else:
            continue
        scored.append((score, entry))

    if scored:
        best_score = min(score for score, _ in scored)
        selected = [entry for score, entry in scored if score == best_score]
    else:
        selected = []

    by_id = {entry["stableId"]: entry for entry in selected}
    selected = sorted(by_id.values(), key=lambda entry: str(entry["stableId"]))
    if not selected:
        status = "unmatched"
    elif len(selected) == 1:
        status = "matched"
    elif len({entry["headwordNormalized"] for entry in selected}) == 1:
        status = "ambiguous"
    else:
        status = "multiMapped"
    return {
        "topicItem": topic_text,
        "status": status,
        "stableIds": [entry["stableId"] for entry in selected],
    }


def assemble_topic_cells(
    words: Sequence[dict[str, Any]],
    column_starts: Sequence[float] = TOPIC_COLUMN_STARTS,
) -> list[dict[str, Any]]:
    """Join same-row words into four-column topic cells."""

    rows: list[list[dict[str, Any]]] = []
    for word in sorted(words, key=lambda item: (float(item["top"]), float(item["x0"]))):
        if rows and abs(float(rows[-1][0]["top"]) - float(word["top"])) <= 0.8:
            rows[-1].append(word)
        else:
            rows.append([word])

    cells: list[dict[str, Any]] = []
    for row in rows:
        current: dict[str, Any] | None = None
        for word in sorted(row, key=lambda item: float(item["x0"])):
            nearest = min(
                range(len(column_starts)),
                key=lambda index: abs(float(word["x0"]) - column_starts[index]),
            )
            is_anchor = abs(float(word["x0"]) - column_starts[nearest]) <= 16.0
            if is_anchor and (current is None or nearest > current["column"]):
                current = {
                    "column": nearest,
                    "top": min(float(item["top"]) for item in row),
                    "parts": [],
                }
                cells.append(current)
            elif current is None:
                current = {
                    "column": nearest,
                    "top": min(float(item["top"]) for item in row),
                    "parts": [],
                }
                cells.append(current)
            current["parts"].append(str(word["text"]))

    simple = [
        {
            "column": cell["column"],
            "top": cell["top"],
            "text": _collapse_spaces(" ".join(cell["parts"])),
        }
        for cell in cells
        if cell["parts"]
    ]

    merged: list[dict[str, Any]] = []
    for column in range(len(column_starts)):
        column_cells = sorted(
            (cell for cell in simple if cell["column"] == column),
            key=lambda cell: cell["top"],
        )
        index = 0
        while index < len(column_cells):
            cell = dict(column_cells[index])
            if cell["text"].endswith("/") and index + 1 < len(column_cells):
                cell["text"] = _collapse_spaces(
                    f'{cell["text"]} {column_cells[index + 1]["text"]}'
                )
                index += 1
            merged.append(cell)
            index += 1
    return merged


def _is_topic_heading(line: dict[str, Any]) -> bool:
    chars = [char for char in line.get("chars", []) if char.get("text", "").strip()]
    return bool(chars) and float(line.get("x0", 999)) < 60 and all(
        "Arial-Bold" in str(char.get("fontname", ""))
        and abs(float(char.get("size", 0)) - 11.0) < 0.2
        for char in chars
    )


def _extract_topics(
    pdf: pdfplumber.PDF, entries: Sequence[dict[str, Any]]
) -> list[dict[str, Any]]:
    topics: list[dict[str, Any]] = []
    for page_number in TOPIC_PAGES:
        page = pdf.pages[page_number - 1]
        headings = [
            line
            for line in page.extract_text_lines(
                x_tolerance=2, y_tolerance=3, return_chars=True
            )
            if _is_topic_heading(line) and line["text"] != "Appendix 2"
        ]
        page_words = page.extract_words(
            x_tolerance=2,
            y_tolerance=3,
            extra_attrs=["fontname", "size"],
        )
        for index, heading in enumerate(headings):
            lower_bound = headings[index + 1]["top"] if index + 1 < len(headings) else 775
            words = [
                word
                for word in page_words
                if float(word["top"]) > float(heading["bottom"])
                and float(word["top"]) < float(lower_bound)
                and "Arial" in str(word.get("fontname", ""))
                and abs(float(word.get("size", 0)) - 11.0) < 0.2
            ]
            cells = assemble_topic_cells(words)
            links = [match_topic_item(cell["text"], entries) for cell in cells]
            topics.append(
                {
                    "title": heading["text"],
                    "sourcePage": page_number,
                    "items": [cell["text"] for cell in cells],
                    "links": links,
                }
            )
    return topics


def _extract_alphabetical(
    pdf: pdfplumber.PDF,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    entries: list[dict[str, Any]] = []
    rectangles: list[dict[str, Any]] = []
    for page_number in ALPHABETICAL_PAGES:
        page = pdf.pages[page_number - 1]
        for column, bounds in (
            ("left", (0, 0, page.width / 2, page.height)),
            ("right", (page.width / 2, 0, page.width, page.height)),
        ):
            lines = page.crop(bounds).extract_text_lines(
                x_tolerance=2,
                y_tolerance=3,
                return_chars=True,
            )
            entries.extend(
                parse_entry_lines(lines, page=page_number, column=column)
            )
        for rectangle in page.rects:
            color = tuple(rectangle.get("non_stroking_color") or ())
            if color == (0.0, 1.0, 0.0):
                rectangles.append(
                    {
                        "page": page_number,
                        "x0": float(rectangle["x0"]),
                        "top": float(rectangle["top"]),
                        "x1": float(rectangle["x1"]),
                        "bottom": float(rectangle["bottom"]),
                    }
                )
    entries = assign_stable_ids(entries)
    entries = apply_green_rectangles(entries, rectangles)
    return entries, rectangles


def _sha256(path: str | Path) -> str:
    digest = hashlib.sha256()
    with Path(path).open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _validate_document(document: dict[str, Any]) -> None:
    entries = document["entries"]
    topics = document["topics"]
    checks = [
        (len(entries), EXPECTED_ENTRY_ROWS, "alphabetical entry rows"),
        (
            len({entry["headwordNormalized"] for entry in entries}),
            EXPECTED_NORMALIZED_HEADWORDS,
            "normalized headword strings",
        ),
        (
            document["greenRectangleCount"],
            EXPECTED_GREEN_RECTANGLES,
            "green rectangles",
        ),
        (
            sum(entry["additionScope"] == "entry" for entry in entries),
            EXPECTED_ENTRY_ADDITIONS,
            "entry additions",
        ),
        (
            sum(entry["additionScope"] == "pos" for entry in entries),
            EXPECTED_POS_ADDITIONS,
            "POS additions",
        ),
        (len(topics), EXPECTED_TOPIC_TITLES, "topic titles"),
    ]
    errors = [
        f"{label}: expected {expected}, got {actual}"
        for actual, expected, label in checks
        if actual != expected
    ]
    if errors:
        raise BaselineError("; ".join(errors))


def extract_document(pdf_path: str | Path) -> dict[str, Any]:
    """Extract the complete private document and enforce audited baselines."""

    actual_sha = _sha256(pdf_path)
    if actual_sha != EXPECTED_SHA256:
        raise BaselineError(
            f"SHA-256 mismatch: expected {EXPECTED_SHA256}, got {actual_sha}"
        )

    with pdfplumber.open(pdf_path) as pdf:
        if len(pdf.pages) != EXPECTED_PAGE_COUNT:
            raise BaselineError(
                f"page count mismatch: expected {EXPECTED_PAGE_COUNT}, got {len(pdf.pages)}"
            )
        entries, rectangles = _extract_alphabetical(pdf)
        topics = _extract_topics(pdf, entries)

    document = {
        "source": dict(SOURCE_METADATA),
        "entries": entries,
        "topics": topics,
        "greenRectangleCount": len(rectangles),
    }
    _validate_document(document)
    return document


_ENTRY_PUBLIC_FIELDS = (
    "stableId",
    "headwordDisplay",
    "headwordNormalized",
    "posRaw",
    "posCodes",
    "entryType",
    "regionalVariant",
    "exampleTexts",
    "sourcePage",
    "sourceColumn",
    "sourceRowText",
    "is2025Addition",
    "additionScope",
)


def _public_entry(entry: dict[str, Any]) -> dict[str, Any]:
    return {field: entry.get(field) for field in _ENTRY_PUBLIC_FIELDS}


def build_audit(document: dict[str, Any]) -> dict[str, Any]:
    entries = document["entries"]
    headword_counts = Counter(entry["headwordNormalized"] for entry in entries)
    duplicates = []
    for headword in sorted(
        key for key, count in headword_counts.items() if count > 1
    ):
        matching = [entry for entry in entries if entry["headwordNormalized"] == headword]
        duplicates.append(
            {
                "headwordNormalized": headword,
                "count": len(matching),
                "stableIds": [entry["stableId"] for entry in matching],
            }
        )

    links = [
        {**link, "topic": topic["title"], "sourcePage": topic["sourcePage"]}
        for topic in document["topics"]
        for link in topic["links"]
    ]
    status_counts = Counter(link["status"] for link in links)
    exceptions = {
        status: [
            {
                "topic": link["topic"],
                "sourcePage": link["sourcePage"],
                "topicItem": link["topicItem"],
                "stableIds": link["stableIds"],
            }
            for link in links
            if link["status"] == status
        ]
        for status in ("unmatched", "ambiguous", "multiMapped")
    }
    pos_additions = [
        {
            "stableId": entry["stableId"],
            "headwordDisplay": entry["headwordDisplay"],
            "posRaw": entry["posRaw"],
            "sourcePage": entry["sourcePage"],
        }
        for entry in entries
        if entry["additionScope"] == "pos"
    ]
    return {
        "source": dict(document["source"]),
        "alphabetical": {
            "pages": {"first": 4, "last": 23},
            "entryRows": len(entries),
            "normalizedHeadwordStrings": len(headword_counts),
            "stableIds": len({entry["stableId"] for entry in entries}),
            "duplicateHeadwords": duplicates,
        },
        "additions2025": {
            "greenRectangles": document["greenRectangleCount"],
            "entry": sum(entry["additionScope"] == "entry" for entry in entries),
            "pos": sum(entry["additionScope"] == "pos" for entry in entries),
            "posDetails": pos_additions,
        },
        "topics": {
            "pages": {"first": 25, "last": 32},
            "topicTitles": len(document["topics"]),
            "topicItems": len(links),
            "matched": status_counts["matched"],
            "unmatched": status_counts["unmatched"],
            "ambiguous": status_counts["ambiguous"],
            "multiMapped": status_counts["multiMapped"],
            "exceptions": exceptions,
        },
    }


def _write_json(path: str | Path, payload: Any) -> None:
    destination = Path(path)
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pdf", required=True, help="local official PDF path")
    parser.add_argument(
        "--private-output", required=True, help="ignored complete JSON output"
    )
    parser.add_argument("--audit-output", required=True, help="committable audit JSON")
    args = parser.parse_args(argv)

    try:
        document = extract_document(args.pdf)
        private_document = {
            "source": document["source"],
            "entries": [_public_entry(entry) for entry in document["entries"]],
            "topics": document["topics"],
        }
        audit = build_audit(document)
        _write_json(args.private_output, private_document)
        _write_json(args.audit_output, audit)
    except (BaselineError, OSError, ValueError) as error:
        parser.exit(1, f"error: {error}\n")

    print(
        "Cambridge A2 audit: "
        f'{audit["alphabetical"]["entryRows"]} entries, '
        f'{audit["additions2025"]["entry"]} entry additions, '
        f'{audit["additions2025"]["pos"]} POS addition, '
        f'{audit["topics"]["topicTitles"]} topics'
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())

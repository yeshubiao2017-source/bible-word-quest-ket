#!/usr/bin/env python3
"""Build a review-only Level 1–49 difficulty-order candidate.

The generated artifacts never replace the runtime curriculum. They make the
proposed ordering and every card movement mechanically reviewable.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import math
import re
from collections import defaultdict
from pathlib import Path
from statistics import median
from typing import Any, Iterable, Sequence

try:
    from tools.vocab.build_full_curriculum import level_card_capacities
except ModuleNotFoundError:  # pragma: no cover - direct script execution
    from build_full_curriculum import level_card_capacities


class DifficultyCandidateError(RuntimeError):
    """Raised when the reviewed selection cannot form a safe candidate."""


LETTER_WEIGHT = 0.55
EXPRESSION_WEIGHT = 0.25
POLYSEMY_WEIGHT = 0.10
CURRENT_LEVEL_WEIGHT = 0.10
WEIGHT_TOTAL = (
    LETTER_WEIGHT + EXPRESSION_WEIGHT + POLYSEMY_WEIGHT + CURRENT_LEVEL_WEIGHT
)


def _letter_count(value: str) -> int:
    return len(re.findall(r"[A-Za-z]", value))


def _token_count(value: str) -> int:
    return len(re.findall(r"[A-Za-z]+(?:['’][A-Za-z]+)?|[0-9]+", value))


def _round(value: float) -> float:
    return round(value + 1e-12, 4)


def _letter_component(letter_count: int) -> float:
    if letter_count < 1:
        raise DifficultyCandidateError("EMPTY_CARD_FORM")
    return min(100.0, max(0.0, (letter_count - 1) / 11 * 100))


def _expression_component(token_count: int, is_phrasal_verb: bool) -> float:
    if token_count < 1:
        raise DifficultyCandidateError("EMPTY_CARD_TOKENS")
    token_load = 0.0 if token_count == 1 else 60.0 if token_count == 2 else 80.0 if token_count == 3 else 100.0
    return max(token_load, 80.0 if is_phrasal_verb else 0.0)


def _polysemy_component(question_count: int) -> float:
    if question_count < 1:
        raise DifficultyCandidateError("EMPTY_CARD_QUESTIONS")
    return 0.0 if question_count == 1 else 60.0 if question_count == 2 else 100.0


def _current_level_component(level_id: int) -> float:
    if level_id not in range(1, 50):
        raise DifficultyCandidateError(f"INVALID_LEVEL:{level_id}")
    return (level_id - 1) / 48 * 100


def _difficulty_score(
    letter_count: int,
    token_count: int,
    is_phrasal_verb: bool,
    question_count: int,
    current_level: int,
) -> tuple[float, dict[str, float]]:
    components = {
        "letter": _round(_letter_component(letter_count)),
        "expression": _round(_expression_component(token_count, is_phrasal_verb)),
        "polysemy": _round(_polysemy_component(question_count)),
        "currentLevelPrior": _round(_current_level_component(current_level)),
    }
    score = (
        components["letter"] * LETTER_WEIGHT
        + components["expression"] * EXPRESSION_WEIGHT
        + components["polysemy"] * POLYSEMY_WEIGHT
        + components["currentLevelPrior"] * CURRENT_LEVEL_WEIGHT
    )
    return _round(score), components


def _validate_row(row: Any, index: int) -> dict[str, Any]:
    if not isinstance(row, dict):
        raise DifficultyCandidateError(f"INVALID_SELECTION_ROW:{index}")
    required_strings = (
        "gameCardId",
        "gameQuestionId",
        "spokenWord",
        "sourceStableId",
        "posRaw",
    )
    for field in required_strings:
        if not isinstance(row.get(field), str) or not row[field].strip():
            raise DifficultyCandidateError(f"INVALID_SELECTION_FIELD:{index}:{field}")
    level_id = row.get("levelId")
    if not isinstance(level_id, int) or level_id not in range(1, 50):
        raise DifficultyCandidateError(f"INVALID_SELECTION_LEVEL:{index}")
    return row


def build_cards(selection: Sequence[dict[str, Any]]) -> list[dict[str, Any]]:
    groups: dict[str, list[tuple[int, dict[str, Any]]]] = defaultdict(list)
    for index, raw_row in enumerate(selection):
        row = _validate_row(raw_row, index)
        groups[row["gameCardId"]].append((index, row))

    cards: list[dict[str, Any]] = []
    for card_id, indexed_rows in groups.items():
        rows = [row for _, row in indexed_rows]
        levels = {int(row["levelId"]) for row in rows}
        words = {str(row["spokenWord"]).casefold() for row in rows}
        if len(levels) != 1:
            raise DifficultyCandidateError(f"CARD_LEVEL_MISMATCH:{card_id}")
        if len(words) != 1:
            raise DifficultyCandidateError(f"CARD_FORM_MISMATCH:{card_id}")
        first_index, first = indexed_rows[0]
        word = str(first["spokenWord"])
        letters = _letter_count(word)
        tokens = _token_count(word)
        is_phrasal = any("phr v" in str(row["posRaw"]).casefold() for row in rows)
        current_level = next(iter(levels))
        score, components = _difficulty_score(
            letters, tokens, is_phrasal, len(rows), current_level
        )
        cards.append(
            {
                "gameCardId": card_id,
                "word": word,
                "currentLevel": current_level,
                "currentBand": (current_level - 1) // 10 + 1,
                "sourceOrder": first_index,
                "letterCount": letters,
                "tokenCount": tokens,
                "isMultiword": tokens > 1,
                "isPhrasalVerb": is_phrasal,
                "questionCount": len(rows),
                "gameQuestionIds": [str(row["gameQuestionId"]) for row in rows],
                "sourceStableIds": [str(row["sourceStableId"]) for row in rows],
                "difficultyScore": score,
                "scoreComponents": components,
            }
        )
    return sorted(cards, key=lambda card: int(card["sourceOrder"]))


def assign_candidate_levels(cards: Sequence[dict[str, Any]]) -> list[dict[str, Any]]:
    ordered = sorted(
        cards,
        key=lambda card: (
            float(card["difficultyScore"]),
            int(card["currentLevel"]),
            int(card["sourceOrder"]),
            str(card["gameCardId"]),
        ),
    )
    capacities = level_card_capacities()
    if len(ordered) != sum(capacities.values()):
        raise DifficultyCandidateError(
            f"CARD_COUNT_MISMATCH:{len(ordered)}:{sum(capacities.values())}"
        )
    assigned: list[dict[str, Any]] = []
    cursor = 0
    for level_id in range(1, 50):
        capacity = capacities[level_id]
        for position, card in enumerate(ordered[cursor : cursor + capacity], start=1):
            updated = dict(card)
            updated["candidateLevel"] = level_id
            updated["candidateBand"] = (level_id - 1) // 10 + 1
            updated["candidatePosition"] = position
            updated["levelDelta"] = level_id - int(card["currentLevel"])
            assigned.append(updated)
        cursor += capacity
    if cursor != len(ordered):
        raise DifficultyCandidateError(f"UNASSIGNED_CARDS:{len(ordered) - cursor}")
    return assigned


def _percentile(values: Sequence[float], fraction: float) -> float:
    if not values:
        raise DifficultyCandidateError("EMPTY_PERCENTILE")
    ordered = sorted(values)
    index = (len(ordered) - 1) * fraction
    lower = math.floor(index)
    upper = math.ceil(index)
    if lower == upper:
        return _round(float(ordered[lower]))
    weight = index - lower
    return _round(ordered[lower] * (1 - weight) + ordered[upper] * weight)


def _pearson(xs: Sequence[float], ys: Sequence[float]) -> float:
    if len(xs) != len(ys) or not xs:
        raise DifficultyCandidateError("INVALID_CORRELATION_INPUT")
    mean_x = sum(xs) / len(xs)
    mean_y = sum(ys) / len(ys)
    numerator = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys))
    denominator = math.sqrt(
        sum((x - mean_x) ** 2 for x in xs) * sum((y - mean_y) ** 2 for y in ys)
    )
    return _round(numerator / denominator) if denominator else 0.0


def _summaries(
    cards: Sequence[dict[str, Any]], level_field: str
) -> list[dict[str, Any]]:
    grouped: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for card in cards:
        grouped[int(card[level_field])].append(card)
    summaries = []
    for level_id in range(1, 50):
        level_cards = grouped[level_id]
        if not level_cards:
            raise DifficultyCandidateError(f"EMPTY_LEVEL:{level_field}:{level_id}")
        letters = [float(card["letterCount"]) for card in level_cards]
        scores = [float(card["difficultyScore"]) for card in level_cards]
        summaries.append(
            {
                "levelId": level_id,
                "bandId": (level_id - 1) // 10 + 1,
                "cardCount": len(level_cards),
                "meanLetters": _round(sum(letters) / len(letters)),
                "medianLetters": _round(float(median(letters))),
                "p25Letters": _percentile(letters, 0.25),
                "p75Letters": _percentile(letters, 0.75),
                "meanDifficultyScore": _round(sum(scores) / len(scores)),
                "medianDifficultyScore": _round(float(median(scores))),
                "multiwordCount": sum(bool(card["isMultiword"]) for card in level_cards),
                "phrasalVerbCount": sum(bool(card["isPhrasalVerb"]) for card in level_cards),
            }
        )
    return summaries


def _band_summaries(
    cards: Sequence[dict[str, Any]], level_field: str
) -> list[dict[str, Any]]:
    grouped: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for card in cards:
        level_id = int(card[level_field])
        grouped[(level_id - 1) // 10 + 1].append(card)
    summaries = []
    for band_id in range(1, 6):
        band_cards = grouped[band_id]
        letters = [float(card["letterCount"]) for card in band_cards]
        scores = [float(card["difficultyScore"]) for card in band_cards]
        summaries.append(
            {
                "bandId": band_id,
                "levelRange": f"{(band_id - 1) * 10 + 1}–{49 if band_id == 5 else band_id * 10}",
                "cardCount": len(band_cards),
                "meanLetters": _round(sum(letters) / len(letters)),
                "medianLetters": _round(float(median(letters))),
                "medianDifficultyScore": _round(float(median(scores))),
                "multiwordCount": sum(bool(card["isMultiword"]) for card in band_cards),
                "phrasalVerbCount": sum(bool(card["isPhrasalVerb"]) for card in band_cards),
            }
        )
    return summaries


def _adjacent_letter_drops(
    summaries: Sequence[dict[str, Any]],
) -> list[dict[str, float | int]]:
    return [
        {
            "fromLevel": int(previous["levelId"]),
            "toLevel": int(current["levelId"]),
            "fromMedianLetters": float(previous["medianLetters"]),
            "toMedianLetters": float(current["medianLetters"]),
            "drop": _round(
                float(previous["medianLetters"]) - float(current["medianLetters"])
            ),
        }
        for previous, current in zip(summaries, summaries[1:])
        if float(current["medianLetters"]) < float(previous["medianLetters"])
    ]


def build_candidate(selection: Sequence[dict[str, Any]]) -> dict[str, Any]:
    cards = build_cards(selection)
    assigned = assign_candidate_levels(cards)
    current_levels = _summaries(assigned, "currentLevel")
    candidate_levels = _summaries(assigned, "candidateLevel")
    current_bands = _band_summaries(assigned, "currentLevel")
    candidate_bands = _band_summaries(assigned, "candidateLevel")
    current_letter_drops = _adjacent_letter_drops(current_levels)
    candidate_letter_drops = _adjacent_letter_drops(candidate_levels)
    current_letter_correlation = _pearson(
        [float(card["currentLevel"]) for card in assigned],
        [float(card["letterCount"]) for card in assigned],
    )
    candidate_letter_correlation = _pearson(
        [float(card["candidateLevel"]) for card in assigned],
        [float(card["letterCount"]) for card in assigned],
    )
    moved = [card for card in assigned if int(card["levelDelta"]) != 0]
    input_card_ids = {str(row["gameCardId"]) for row in selection}
    candidate_card_ids = {str(card["gameCardId"]) for card in assigned}
    input_question_ids = {str(row["gameQuestionId"]) for row in selection}
    candidate_question_ids = {
        question_id for card in assigned for question_id in card["gameQuestionIds"]
    }
    input_stable_ids = {str(row["sourceStableId"]) for row in selection}
    candidate_stable_ids = {
        stable_id for card in assigned for stable_id in card["sourceStableIds"]
    }
    checks = {
        "questionCountIs1727": len(selection) == 1727,
        "cardCountIs1722": len(assigned) == 1722,
        "allCardIdsPreserved": input_card_ids == candidate_card_ids
        and len(candidate_card_ids) == len(assigned),
        "allQuestionIdsPreserved": input_question_ids == candidate_question_ids
        and len(candidate_question_ids) == len(selection),
        "allSourceStableIdsPreserved": input_stable_ids == candidate_stable_ids
        and len(candidate_stable_ids) == len(selection),
        "candidateScoreMediansNondecreasing": all(
            previous["medianDifficultyScore"] <= current["medianDifficultyScore"]
            for previous, current in zip(candidate_levels, candidate_levels[1:])
        ),
        "candidateBandLetterMediansNondecreasing": all(
            previous["medianLetters"] <= current["medianLetters"]
            for previous, current in zip(candidate_bands, candidate_bands[1:])
        ),
        "candidateHasFewerAdjacentLetterDrops": len(candidate_letter_drops)
        < len(current_letter_drops),
        "candidateAdjacentLetterDropsAtMostOne": all(
            float(drop["drop"]) <= 1 for drop in candidate_letter_drops
        ),
        "candidateCapacitiesMatch": all(
            summary["cardCount"] == level_card_capacities()[summary["levelId"]]
            for summary in candidate_levels
        ),
    }
    return {
        "schemaVersion": 1,
        "status": "review-only",
        "baseline": {"sitesVersion": 9, "commit": "69c4006"},
        "weights": {
            "letter": LETTER_WEIGHT,
            "expression": EXPRESSION_WEIGHT,
            "polysemy": POLYSEMY_WEIGHT,
            "currentLevelPrior": CURRENT_LEVEL_WEIGHT,
        },
        "counts": {
            "questions": len(selection),
            "cards": len(assigned),
            "movedCards": len(moved),
            "unchangedCards": len(assigned) - len(moved),
            "movedAtLeast5Levels": sum(abs(int(card["levelDelta"])) >= 5 for card in assigned),
            "movedAtLeast10Levels": sum(abs(int(card["levelDelta"])) >= 10 for card in assigned),
        },
        "correlations": {
            "currentLevelVsLetterCount": current_letter_correlation,
            "candidateLevelVsLetterCount": candidate_letter_correlation,
        },
        "adjacentMedianLetterDrops": {
            "current": current_letter_drops,
            "candidate": candidate_letter_drops,
        },
        "checks": checks,
        "currentLevelSummaries": current_levels,
        "candidateLevelSummaries": candidate_levels,
        "currentBandSummaries": current_bands,
        "candidateBandSummaries": candidate_bands,
        "cards": assigned,
    }


def render_json(candidate: dict[str, Any]) -> str:
    return json.dumps(candidate, ensure_ascii=False, indent=2) + "\n"


def render_tsv(candidate: dict[str, Any]) -> str:
    output = io.StringIO()
    fieldnames = [
        "gameCardId",
        "word",
        "currentLevel",
        "candidateLevel",
        "levelDelta",
        "letterCount",
        "tokenCount",
        "isMultiword",
        "isPhrasalVerb",
        "questionCount",
        "difficultyScore",
        "gameQuestionIds",
        "sourceStableIds",
    ]
    writer = csv.DictWriter(output, fieldnames=fieldnames, delimiter="\t", lineterminator="\n")
    writer.writeheader()
    for card in sorted(
        candidate["cards"],
        key=lambda item: (int(item["candidateLevel"]), int(item["candidatePosition"])),
    ):
        writer.writerow(
            {
                **{field: card[field] for field in fieldnames if field in card},
                "gameQuestionIds": "|".join(card["gameQuestionIds"]),
                "sourceStableIds": "|".join(card["sourceStableIds"]),
            }
        )
    return output.getvalue()


def _markdown_table(rows: Iterable[Sequence[Any]], headers: Sequence[str]) -> str:
    lines = [
        "| " + " | ".join(headers) + " |",
        "|" + "|".join("---" for _ in headers) + "|",
    ]
    lines.extend("| " + " | ".join(str(value) for value in row) + " |" for row in rows)
    return "\n".join(lines)


def render_report(candidate: dict[str, Any]) -> str:
    counts = candidate["counts"]
    correlations = candidate["correlations"]
    adjacent_drops = candidate["adjacentMedianLetterDrops"]
    checks = candidate["checks"]
    current_bands = candidate["currentBandSummaries"]
    candidate_bands = candidate["candidateBandSummaries"]
    by_id = {row["bandId"]: row for row in candidate_bands}
    band_rows = []
    for current in current_bands:
        proposed = by_id[current["bandId"]]
        band_rows.append(
            (
                current["levelRange"],
                current["medianLetters"],
                proposed["medianLetters"],
                current["meanLetters"],
                proposed["meanLetters"],
                current["multiwordCount"],
                proposed["multiwordCount"],
            )
        )
    large_moves = sorted(
        candidate["cards"],
        key=lambda card: (-abs(int(card["levelDelta"])), str(card["gameCardId"])),
    )[:30]
    report = f"""# Level 1–49 难度排序候选审计

日期：2026-07-21

状态：仅供审阅，未接入运行时，未发布

基线：Sites Version 9 / `69c4006`

## 结论

- 当前关卡与字母数的相关性为 `{correlations['currentLevelVsLetterCount']}`；候选提高到 `{correlations['candidateLevelVsLetterCount']}`。
- 共保留 {counts['cards']} 张卡和 {counts['questions']} 个题目变体；{counts['movedCards']} 张卡改变关卡，{counts['unchangedCards']} 张保持原关卡。
- {counts['movedAtLeast5Levels']} 张卡移动至少 5 关，{counts['movedAtLeast10Levels']} 张移动至少 10 关。这说明候选适合人工审阅，不能直接覆盖稳定课程。
- 候选按 55% 字母数、25% 多词/phrasal verb、10% 多义负担和 10% 原关卡先验计算。词长是最大单项信号，结构长度合计占 80%。
- 相邻关中位字母数回落由 {len(adjacent_drops['current'])} 处降到 {len(adjacent_drops['candidate'])} 处；候选残留回落均不超过 1 个字母，用于容纳多词表达、多义词及少量稳定性先验。

## 五个大等级对照

{_markdown_table(band_rows, ('关卡段', '现中位字母', '候选中位字母', '现平均字母', '候选平均字母', '现多词数', '候选多词数'))}

## 机械检查

{chr(10).join(f"- {'PASS' if passed else 'FAIL'}：`{name}`" for name, passed in checks.items())}

## 最大移动样本（前 30）

{_markdown_table(((card['word'], card['currentLevel'], card['candidateLevel'], card['levelDelta'], card['letterCount'], card['tokenCount'], card['difficultyScore']) for card in large_moves), ('词/表达', '原关', '候选关', '变化', '字母数', '词数', '分数'))}

## 产物与复跑

- 完整候选：`data/derived/level-difficulty-candidate.json`
- 全量变化清单：`data/derived/level-difficulty-changes.tsv`
- 复跑：`pixi run python tools/vocab/build_difficulty_candidate.py`
- 防漂移：`pixi run python tools/vocab/build_difficulty_candidate.py --check`

## 风险与后续人工验收

1. 本候选没有引入外部儿童词频或发音数据库；原关卡的 10% 先验只是保守代理，不是实测熟悉度。
2. 多义的短功能词可能仍需人工上调；常见但较长的儿童词可能需要人工下调。
3. 重新分关会改变皇冠和解锁状态的教学含义。正式实施前必须先确定进度迁移方案，并在新的版本中发布，不能覆盖 Version 9。
4. 50 题 placement representatives 需要基于最终排序重新抽取并单独验收；本候选保留题目 ID，但不修改当前测评集合。
"""
    return report


def _write_or_check(path: Path, content: str, check: bool) -> None:
    if check:
        if not path.exists() or path.read_text(encoding="utf-8") != content:
            raise DifficultyCandidateError(f"STALE_ARTIFACT:{path}")
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--selection",
        type=Path,
        default=Path("data/game/cambridge-a2-full-selection.json"),
    )
    parser.add_argument(
        "--json-output",
        type=Path,
        default=Path("data/derived/level-difficulty-candidate.json"),
    )
    parser.add_argument(
        "--tsv-output",
        type=Path,
        default=Path("data/derived/level-difficulty-changes.tsv"),
    )
    parser.add_argument(
        "--report-output",
        type=Path,
        default=Path("docs/audits/2026-07-21-level-difficulty-candidate.md"),
    )
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args(argv)

    selection = json.loads(args.selection.read_text(encoding="utf-8"))
    if not isinstance(selection, list):
        raise DifficultyCandidateError("INVALID_SELECTION_ROOT")
    candidate = build_candidate(selection)
    failed = [name for name, passed in candidate["checks"].items() if not passed]
    if failed:
        raise DifficultyCandidateError(f"FAILED_CHECKS:{','.join(failed)}")
    _write_or_check(args.json_output, render_json(candidate), args.check)
    _write_or_check(args.tsv_output, render_tsv(candidate), args.check)
    _write_or_check(args.report_output, render_report(candidate), args.check)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

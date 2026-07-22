import { strToU8, zipSync } from "fflate";
import type { ChildProfile } from "../learning/progress";
import type { AnswerEvent } from "./protocol";

export type AnswerExportKind = "all" | "correct" | "incorrect";
export type ExportKind = AnswerExportKind | "summary";

function csvCell(value: string | number | boolean | null): string {
  const text = value === null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function csv(rows: readonly (readonly (string | number | boolean | null)[])[]): string {
  return `${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

function sorted(events: readonly AnswerEvent[]): readonly AnswerEvent[] {
  return [...events].sort((left, right) => left.answeredAt.localeCompare(right.answeredAt));
}

function rowsFor(events: readonly AnswerEvent[]) {
  return [
    ["事件ID", "词卡ID", "题目ID", "英文单词", "练习类型", "正误", "答题时间"],
    ...sorted(events).map((event) => [
      event.id,
      event.cardId,
      event.questionId,
      event.targetWord,
      event.mode,
      event.correct ? "答对" : "答错",
      event.answeredAt,
    ]),
  ] as const;
}

export function createAnswerCsv(
  events: readonly AnswerEvent[],
  kind: AnswerExportKind,
): string {
  const filtered =
    kind === "correct"
      ? events.filter((event) => event.correct)
      : kind === "incorrect"
        ? events.filter((event) => !event.correct)
        : events;
  return csv(rowsFor(filtered));
}

export function createWrongSummaryCsv(
  profile: ChildProfile,
  events: readonly AnswerEvent[],
): string {
  const wrongByCard = new Map<string, AnswerEvent[]>();
  for (const event of events) {
    if (event.correct) continue;
    const current = wrongByCard.get(event.cardId) ?? [];
    current.push(event);
    wrongByCard.set(event.cardId, current);
  }
  const rows: (string | number | null)[][] = [
    ["词卡ID", "英文单词", "错题次数", "最近答错时间", "当前掌握度"],
  ];
  for (const [cardId, wrongs] of [...wrongByCard.entries()].sort(([left], [right]) => left.localeCompare(right))) {
    const latest = [...wrongs].sort((left, right) => right.answeredAt.localeCompare(left.answeredAt))[0];
    rows.push([
      cardId,
      latest?.targetWord ?? "",
      wrongs.length,
      latest?.answeredAt ?? null,
      profile.progress[cardId]?.meaning.mastery ?? 0,
    ]);
  }
  return csv(rows);
}

export function createExportArchive(
  profile: ChildProfile,
  events: readonly AnswerEvent[],
): Uint8Array {
  return zipSync({
    "全部答题记录.csv": strToU8(createAnswerCsv(events, "all")),
    "答对记录.csv": strToU8(createAnswerCsv(events, "correct")),
    "错题记录.csv": strToU8(createAnswerCsv(events, "incorrect")),
    "错题汇总.csv": strToU8(createWrongSummaryCsv(profile, events)),
  });
}

export function mergeEvents(
  primary: readonly AnswerEvent[],
  extra: readonly AnswerEvent[],
): readonly AnswerEvent[] {
  const byId = new Map(primary.map((event) => [event.id, event]));
  for (const event of extra) byId.set(event.id, event);
  return sorted([...byId.values()]);
}

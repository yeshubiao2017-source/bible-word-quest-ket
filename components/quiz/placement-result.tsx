"use client";

import type { ReactNode } from "react";
import {
  PLACEMENT_BAND_QUESTION_COUNTS,
  bandMasteryLabel,
  hasPlacementFatigueFlag,
  masteredPlacementBandCount,
  placementPercent,
  type PlacementSummary,
} from "../../lib/learning/placement";
import { BANDS } from "../../lib/learning/bands";

export type PlacementResultProps = Readonly<{
  summary: PlacementSummary;
  onEnterRecommended(): void;
  onRetake(): void;
}>;

const buttonClass =
  "min-h-12 rounded-2xl border-2 px-5 py-3 font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

export function PlacementResult({
  summary,
  onEnterRecommended,
  onRetake,
}: PlacementResultProps): ReactNode {
  const percent = placementPercent(summary.totalScore);
  const masteredBands = masteredPlacementBandCount(summary.bandScores);
  const fatigueFlag = hasPlacementFatigueFlag(summary.blockScores);
  const masteryText =
    masteredBands === 0
      ? "正在建立大等级 1 基础"
      : masteredBands === 5
        ? "5 个大等级均达到掌握线"
        : `掌握到大等级 ${masteredBands}`;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 p-4 sm:p-6">
      <header className="rounded-3xl border-2 border-emerald-200 bg-white p-6 text-center shadow-[0_6px_0_#a7f3d0]">
        <p className="text-sm font-extrabold text-emerald-700">入门测评完成</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900">
          {summary.totalScore} / 80 · {percent}%
        </h1>
        <p className="mt-2 font-extrabold text-slate-700">{masteryText}</p>
        <p className="mt-3 text-xl font-extrabold text-emerald-800">
          推荐大等级 {summary.recommendedBandId} · 从第 {summary.recommendedLevelId} 关开始
        </p>
      </header>

      <section className="rounded-3xl bg-amber-50 p-5" aria-label="各大等级测评成绩">
        <h2 className="mb-3 text-lg font-extrabold text-slate-900">分层成绩</h2>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {summary.bandScores.map((score, index) => (
            <li
              key={index + 1}
              className="rounded-2xl border border-amber-200 bg-white p-3 text-center font-bold text-slate-800"
            >
              大等级 {BANDS[index]!.id} · {BANDS[index]!.title}
              <span className="mt-1 block text-emerald-700">
                {score} / {PLACEMENT_BAND_QUESTION_COUNTS[index]}
              </span>
              <span className="mt-1 block text-xs text-slate-600">
                {bandMasteryLabel(score, BANDS[index]!.id)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section
        className="rounded-3xl border-2 border-sky-200 bg-sky-50 p-5"
        aria-label="四组测评成绩"
      >
        <h2 className="mb-3 text-lg font-extrabold text-slate-900">分组表现</h2>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {summary.blockScores.map((score, index) => (
            <li
              key={index + 1}
              className="rounded-2xl bg-white p-3 text-center font-bold text-slate-800"
            >
              第 {index + 1} 组
              <span className="mt-1 block text-sky-700">{score} / 20</span>
            </li>
          ))}
        </ol>
      </section>

      <section
        className={`rounded-3xl border-2 p-5 ${
          fatigueFlag
            ? "border-amber-300 bg-amber-50 text-amber-950"
            : "border-emerald-200 bg-emerald-50 text-emerald-950"
        }`}
        aria-label="结果完成度与可信度"
      >
        <p className="font-extrabold">
          完成度 100% · {fatigueFlag ? "可能受疲劳影响" : "完整结果"}
        </p>
        <p className="mt-2 text-sm font-semibold">
          {fatigueFlag
            ? "后 40 题比前 40 题明显下降。建议充分休息后再测一次；当前推荐关卡不是能力上限。"
            : "四组均按相同难度结构完成；较难的第 4–5 带题目合计占一半。"}
        </p>
        <p className="mt-2 text-xs font-semibold text-slate-600">
          本结果反映在课程英文情境与中文选项支持下的词义表现，不是标准化英语能力证书。
        </p>
      </section>

      <button
        type="button"
        className={`${buttonClass} w-full border-emerald-700 bg-emerald-600 text-white`}
        onClick={onEnterRecommended}
      >
        进入第 {summary.recommendedLevelId} 关
      </button>
      <button
        type="button"
        className={`${buttonClass} w-full border-slate-300 bg-white text-slate-700`}
        onClick={onRetake}
      >
        重新测评
      </button>
    </div>
  );
}

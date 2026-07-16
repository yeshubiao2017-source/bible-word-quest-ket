"use client";

import type { ReactNode } from "react";
import type { PlacementSummary } from "../../lib/learning/placement";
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
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 p-4 sm:p-6">
      <header className="rounded-3xl border-2 border-emerald-200 bg-white p-6 text-center shadow-[0_6px_0_#a7f3d0]">
        <p className="text-sm font-extrabold text-emerald-700">入门测评完成</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900">
          {summary.totalScore} / 50
        </h1>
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
              <span className="mt-1 block text-emerald-700">{score} / 10</span>
            </li>
          ))}
        </ol>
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

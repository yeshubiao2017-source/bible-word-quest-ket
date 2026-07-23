"use client";

import type { ReactNode } from "react";
import {
  PLACEMENT_BLOCK_QUESTIONS,
  PLACEMENT_TOTAL_QUESTIONS,
  isPlacementBreakIndex,
} from "../../lib/learning/placement";

export type PlacementBreakProps = Readonly<{
  completedQuestions: number;
  onContinue(): void;
  onBack(): void;
}>;

const buttonClass =
  "min-h-12 rounded-2xl border-2 px-5 py-3 font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

export function PlacementBreak({
  completedQuestions,
  onContinue,
  onBack,
}: PlacementBreakProps): ReactNode {
  if (!isPlacementBreakIndex(completedQuestions)) {
    throw new Error("INVALID_PLACEMENT_BREAK");
  }
  const completedBlock = completedQuestions / PLACEMENT_BLOCK_QUESTIONS;
  const nextBlock = completedBlock + 1;
  const completion = Math.round(
    (completedQuestions / PLACEMENT_TOTAL_QUESTIONS) * 100,
  );

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-xl items-center p-4 sm:p-6">
      <section
        aria-label={`第 ${completedBlock} 组完成`}
        className="w-full space-y-5 rounded-3xl border-2 border-amber-200 bg-white p-6 text-center shadow-[0_6px_0_#fde68a]"
      >
        <p className="text-5xl" aria-hidden="true">🌿</p>
        <div>
          <p className="text-sm font-extrabold text-amber-700">
            第 {completedBlock} 组完成
          </p>
          <h1 className="mt-2 text-3xl font-black text-slate-900">
            {completedQuestions} / {PLACEMENT_TOTAL_QUESTIONS}
          </h1>
          <p className="mt-2 font-extrabold text-emerald-800">
            完成度 {completion}%
          </p>
        </div>

        <div className="rounded-2xl bg-emerald-50 p-4 text-slate-700">
          <p className="font-extrabold text-emerald-900">
            建议休息 2–5 分钟
          </p>
          <p className="mt-2 text-sm font-semibold">
            喝口水、看看远处，准备好再继续。这里仅显示阶段进度，不代表最终等级。
          </p>
        </div>

        <button
          type="button"
          className={`${buttonClass} w-full border-emerald-700 bg-emerald-600 text-white`}
          aria-label={`开始第 ${nextBlock} 组`}
          onClick={onContinue}
        >
          开始第 {nextBlock} 组
        </button>
        <button
          type="button"
          className={`${buttonClass} w-full border-slate-300 bg-white text-slate-700`}
          aria-label="先回关卡地图"
          onClick={onBack}
        >
          先回关卡地图
        </button>
      </section>
    </div>
  );
}

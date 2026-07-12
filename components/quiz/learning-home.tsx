"use client";

import type { ReactNode } from "react";
import type { ChildProfile, SupportLevel } from "../../lib/learning/progress";
import type { PracticeMode } from "../../lib/learning/session";

export type LearningHomeProps = Readonly<{
  profile: ChildProfile;
  onStartPractice(mode: PracticeMode): void;
  onOpenStory(): void;
  onSwitchProfile(): void;
}>;

const levelLabels: Readonly<Record<SupportLevel, string>> = Object.freeze({
  support: "基础支持",
  standard: "标准",
  challenge: "挑战",
});

const activities: readonly Readonly<{
  mode: PracticeMode;
  title: string;
  description: string;
  icon: string;
}>[] = Object.freeze([
  { mode: "meaning", title: "词义练习", description: "读情境，选择中文意思", icon: "📘" },
  { mode: "listening", title: "听音辨词", description: "听单词，选择中文意思", icon: "🎧" },
  { mode: "phonics", title: "拼读填空", description: "找出缺少的字母组合", icon: "🔤" },
  { mode: "spelling", title: "完整拼词", description: "按顺序组合 sound blocks", icon: "🧩" },
]);

const buttonClass =
  "min-h-12 rounded-2xl border-2 px-4 py-3 text-left font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

export function LearningHome({
  profile,
  onStartPractice,
  onOpenStory,
  onSwitchProfile,
}: LearningHomeProps): ReactNode {
  const meaningLevel = profile.diagnostics.meaning?.supportLevel;
  const phonicsLevel = profile.diagnostics.phonics?.supportLevel;

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6">
      <header className="rounded-3xl bg-emerald-50 p-5">
        <div className="flex items-center gap-3">
          <span className="text-4xl" aria-hidden="true">{profile.avatar}</span>
          <div>
            <p className="text-sm font-bold text-emerald-700">今天继续学习</p>
            <h1 className="text-2xl font-extrabold text-slate-900">{profile.name}</h1>
          </div>
        </div>
        <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <p className="rounded-xl bg-white p-3 font-semibold">
            词义测评：{meaningLevel ? levelLabels[meaningLevel] : "待完成"}
          </p>
          <p className="rounded-xl bg-white p-3 font-semibold">
            拼读测评：{phonicsLevel ? levelLabels[phonicsLevel] : "待完成"}
          </p>
        </div>
      </header>

      <section className="grid gap-3" aria-label="学习活动">
        {activities.map((activity) => (
          <button
            key={activity.mode}
            type="button"
            data-practice-mode={activity.mode}
            className={`${buttonClass} border-slate-200 bg-white text-slate-900`}
            onClick={() => onStartPractice(activity.mode)}
          >
            <span className="mr-3 text-2xl" aria-hidden="true">{activity.icon}</span>
            <span>{activity.title}</span>
            <span className="ml-2 font-normal text-slate-600">{activity.description}</span>
          </button>
        ))}
        <button
          type="button"
          className={`${buttonClass} border-amber-300 bg-amber-50 text-amber-950`}
          onClick={onOpenStory}
        >
          <span className="mr-3 text-2xl" aria-hidden="true">📖</span>
          圣经故事听力
          <span className="ml-2 font-normal">听熟悉的英文故事</span>
        </button>
      </section>

      <button
        type="button"
        className={`${buttonClass} w-full border-slate-300 bg-white text-center text-slate-800`}
        onClick={onSwitchProfile}
      >
        切换学习档案
      </button>
    </main>
  );
}

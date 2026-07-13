"use client";

import type { ReactNode } from "react";
import { LEVELS } from "../../lib/content/levels";
import { MASTERED_AT } from "../../lib/learning/levels";
import type { ChildProfile } from "../../lib/learning/progress";
import { LevelPath } from "./level-path";

export type LearningHomeProps = Readonly<{
  profile: ChildProfile;
  onOpenLevel(levelId: number): void;
  onStartChallenge(levelId: number): void;
  onRetakePlacement(): void;
  onSwitchProfile(): void;
}>;

const buttonClass =
  "min-h-12 rounded-2xl border-2 px-4 py-3 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

export function LearningHome({
  profile,
  onOpenLevel,
  onStartChallenge,
  onRetakePlacement,
  onSwitchProfile,
}: LearningHomeProps): ReactNode {
  const mastered = Object.values(profile.progress).filter(
    (word) => word.meaning.mastery >= MASTERED_AT,
  ).length;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6">
      <header className="rounded-3xl border-2 border-emerald-200 bg-emerald-50 p-5">
        <div className="flex items-center gap-3">
          <span className="text-4xl" aria-hidden="true">{profile.avatar}</span>
          <div>
            <p className="text-sm font-bold text-emerald-700">KET 单词冒险</p>
            <h1 className="text-2xl font-extrabold text-slate-900">{profile.name}</h1>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 text-center text-sm font-bold">
          <p className="rounded-xl bg-white p-3">已掌握 {mastered} 个词</p>
          <p className="rounded-xl bg-white p-3">已获得 {profile.crowns.length} 个皇冠</p>
        </div>
      </header>

      <LevelPath
        levels={LEVELS}
        profile={profile}
        onOpenLevel={onOpenLevel}
        onStartChallenge={onStartChallenge}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          className={`${buttonClass} border-amber-300 bg-amber-50 text-amber-950`}
          onClick={onRetakePlacement}
        >
          重新测评
        </button>
        <button
          type="button"
          className={`${buttonClass} border-slate-300 bg-white text-slate-800`}
          onClick={onSwitchProfile}
        >
          切换学习档案
        </button>
      </div>
    </div>
  );
}

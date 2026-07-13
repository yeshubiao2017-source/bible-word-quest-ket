"use client";

import type { ReactNode } from "react";
import type { LevelDefinition } from "../../lib/content/levels";
import {
  MASTERED_AT,
  canOpenChallenge,
} from "../../lib/learning/levels";
import type { ChildProfile } from "../../lib/learning/progress";

export type LevelStatus = "locked" | "learning" | "challenge" | "crown";

export type LevelPathProps = Readonly<{
  levels: readonly LevelDefinition[];
  profile: ChildProfile;
  onOpenLevel(levelId: number): void;
  onStartChallenge(levelId: number): void;
}>;

function statusForLevel(
  level: LevelDefinition,
  profile: ChildProfile,
): LevelStatus {
  if (profile.crowns.includes(level.id)) return "crown";
  if (level.id > profile.unlockedThrough) return "locked";
  const progress = level.wordIds.map((wordId) =>
    Object.hasOwn(profile.progress, wordId)
      ? profile.progress[wordId]?.meaning
      : undefined,
  );
  const seen = progress.filter((word) => (word?.attempts ?? 0) > 0).length;
  const mastered = progress.filter(
    (word) => (word?.mastery ?? 0) >= MASTERED_AT,
  ).length;
  return canOpenChallenge({ seen, mastered, total: level.wordIds.length })
    ? "challenge"
    : "learning";
}

const statusLabel: Readonly<Record<LevelStatus, string>> = {
  locked: "尚未解锁",
  learning: "开始学习",
  challenge: "最终挑战",
  crown: "皇冠已获得",
};

const statusIcon: Readonly<Record<LevelStatus, string>> = {
  locked: "🔒",
  learning: "⭐",
  challenge: "⚔️",
  crown: "👑",
};

export function LevelPath({
  levels,
  profile,
  onOpenLevel,
  onStartChallenge,
}: LevelPathProps): ReactNode {
  return (
    <section aria-label="KET单词关卡" className="space-y-3">
      {levels.map((level, index) => {
        const status = statusForLevel(level, profile);
        const locked = status === "locked";
        const challenge = status === "challenge";
        return (
          <div
            key={level.id}
            className={`flex ${index % 2 === 0 ? "justify-start" : "justify-end"}`}
          >
            <button
              type="button"
              data-level-id={level.id}
              data-level-status={status}
              disabled={locked}
              className="min-h-20 w-[86%] rounded-3xl border-2 border-emerald-300 bg-white p-4 text-left shadow-[0_5px_0_#a7f3d0] transition enabled:active:translate-y-1 enabled:active:shadow-none disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none sm:w-[72%]"
              onClick={() =>
                challenge
                  ? onStartChallenge(level.id)
                  : onOpenLevel(level.id)
              }
            >
              <span className="mr-3 text-2xl" aria-hidden="true">
                {statusIcon[status]}
              </span>
              <span className="font-black text-slate-900">
                第 {level.id} 关 · {level.title}
              </span>
              <span className="mt-1 block pl-10 text-sm font-bold text-emerald-700">
                {statusLabel[status]} · {level.wordIds.length} 个词
              </span>
            </button>
          </div>
        );
      })}
    </section>
  );
}

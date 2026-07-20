"use client";

import { useState, type ReactNode } from "react";
import type { LevelDefinition } from "../../lib/content/levels";
import { BANDS, bandForLevel } from "../../lib/learning/bands";
import {
  MASTERED_AT,
  canOpenChallenge,
} from "../../lib/learning/levels";
import type { ChildProfile } from "../../lib/learning/progress";

export type LevelStatus = "locked" | "learning" | "challenge" | "crown";

export type LevelPathProps = Readonly<{
  levels: readonly LevelDefinition[];
  profile: ChildProfile;
  reviewMode?: boolean;
  onOpenLevel(levelId: number): void;
  onStartChallenge(levelId: number): void;
}>;

export function levelStatusFor(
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
  reviewMode = false,
  onOpenLevel,
  onStartChallenge,
}: LevelPathProps): ReactNode {
  const [expandedBandId, setExpandedBandId] = useState<number | null>(
    bandForLevel(profile.unlockedThrough).id,
  );

  return (
    <section aria-label="KET单词关卡" className="space-y-4">
      {BANDS.map((band) => {
        const bandLevels = band.levelIds.map((levelId) => levels[levelId - 1]!);
        const expanded = reviewMode || expandedBandId === band.id;
        const current = !reviewMode && band.levelIds.includes(profile.unlockedThrough);
        const crowned = band.levelIds.filter((levelId) =>
          profile.crowns.includes(levelId)).length;
        const panelId = `band-${band.id}-levels`;
        return (
          <section
            key={band.id}
            data-band-id={band.id}
            data-band-current={current}
            className="overflow-hidden rounded-3xl border-2 border-emerald-200 bg-emerald-50 shadow-[0_5px_0_#a7f3d0]"
          >
            <button
              type="button"
              className="flex min-h-16 w-full items-center gap-3 px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-emerald-700"
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => {
                if (!reviewMode) {
                  setExpandedBandId((openBandId) =>
                    openBandId === band.id ? null : band.id,
                  );
                }
              }}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-xl font-black text-emerald-800">
                {band.id}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-black text-slate-900">
                  大等级 {band.id} · {band.title}
                </span>
                <span className="mt-0.5 block text-sm font-bold text-emerald-800">
                  {reviewMode
                    ? `第 ${band.levelIds[0]}–${band.levelIds.at(-1)} 关 · 全部可审阅`
                    : `第 ${band.levelIds[0]}–${band.levelIds.at(-1)} 关 · 已获 ${crowned} 个皇冠`}
                </span>
              </span>
              <span className="text-xl font-black text-emerald-800" aria-hidden="true">
                {expanded ? "−" : "+"}
              </span>
            </button>

            <div
              id={panelId}
              hidden={!expanded}
              className="space-y-3 border-t-2 border-emerald-200 bg-amber-50 p-4"
            >
              {bandLevels.map((level) => {
                const status = levelStatusFor(level, profile);
                const locked = status === "locked";
                const challenge = status === "challenge";
                return (
                  <div
                    key={level.id}
                    className={`flex ${level.id % 2 === 1 ? "justify-start" : "justify-end"}`}
                  >
                    <button
                      type="button"
                      data-level-id={level.id}
                      data-level-status={status}
                      disabled={locked}
                      className="min-h-20 w-[90%] rounded-3xl border-2 border-emerald-300 bg-white p-4 text-left shadow-[0_5px_0_#a7f3d0] transition enabled:active:translate-y-1 enabled:active:shadow-none disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none sm:w-[78%]"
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
            </div>
          </section>
        );
      })}
    </section>
  );
}

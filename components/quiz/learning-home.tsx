"use client";

import type { ReactNode } from "react";
import { LEVELS } from "../../lib/content/levels";
import { WORD_CARD_INDEX } from "../../lib/content/words";
import { MASTERED_AT } from "../../lib/learning/levels";
import type { ChildProfile } from "../../lib/learning/progress";
import { LevelPath } from "./level-path";

export type LearningHomeProps = Readonly<{
  profile: ChildProfile;
  onOpenLevel(levelId: number): void;
  onStartChallenge(levelId: number): void;
  onStartPlacement(): void;
  onRetakePlacement(): void;
  onSwitchProfile(): void;
}>;

const buttonClass =
  "min-h-12 rounded-2xl border-2 px-4 py-3 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

export function LearningHome({
  profile,
  onOpenLevel,
  onStartChallenge,
  onStartPlacement,
  onRetakePlacement,
  onSwitchProfile,
}: LearningHomeProps): ReactNode {
  const catalogIds = new Set(WORD_CARD_INDEX.byCardId.keys());
  const mastered = Object.entries(profile.progress).filter(
    ([wordId, word]) =>
      catalogIds.has(wordId) && word.meaning.mastery >= MASTERED_AT,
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

      {profile.placement === null ? (
        <>
          {profile.legacyPlacement ? (
            <p className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-center font-bold text-amber-950">
              旧版测评记录已保留。请完成新版 5 大等级测评，获取新的起始关卡建议。
            </p>
          ) : null}
          <section
            className="grid gap-3 sm:grid-cols-3"
            aria-label="学习功能概览"
          >
            <p className="rounded-2xl border-2 border-emerald-200 bg-white p-4 text-center font-bold text-emerald-900">
              50 题分层测评
            </p>
            <p className="rounded-2xl border-2 border-sky-200 bg-white p-4 text-center font-bold text-sky-900">
              5 个大等级 · 49 关
            </p>
            <p className="rounded-2xl border-2 border-amber-200 bg-white p-4 text-center font-bold text-amber-900">
              进度只保存在这台设备
            </p>
          </section>

          <button
            type="button"
            className={`${buttonClass} w-full border-emerald-700 bg-emerald-600 text-white`}
            aria-label={
              profile.placementSession
                ? "继续测评"
                : "开始 50 题入门测评"
            }
            onClick={onStartPlacement}
          >
            {profile.placementSession
              ? `继续测评 · 已完成 ${profile.placementSession.index} / 50 题`
              : "开始 50 题入门测评"}
          </button>

          <section aria-label="KET单词关卡预览" className="space-y-3">
            {LEVELS.map((level, index) => (
              <div
                key={level.id}
                className={`flex ${index % 2 === 0 ? "justify-start" : "justify-end"}`}
              >
                <button
                  type="button"
                  data-level-id={level.id}
                  data-level-status="locked"
                  disabled
                  className="min-h-20 w-[86%] rounded-3xl border-2 border-slate-200 bg-slate-100 p-4 text-left text-slate-400 sm:w-[72%]"
                >
                  <span className="mr-3 text-2xl" aria-hidden="true">🔒</span>
                  <span className="font-black">
                    第 {level.id} 关 · {level.title}
                  </span>
                  <span className="mt-1 block pl-10 text-sm font-bold">
                    完成测评后解锁 · {level.wordIds.length} 个词
                  </span>
                </button>
              </div>
            ))}
          </section>
        </>
      ) : (
        <>
          {profile.crowns.includes(49) ? (
            <p className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-center text-lg font-black text-amber-950">
              👑 完整课程已完成！49 关全部通关。
            </p>
          ) : null}
          <p className="rounded-2xl bg-white p-4 text-center font-bold text-emerald-900">
            上次测评推荐第 {profile.placement.recommendedLevelId} 关
          </p>
          <LevelPath
            levels={LEVELS}
            profile={profile}
            onOpenLevel={onOpenLevel}
            onStartChallenge={onStartChallenge}
          />
        </>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {profile.placement && profile.placementSession ? (
          <button
            type="button"
            className={`${buttonClass} border-amber-300 bg-amber-50 text-amber-950`}
            aria-label="继续测评"
            onClick={onStartPlacement}
          >
            继续测评 · 已完成 {profile.placementSession.index} / 50 题
          </button>
        ) : profile.placement ? (
          <button
            type="button"
            className={`${buttonClass} border-amber-300 bg-amber-50 text-amber-950`}
            aria-label="重新测评"
            onClick={onRetakePlacement}
          >
            重新测评
          </button>
        ) : null}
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

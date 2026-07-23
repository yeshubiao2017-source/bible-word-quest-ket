"use client";

import type { ReactNode } from "react";
import { LEVELS } from "../../lib/content/levels";
import { WORD_CARD_INDEX } from "../../lib/content/words";
import { MASTERED_AT } from "../../lib/learning/levels";
import type { ChildProfile } from "../../lib/learning/progress";
import { AvatarImage } from "./avatar-image";
import { LeaderboardCard } from "./leaderboard-card";
import { LevelPath } from "./level-path";

export type LearningHomeProps = Readonly<{
  profile: ChildProfile;
  reviewMode?: boolean;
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
  reviewMode = false,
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
          <AvatarImage avatar={profile.avatar} decorative className="size-16" priority />
          <div>
            <p className="text-sm font-bold text-emerald-700">
              {reviewMode ? "课程质量审阅" : "KET 单词冒险"}
            </p>
            <h1 className="text-2xl font-extrabold text-slate-900">{profile.name}</h1>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 text-center text-sm font-bold">
          <p className="rounded-xl bg-white p-3">
            {reviewMode ? "全部 49 关已开放" : `已掌握 ${mastered} 个词`}
          </p>
          <p className="rounded-xl bg-white p-3">
            {reviewMode ? "答题不写入儿童档案" : `已获得 ${profile.crowns.length} 个皇冠`}
          </p>
        </div>
      </header>

      {!reviewMode ? <LeaderboardCard profile={profile} /> : null}

      {reviewMode ? (
        <>
          <section
            aria-label="管理员审阅说明"
            className="rounded-3xl border-2 border-violet-200 bg-violet-50 p-5 text-center"
          >
            <h2 className="text-xl font-black text-slate-900">管理员审阅模式</h2>
            <p className="mt-2 font-semibold text-slate-700">
              下方已展开全部关卡。点击任一关可逐题检查词义、情境、朗读和选项；本次答题不会影响儿童的学习记录。
            </p>
          </section>
          <LevelPath
            levels={LEVELS}
            profile={profile}
            reviewMode
            onOpenLevel={onOpenLevel}
            onStartChallenge={onStartChallenge}
          />
        </>
      ) : profile.placement === null ? (
        <>
          {profile.legacyPlacement ? (
            <p className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-center font-bold text-amber-950">
              旧版测评记录已保留。可以参加新版可选测评获取起点建议，也可以直接从第 1 关开始。
            </p>
          ) : null}
          <section
            className="grid gap-3 sm:grid-cols-3"
            aria-label="学习功能概览"
          >
            <p className="rounded-2xl border-2 border-emerald-200 bg-white p-4 text-center font-bold text-emerald-900">
              可选 80 题分层测评
            </p>
            <p className="rounded-2xl border-2 border-sky-200 bg-white p-4 text-center font-bold text-sky-900">
              5 个大等级 · 49 关
            </p>
            <p className="rounded-2xl border-2 border-amber-200 bg-white p-4 text-center font-bold text-amber-900">
              本机 + 云端双重备份
            </p>
          </section>

          <section
            aria-label="选择开始方式"
            className="space-y-3 rounded-3xl border-2 border-emerald-200 bg-white p-5"
          >
            <h2 className="text-center text-xl font-black text-slate-900">
              选择开始方式
            </h2>
            <p className="text-center font-semibold text-slate-600">
              测评只用于推荐起始关卡，不是进入课程的必做条件。
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                className={`${buttonClass} border-emerald-700 bg-emerald-600 text-white`}
                aria-label="直接开始第 1 关"
                onClick={() => onOpenLevel(1)}
              >
                直接开始第 1 关
              </button>
              <button
                type="button"
                className={`${buttonClass} border-amber-300 bg-amber-50 text-amber-950`}
                aria-label={
                  profile.placementSession
                    ? "继续测评"
                    : "参加可选分级测评"
                }
                onClick={onStartPlacement}
              >
                {profile.placementSession
                  ? `继续测评 · 已完成 ${profile.placementSession.index} / 80 题`
                  : "参加可选分级测评"}
              </button>
            </div>
          </section>

          <LevelPath
            levels={LEVELS}
            profile={profile}
            onOpenLevel={onOpenLevel}
            onStartChallenge={onStartChallenge}
          />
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
          {profile.placement.version === 5 && profile.priorPlacement ? (
            <p className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 text-center text-sm font-semibold text-slate-700">
              旧 50 题结果已作为历史记录保留，不与本次 80 题分数合并。
            </p>
          ) : null}
          <LevelPath
            levels={LEVELS}
            profile={profile}
            onOpenLevel={onOpenLevel}
            onStartChallenge={onStartChallenge}
          />
        </>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {!reviewMode && profile.placement && profile.placementSession ? (
          <button
            type="button"
            className={`${buttonClass} border-amber-300 bg-amber-50 text-amber-950`}
            aria-label="继续测评"
            onClick={onStartPlacement}
          >
            继续测评 · 已完成 {profile.placementSession.index} / 80 题
          </button>
        ) : !reviewMode && profile.placement ? (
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
          {reviewMode ? "返回学习档案" : "切换学习档案"}
        </button>
      </div>
    </div>
  );
}

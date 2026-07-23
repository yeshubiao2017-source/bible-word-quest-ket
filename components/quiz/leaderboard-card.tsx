"use client";

import { useEffect, useState, type ReactNode } from "react";
import { fetchLeaderboard } from "../../lib/cloud/client";
import {
  LEADERBOARD_ELIGIBILITY_LEVEL,
  leaderboardStatsFor,
  type LeaderboardEntry,
} from "../../lib/cloud/leaderboard";
import type { ChildProfile } from "../../lib/learning/progress";
import { CLOUD_PROFILE_SYNCED_EVENT } from "../../lib/cloud/protocol";
import { AvatarImage } from "./avatar-image";

type LeaderboardState =
  | Readonly<{ kind: "loading" }>
  | Readonly<{ kind: "ready"; entries: readonly LeaderboardEntry[] }>
  | Readonly<{ kind: "error" }>;

export type LeaderboardListProps = Readonly<{
  entries: readonly LeaderboardEntry[];
}>;

function rankBadge(rank: number): string {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return String(rank);
}

export function LeaderboardList({ entries }: LeaderboardListProps): ReactNode {
  if (entries.length === 0) {
    return (
      <p className="rounded-2xl bg-white p-4 text-center font-bold text-slate-600">
        榜单正在等待第一位完成大等级 1 的冒险家。
      </p>
    );
  }

  return (
    <ol
      className="max-h-96 space-y-2 overflow-y-auto pr-1"
      aria-label="匿名闯关排行榜"
    >
      {entries.map((entry) => (
        <li
          key={`${entry.rank}-${entry.anonymousAlias}`}
          className="grid grid-cols-[2.25rem_3rem_minmax(0,1fr)] items-center gap-2 rounded-2xl border border-amber-200 bg-white p-2 sm:grid-cols-[2.5rem_3rem_minmax(0,1fr)_auto] sm:gap-3 sm:px-3"
        >
          <span
            className="text-center text-lg font-black text-amber-800"
            aria-label={`第 ${entry.rank} 名`}
          >
            {rankBadge(entry.rank)}
          </span>
          <AvatarImage avatar={entry.avatarId} decorative className="size-12" />
          <span className="min-w-0">
            <span className="block truncate font-extrabold text-slate-900">
              {entry.anonymousAlias}
            </span>
            <span className="block text-xs font-bold text-slate-600 sm:hidden">
              最高第 {entry.highestLevel} 关 · 掌握 {entry.masteredWords} 词
            </span>
          </span>
          <span className="hidden text-right text-sm font-bold text-slate-700 sm:block">
            最高第 {entry.highestLevel} 关
            <span className="ml-3 text-emerald-700">
              掌握 {entry.masteredWords} 词
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export type LeaderboardCardProps = Readonly<{
  profile: ChildProfile;
}>;

export function LeaderboardCard({ profile }: LeaderboardCardProps): ReactNode {
  const [state, setState] = useState<LeaderboardState>({ kind: "loading" });
  const stats = leaderboardStatsFor(profile);

  useEffect(() => {
    let cancelled = false;
    let requestVersion = 0;
    function load() {
      const version = ++requestVersion;
      void fetchLeaderboard(window.fetch.bind(window))
        .then((payload) => {
          if (!cancelled && version === requestVersion) {
            setState({ kind: "ready", entries: payload.entries });
          }
        })
        .catch(() => {
          if (!cancelled && version === requestVersion) {
            setState({ kind: "error" });
          }
        });
    }
    function handleCloudSync(event: Event) {
      const profileId = (event as CustomEvent<{ profileId?: unknown }>).detail
        ?.profileId;
      if (profileId === profile.id) load();
    }
    load();
    window.addEventListener(CLOUD_PROFILE_SYNCED_EVENT, handleCloudSync);
    return () => {
      cancelled = true;
      window.removeEventListener(CLOUD_PROFILE_SYNCED_EVENT, handleCloudSync);
    };
  }, [profile.id, profile.crowns, profile.progress]);

  return (
    <section
      aria-labelledby="leaderboard-title"
      className="space-y-3 rounded-3xl border-2 border-amber-300 bg-amber-50 p-5"
    >
      <div className="flex items-start gap-3">
        <span className="text-3xl" aria-hidden="true">🏆</span>
        <div>
          <h2 id="leaderboard-title" className="text-xl font-black text-slate-900">
            匿名闯关排行榜
          </h2>
          <p className="mt-1 text-sm font-semibold text-slate-700">
            {stats.eligible
              ? "已完成大等级 1，云端同步后默认以系统匿名代号上榜。"
              : `完成第 ${LEADERBOARD_ELIGIBILITY_LEVEL} 关后，将默认以系统匿名代号上榜。`}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600">
            只显示匿名代号、头像、最高关卡和掌握词数，不显示孩子的档案名。
          </p>
        </div>
      </div>

      {state.kind === "loading" ? (
        <p role="status" className="rounded-2xl bg-white p-4 text-center font-bold text-slate-600">
          正在读取排行榜…
        </p>
      ) : state.kind === "error" ? (
        <p role="status" className="rounded-2xl bg-white p-4 text-center font-bold text-slate-600">
          排行榜暂时无法连接，学习进度仍会照常保存。
        </p>
      ) : (
        <LeaderboardList entries={state.entries} />
      )}
    </section>
  );
}

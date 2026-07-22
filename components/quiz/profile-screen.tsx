"use client";

import type { ChangeEvent, FormEvent, ReactNode } from "react";
import type { ChildProfile } from "../../lib/learning/progress";
import {
  AVATAR_OPTIONS,
  avatarOptionFor,
  type AvatarOption,
} from "../../lib/cloud/avatars";

export type ProfileScreenProps = Readonly<{
  profiles: readonly ChildProfile[];
  activeProfileId: string | null;
  name: string;
  avatar: string;
  error: string;
  onSelectProfile(profileId: string): void;
  onNameChange(name: string): void;
  onAvatarChange(avatar: string): void;
  onCreate(): void;
  onOpenAdminReview?(): void;
  onOpenParentTools?(): void;
  cloudStatus?: string;
}>;

const buttonClass =
  "min-h-12 rounded-2xl border-2 px-4 py-3 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

function profileStatus(profile: ChildProfile): string {
  if (profile.placementSession) {
    return `继续测评 · 已完成 ${profile.placementSession.index} / 50 题`;
  }
  if (profile.placement) {
    return `进入关卡 · 推荐第 ${profile.placement.recommendedLevelId} 关`;
  }
  if (profile.legacyPlacement) {
    return "旧版测评已保存 · 可直接进入第 1 关";
  }
  return "可直接进入第 1 关 · 测评可选";
}

export function ProfileScreen({
  profiles,
  activeProfileId,
  name,
  avatar,
  error,
  onSelectProfile,
  onNameChange,
  onAvatarChange,
  onCreate,
  onOpenAdminReview,
  onOpenParentTools,
  cloudStatus,
}: ProfileScreenProps): ReactNode {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onCreate();
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 p-4 sm:p-6">
      <header className="text-center">
        <p className="text-4xl" aria-hidden="true">📖</p>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          选择学习档案
        </h1>
        <p className="mt-2 text-slate-600">每个孩子都有自己的测评和学习进度。</p>
      </header>

      <section
        className="grid gap-3 sm:grid-cols-3"
        aria-label="学习功能概览"
      >
        <p className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4 text-center font-bold text-emerald-900">
          可选 50 题分层测评
        </p>
        <p className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-4 text-center font-bold text-sky-900">
          5 个大等级 · 49 关
        </p>
        <p className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 text-center font-bold text-amber-900">
          本机 + 云端双重备份
        </p>
      </section>

      {profiles.length > 0 ? (
        <section className="grid gap-3" aria-label="已有档案">
          {profiles.slice(0, 3).map((profile) => {
            const active = profile.id === activeProfileId;
            return (
              <button
                key={profile.id}
                type="button"
                className={`${buttonClass} flex items-center gap-3 text-left ${
                  active
                    ? "border-emerald-600 bg-emerald-50 text-emerald-950"
                    : "border-slate-200 bg-white text-slate-900"
                }`}
                aria-pressed={active}
                onClick={() => onSelectProfile(profile.id)}
              >
                <span className="text-3xl" aria-hidden="true">{avatarOptionFor(profile.avatar).emoji}</span>
                <span>
                  <span className="block">{profile.name}</span>
                  <span className="mt-1 block text-sm font-semibold text-slate-600">
                    {profileStatus(profile)}
                  </span>
                </span>
                {active ? <span className="ml-auto text-sm">当前档案</span> : null}
              </button>
            );
          })}
        </section>
      ) : null}

      {profiles.length < 3 ? (
        <form
          className="space-y-4 rounded-3xl border-2 border-sky-200 bg-sky-50 p-5"
          onSubmit={submit}
        >
          <h2 className="text-xl font-extrabold text-slate-900">创建新档案</h2>
          <label className="block font-bold text-slate-800">
            孩子的名字
            <input
              className="mt-2 min-h-12 w-full rounded-2xl border-2 border-slate-300 bg-white px-4 text-base font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              type="text"
              value={name}
              maxLength={24}
              autoComplete="off"
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                onNameChange(event.currentTarget.value)
              }
            />
          </label>
          <fieldset>
            <legend className="font-bold text-slate-800">选择学习伙伴</legend>
            <p className="mt-1 text-sm font-semibold text-slate-600">
              选一个喜欢的女孩角色，或一位圣经故事小伙伴。
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {AVATAR_OPTIONS.map((candidate: AvatarOption) => (
                <button
                  key={candidate.id}
                  type="button"
                  className={`${buttonClass} flex min-h-24 flex-col items-center justify-center gap-1 text-3xl ${
                    avatar === candidate.id
                      ? "border-sky-600 bg-white"
                      : "border-sky-200 bg-sky-100"
                  }`}
                  aria-label={`选择头像 ${candidate.label}`}
                  aria-pressed={avatar === candidate.id}
                  onClick={() => onAvatarChange(candidate.id)}
                >
                  <span aria-hidden="true">{candidate.emoji}</span>
                  <span className="text-xs font-extrabold text-slate-700">{candidate.label}</span>
                </button>
              ))}
            </div>
          </fieldset>
          {error ? <p role="alert" className="font-bold text-rose-700">{error}</p> : null}
          <button
            type="submit"
            className={`${buttonClass} w-full border-emerald-700 bg-emerald-600 text-white`}
          >
            创建档案
          </button>
        </form>
      ) : (
        <p className="rounded-2xl bg-amber-50 p-4 text-center font-bold text-amber-900">
          最多创建 3 个儿童档案。请选择已有档案继续学习。
        </p>
      )}

      <section className="rounded-3xl border-2 border-violet-200 bg-violet-50 p-5">
        <div className="flex items-center gap-3">
          <span className="text-3xl" aria-hidden="true">👨‍👩‍👧</span>
          <div>
            <h2 className="font-extrabold text-slate-900">家长小工具</h2>
            <p className="mt-1 text-sm font-semibold text-slate-600">
              {cloudStatus ?? "本机和云端会分别保存学习记录。"}
            </p>
          </div>
        </div>
        <button
          type="button"
          className={`${buttonClass} mt-4 w-full border-violet-700 bg-violet-600 text-white`}
          onClick={onOpenParentTools}
        >
          备份、恢复与导出
        </button>
      </section>

      <details className="rounded-2xl border-2 border-slate-200 bg-white p-4">
        <summary className="cursor-pointer font-bold text-slate-700">管理员审阅（不记录儿童进度）</summary>
        <p className="mt-2 text-sm font-semibold text-slate-600">
          可查看全部 49 关并进入任一关测试；不会写入儿童档案。
        </p>
        <button
          type="button"
          className={`${buttonClass} mt-3 w-full border-slate-500 bg-slate-100 text-slate-800`}
          onClick={onOpenAdminReview}
        >
          打开管理员审阅
        </button>
      </details>
    </div>
  );
}

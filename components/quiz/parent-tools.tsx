"use client";

import type { FormEvent, ReactNode } from "react";
import type { ChildProfile } from "../../lib/learning/progress";
import type { ExportKind } from "../../lib/cloud/export";
import { avatarOptionFor } from "../../lib/cloud/avatars";

export type ParentToolsProps = Readonly<{
  profile: ChildProfile | null;
  recoveryCode: string | null;
  cloudStatus: string;
  error: string;
  recoveryInput: string;
  deleteConfirmation: string;
  deleting: boolean;
  onBack(): void;
  onCopyRecoveryCode(): void;
  onExport(kind: ExportKind): void;
  onRecoveryInputChange(value: string): void;
  onRecover(): void;
  onDeleteConfirmationChange(value: string): void;
  onDelete(): void;
}>;

const buttonClass =
  "min-h-12 rounded-2xl border-2 px-4 py-3 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

export function ParentTools({
  profile,
  recoveryCode,
  cloudStatus,
  error,
  recoveryInput,
  deleteConfirmation,
  deleting,
  onBack,
  onCopyRecoveryCode,
  onExport,
  onRecoveryInputChange,
  onRecover,
  onDeleteConfirmationChange,
  onDelete,
}: ParentToolsProps): ReactNode {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onRecover();
  }

  const avatar = profile ? avatarOptionFor(profile.avatar) : null;
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 p-4 sm:p-6">
      <header className="flex items-center gap-3">
        <button
          type="button"
          className={`${buttonClass} border-slate-300 bg-white text-slate-800`}
          aria-label="返回学习档案"
          onClick={onBack}
        >
          返回
        </button>
        <div>
          <p className="text-sm font-extrabold text-violet-700">请由家长操作</p>
          <h1 className="text-2xl font-black text-slate-900">家长小工具</h1>
        </div>
      </header>

      {profile ? (
        <section className="rounded-3xl border-2 border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-center gap-3">
            <span className="text-4xl" aria-hidden="true">{avatar?.emoji}</span>
            <div>
              <h2 className="font-extrabold text-slate-900">{profile.name} 的学习记录</h2>
              <p className="mt-1 text-sm font-semibold text-emerald-800">云端状态：{cloudStatus}</p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
            <h3 className="font-extrabold text-amber-950">家长恢复码</h3>
            <p className="mt-1 text-sm font-semibold text-amber-900">
              请保存在家长可找到的地方。换设备、恢复或导出这个档案时需要它。
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <output className="min-h-12 flex-1 rounded-2xl border-2 border-amber-300 bg-white px-3 py-3 font-mono text-xs font-bold text-slate-800">
                {recoveryCode ?? "正在准备恢复码…"}
              </output>
              <button
                type="button"
                className={`${buttonClass} border-amber-600 bg-amber-500 text-amber-950 disabled:opacity-50`}
                disabled={!recoveryCode}
                onClick={onCopyRecoveryCode}
              >
                复制恢复码
              </button>
            </div>
          </div>

          <div className="mt-5">
            <h3 className="font-extrabold text-slate-900">导出学习记录</h3>
            <p className="mt-1 text-sm font-semibold text-slate-600">
              一键导出会同时下载全部、答对、错题和错题汇总四份记录。
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                className={`${buttonClass} border-emerald-700 bg-emerald-600 text-white sm:col-span-3`}
                onClick={() => onExport("all")}
              >
                一键导出全部（ZIP）
              </button>
              <button
                type="button"
                className={`${buttonClass} border-sky-300 bg-sky-50 text-sky-950`}
                onClick={() => onExport("correct")}
              >
                仅导出答对
              </button>
              <button
                type="button"
                className={`${buttonClass} border-rose-300 bg-rose-50 text-rose-950`}
                onClick={() => onExport("incorrect")}
              >
                仅导出错题
              </button>
              <button
                type="button"
                className={`${buttonClass} border-violet-300 bg-violet-50 text-violet-950`}
                onClick={() => onExport("summary")}
              >
                导出错题汇总
              </button>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border-2 border-rose-300 bg-rose-50 p-4">
            <h3 className="font-extrabold text-rose-950">永久删除档案</h3>
            <p className="mt-1 text-sm font-semibold text-rose-900">
              将永久删除这个档案在本机和云端的学习记录、恢复码与答题记录，删除后无法恢复。
            </p>
            <p className="mt-2 text-sm text-rose-800">
              如果其他设备仍保存这个档案，也要在那些设备分别删除，避免它再次同步上传。
            </p>
            <label className="mt-4 block font-bold text-rose-950">
              输入档案名 {profile.name} 确认
              <input
                className="mt-2 min-h-12 w-full rounded-2xl border-2 border-rose-300 bg-white px-4 text-base font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                type="text"
                value={deleteConfirmation}
                autoComplete="off"
                onChange={(event) =>
                  onDeleteConfirmationChange(event.currentTarget.value)
                }
              />
            </label>
            <button
              type="button"
              className={`${buttonClass} mt-4 w-full border-rose-800 bg-rose-700 text-white disabled:cursor-not-allowed disabled:opacity-50`}
              aria-label={`永久删除 ${profile.name} 的档案`}
              disabled={deleting || deleteConfirmation !== profile.name}
              onClick={onDelete}
            >
              {deleting ? "正在永久删除…" : "永久删除这个档案"}
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl border-2 border-sky-200 bg-sky-50 p-5">
          <h2 className="font-extrabold text-slate-900">还没有选择本机档案</h2>
          <p className="mt-1 text-sm font-semibold text-slate-600">
            可以先从另一台设备恢复云端档案，再开始学习。
          </p>
        </section>
      )}

      <form className="rounded-3xl border-2 border-violet-200 bg-violet-50 p-5" onSubmit={submit}>
        <h2 className="font-extrabold text-slate-900">从另一台设备恢复档案</h2>
        <p className="mt-1 text-sm font-semibold text-slate-600">
          输入该档案的家长恢复码；不会显示或搜索其他孩子的档案。
        </p>
        <label className="mt-4 block font-bold text-slate-800">
          家长恢复码
          <input
            className="mt-2 min-h-12 w-full rounded-2xl border-2 border-violet-200 bg-white px-4 font-mono text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            value={recoveryInput}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => onRecoveryInputChange(event.currentTarget.value.trim())}
          />
        </label>
        <button
          type="submit"
          className={`${buttonClass} mt-4 w-full border-violet-700 bg-violet-600 text-white`}
        >
          恢复这个档案
        </button>
      </form>

      {error ? <p role="alert" className="rounded-2xl bg-rose-50 p-4 font-bold text-rose-700">{error}</p> : null}
    </div>
  );
}

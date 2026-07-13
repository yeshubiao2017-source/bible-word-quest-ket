"use client";

import type { ReactNode } from "react";
import type { StoryGloss } from "../../lib/content/words";
import type { Question } from "../../lib/learning/learning";
import type { PracticeMode } from "../../lib/learning/session";

export type LearningQuestionCardProps = Readonly<{
  question: Question;
  mode: PracticeMode | "diagnostic";
  progressLabel: string;
  contextSentence: string;
  glosses: readonly StoryGloss[];
  answered: boolean;
  correct: boolean | null;
  selectedAnswer: string;
  selectedTileIndexes: readonly number[];
  onSelect(answer: string): void;
  onSelectTile(index: number): void;
  onUndoTile(): void;
  onClearTiles(): void;
  onCheck(): void;
  onContinue(): void;
  onSpeak(text: string): void;
  onBack?: () => void;
}>;

const buttonClass =
  "min-h-12 rounded-2xl border-2 px-4 py-3 text-base font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-50";

function questionTitle(
  question: Question,
  mode: LearningQuestionCardProps["mode"],
  answered: boolean,
): string {
  if (mode === "listening" && !answered) return "听一听，选择正确的中文意思";
  if (question.type === "meaning") return `单词：${question.targetWord}`;
  if (question.type === "phonics-scaffold") return "选择缺少的字母组合";
  return "按顺序拼出完整单词";
}

export function LearningQuestionCard({
  question,
  mode,
  progressLabel,
  contextSentence,
  glosses,
  answered,
  correct,
  selectedAnswer,
  selectedTileIndexes,
  onSelect,
  onSelectTile,
  onUndoTile,
  onClearTiles,
  onCheck,
  onContinue,
  onSpeak,
  onBack,
}: LearningQuestionCardProps): ReactNode {
  const isOrdering = question.type === "phonics-ordering";
  const hasAnswer = selectedAnswer.length > 0;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-4 sm:p-6">
      <header className="space-y-2 text-center">
        {onBack ? (
          <button
            type="button"
            className={`${buttonClass} w-full border-slate-300 bg-white text-slate-800 sm:w-auto`}
            aria-label="返回功能首页"
            onClick={onBack}
          >
            ← 返回功能首页
          </button>
        ) : null}
        <p className="text-sm font-bold text-emerald-700">{progressLabel}</p>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {questionTitle(question, mode, answered)}
        </h1>
      </header>

      <section
        data-section="bible-context"
        className="rounded-3xl border-2 border-amber-200 bg-amber-50 p-5 shadow-sm"
      >
        <p className="mb-2 text-sm font-bold text-amber-800">圣经情境</p>
        <blockquote className="text-lg font-semibold leading-relaxed text-slate-900">
          {contextSentence}
        </blockquote>
        <p className="mt-2 text-sm text-slate-600">{question.reference}</p>
        <button
          type="button"
          className={`${buttonClass} mt-4 w-full border-amber-400 bg-white text-amber-900`}
          aria-label="朗读情境句"
          onClick={() => onSpeak(question.sentence)}
        >
          🔊 朗读情境句
        </button>
      </section>

      <section className="space-y-3" aria-label="题目提示">
        <button
          type="button"
          className={`${buttonClass} w-full border-sky-400 bg-sky-50 text-sky-900`}
          aria-label={
            mode === "listening" && !answered ? "播放单词" : "朗读单词"
          }
          onClick={() => onSpeak(question.targetWord)}
        >
          🔊 {mode === "listening" && !answered ? "播放单词" : "朗读单词"}
        </button>
        {question.type === "phonics-scaffold" ? (
          <p className="rounded-2xl bg-slate-100 p-4 text-center text-3xl font-black tracking-widest text-slate-900">
            {question.prompt}
          </p>
        ) : null}
      </section>

      <section
        data-section="answer-controls"
        className="space-y-3"
        aria-label="答案选项"
      >
        {isOrdering ? (
          <>
            <output
              className="block min-h-12 rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50 p-3 text-center text-2xl font-black tracking-widest text-violet-950"
              aria-label="当前拼词答案"
            >
              {selectedAnswer || "…"}
            </output>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {question.tiles.map((tile, index) => (
                <button
                  key={`${tile}-${index}`}
                  type="button"
                  className={`${buttonClass} border-violet-300 bg-white text-xl text-violet-950`}
                  data-tile-index={index}
                  disabled={answered || selectedTileIndexes.includes(index)}
                  aria-label={`选择字母块 ${tile}`}
                  onClick={() => onSelectTile(index)}
                >
                  {tile}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                className={`${buttonClass} border-slate-300 bg-white text-slate-800`}
                disabled={answered || selectedTileIndexes.length === 0}
                onClick={onUndoTile}
              >
                撤销
              </button>
              <button
                type="button"
                className={`${buttonClass} border-slate-300 bg-white text-slate-800`}
                disabled={answered || selectedTileIndexes.length === 0}
                onClick={onClearTiles}
              >
                清空
              </button>
            </div>
          </>
        ) : (
          <div className="grid gap-3">
            {question.choices.map((choice) => (
              <button
                key={choice}
                type="button"
                className={`${buttonClass} border-emerald-300 bg-white text-slate-900 aria-pressed:border-emerald-600 aria-pressed:bg-emerald-50`}
                disabled={answered}
                aria-pressed={selectedAnswer === choice}
                onClick={() => onSelect(choice)}
              >
                {choice}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          className={`${buttonClass} w-full border-emerald-600 bg-emerald-500 text-white`}
          disabled={answered || !hasAnswer}
          onClick={onCheck}
        >
          检查答案
        </button>
      </section>

      {answered ? (
        <section
          className={`rounded-3xl border-2 p-5 ${
            correct
              ? "border-emerald-300 bg-emerald-50"
              : "border-rose-300 bg-rose-50"
          }`}
          aria-live="polite"
        >
          <h2 className="text-xl font-extrabold text-slate-900">
            {correct ? "回答正确！" : "回答错误，再接再厉！"}
          </h2>
          <p className="mt-2 font-semibold text-slate-800">
            正确答案：{question.correctAnswer}
            {mode === "listening" ? `（${question.targetWord}）` : ""}
          </p>
          {glosses.length > 0 ? (
            <div className="mt-4 border-t border-slate-300 pt-3">
              <h3 className="font-bold text-slate-800">故事词语提示</h3>
              <dl className="mt-2 space-y-1">
                {glosses.map((gloss) => (
                  <div key={`${gloss.term}-${gloss.meaningZh}`}>
                    <dt className="inline font-bold">{gloss.term}</dt>
                    <dd className="inline">：{gloss.meaningZh}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </section>
      ) : null}

      {answered ? (
        <button
          type="button"
          className={`${buttonClass} w-full border-emerald-700 bg-emerald-600 text-white`}
          onClick={onContinue}
        >
          继续
        </button>
      ) : null}
    </div>
  );
}

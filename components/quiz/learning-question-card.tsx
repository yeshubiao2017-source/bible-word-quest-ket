"use client";

import type { CSSProperties, ReactNode } from "react";
import type { StoryGloss, WordEntry } from "../../lib/content/words";
import type { Question } from "../../lib/learning/learning";
import type { PracticeMode } from "../../lib/learning/session";

export type LearningQuestionCardProps = Readonly<{
  question: Question;
  mode: PracticeMode | "diagnostic";
  stageLabel: string;
  currentQuestion: number;
  totalQuestions: number;
  contextSentence: string;
  contextKind: WordEntry["contextKind"];
  glosses: readonly StoryGloss[];
  answered: boolean;
  correct: boolean | null;
  selectedAnswer: string;
  selectedTileIndexes: readonly number[];
  onAnswer(answer: string): void;
  onSelectTile(index: number): void;
  onUndoTile(): void;
  onClearTiles(): void;
  onCheck(): void;
  onContinue(): void;
  onSpeak(text: string): void;
  onBack: () => void;
}>;

type ChoiceState = "idle" | "correct" | "wrong" | "dimmed";

const buttonClass =
  "min-h-12 rounded-2xl border-2 px-4 py-3 text-base font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed";

function questionInstruction(
  question: Question,
  mode: LearningQuestionCardProps["mode"],
  answered: boolean,
): string {
  if (mode === "listening" && !answered) return "听一听，选择正确的中文意思";
  if (question.type === "meaning") return "选择正确的中文意思";
  if (question.type === "phonics-scaffold") return "选择缺少的字母组合";
  return "按顺序拼出完整单词";
}

function choiceState(
  choice: string,
  correctAnswer: string,
  selectedAnswer: string,
  answered: boolean,
): ChoiceState {
  if (!answered) return "idle";
  if (choice === correctAnswer) return "correct";
  if (choice === selectedAnswer) return "wrong";
  return "dimmed";
}

export function LearningQuestionCard({
  question,
  mode,
  stageLabel,
  currentQuestion,
  totalQuestions,
  contextSentence,
  contextKind,
  glosses,
  answered,
  correct,
  selectedAnswer,
  selectedTileIndexes,
  onAnswer,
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
  const showTargetWord =
    question.type === "meaning" && (mode !== "listening" || answered);
  const speakLabel =
    mode === "listening" && !answered ? "播放单词" : "朗读单词";
  const progressPercent = Math.min(
    100,
    Math.max(0, (currentQuestion / totalQuestions) * 100),
  );
  const progressStyle = {
    "--quiz-progress": `${progressPercent}%`,
  } as CSSProperties;

  return (
    <div className={`quiz-page mx-auto min-h-screen w-full max-w-3xl ${answered ? "quiz-page--answered" : ""}`}>
      <header className="quiz-header">
        <div className="mx-auto w-full max-w-2xl px-4 sm:px-6">
          <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3">
            <button
              type="button"
              className="quiz-back-button"
              aria-label="返回关卡地图"
              onClick={onBack}
            >
              <span aria-hidden="true">←</span>
              <span className="sr-only">返回关卡地图</span>
            </button>
            <p className="truncate text-base font-bold text-[var(--ink-900)]">
              {stageLabel}
            </p>
            <p className="whitespace-nowrap text-sm font-bold text-[var(--ink-600)]">
              {currentQuestion} / {totalQuestions}
            </p>
          </div>
          <div
            className="quiz-progress mt-2 ml-14"
            role="progressbar"
            aria-label={`${stageLabel}进度`}
            aria-valuemin={0}
            aria-valuemax={totalQuestions}
            aria-valuenow={currentQuestion}
          >
            <span className="quiz-progress__fill" style={progressStyle} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6">
        <section
          data-section="bible-context"
          className="rounded-3xl border-2 border-amber-200 bg-amber-50 p-5 shadow-sm"
        >
          <p className="mb-2 text-sm font-bold text-amber-800">
            {contextKind === "bible-story"
              ? "圣经情境"
              : contextKind === "christian-life"
                ? "基督徒生活情境"
                : "生活情境"}
          </p>
          <blockquote className="text-lg leading-relaxed font-semibold text-slate-900">
            {contextSentence}
          </blockquote>
          <p className="mt-2 text-sm text-slate-600">{question.reference}</p>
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

        <section className="quiz-prompt" aria-label="题目提示">
          <p className="text-base font-bold text-[var(--ink-600)]">
            {questionInstruction(question, mode, answered)}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            {showTargetWord ? (
              <h1 className="font-[var(--font-en)] text-4xl leading-tight font-black text-[var(--ink-900)] sm:text-5xl">
                {question.targetWord}
              </h1>
            ) : null}
            <button
              type="button"
              className={`${buttonClass} quiz-speak-button`}
              aria-label={speakLabel}
              onClick={() => onSpeak(question.targetWord)}
            >
              <span aria-hidden="true">🔊</span>
              <span>{speakLabel}</span>
            </button>
          </div>
          {question.type === "phonics-scaffold" ? (
            <p className="mt-4 rounded-2xl bg-slate-100 p-4 text-center text-3xl font-black tracking-widest text-slate-900">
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
                    className={`${buttonClass} border-violet-300 bg-white text-xl text-violet-950 disabled:opacity-50`}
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
                  className={`${buttonClass} border-slate-300 bg-white text-slate-800 disabled:opacity-50`}
                  disabled={answered || selectedTileIndexes.length === 0}
                  onClick={onUndoTile}
                >
                  撤销
                </button>
                <button
                  type="button"
                  className={`${buttonClass} border-slate-300 bg-white text-slate-800 disabled:opacity-50`}
                  disabled={answered || selectedTileIndexes.length === 0}
                  onClick={onClearTiles}
                >
                  清空
                </button>
              </div>
            </>
          ) : (
            <fieldset className="grid gap-3 border-0 p-0" aria-label="选择答案">
              {question.choices.map((choice, index) => {
                const state = choiceState(
                  choice,
                  question.correctAnswer,
                  selectedAnswer,
                  answered,
                );
                return (
                  <div
                    key={choice}
                    className={`quiz-option-row ${
                      answered && state === "correct"
                        ? "quiz-option-row--with-next"
                        : ""
                    }`}
                    data-answer-row={choice}
                  >
                    <button
                      type="button"
                      className="quiz-option"
                      data-answer={choice}
                      data-state={state}
                      disabled={answered}
                      aria-pressed={selectedAnswer === choice}
                      onClick={() => onAnswer(choice)}
                    >
                      <span className="quiz-option__number" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span
                        className="text-center"
                        data-answer-label={choice}
                      >
                        {choice}
                      </span>
                      {state === "correct" ? (
                        <span className="quiz-option__status" aria-label="正确答案">✓</span>
                      ) : state === "wrong" ? (
                        <span className="quiz-option__status" aria-label="所选答案错误">✕</span>
                      ) : (
                        <span
                          className="quiz-option__status-spacer"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                    {answered && state === "correct" ? (
                      <button
                        type="button"
                        className="quiz-next-button quiz-next-button--inline"
                        aria-label="下一题"
                        onClick={onContinue}
                      >
                        下一题 <span aria-hidden="true">→</span>
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </fieldset>
          )}

          {isOrdering ? (
            answered ? (
              <button
                type="button"
                className="quiz-next-button quiz-next-button--ordering w-full"
                aria-label="下一题"
                onClick={onContinue}
              >
                下一题 <span aria-hidden="true">→</span>
              </button>
            ) : (
              <button
                type="button"
                className={`${buttonClass} w-full border-emerald-700 bg-emerald-600 text-white disabled:opacity-50`}
                disabled={!hasAnswer}
                onClick={onCheck}
              >
                检查答案
              </button>
            )
          ) : null}
        </section>
      </div>

      {answered ? (
        <section
          className="quiz-feedback-bar"
          data-result={correct ? "correct" : "wrong"}
          role="status"
          aria-live="polite"
        >
          <div className="quiz-feedback-bar__inner">
            <div className="flex min-w-0 items-center gap-3">
              <span className="quiz-feedback-icon" aria-hidden="true">
                {correct ? "✓" : "✕"}
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-black text-[var(--ink-900)]">
                  {correct ? "回答正确！" : "回答错误，再接再厉！"}
                </h2>
                <p className="text-sm font-bold text-[var(--ink-600)]">
                  正确答案：{question.correctAnswer}
                  {mode === "listening" ? `（${question.targetWord}）` : ""}
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}

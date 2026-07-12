"use client";

import type { ReactNode } from "react";
import type { ListeningPassage, WordEntry } from "../../lib/content/words";

export type StoryListeningScreenProps = Readonly<{
  passage: ListeningPassage;
  targetWords: readonly Pick<WordEntry, "id" | "word">[];
  onSpeak(text: string): void;
  onBack(): void;
}>;

const buttonClass =
  "min-h-12 rounded-2xl border-2 px-4 py-3 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600";

export function StoryListeningScreen({
  passage,
  targetWords,
  onSpeak,
  onBack,
}: StoryListeningScreenProps): ReactNode {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-5 p-4 sm:p-6">
      <header className="text-center">
        <p className="text-sm font-bold text-amber-700">Bible listening</p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
          {passage.title}
        </h1>
      </header>

      <article
        data-section="bible-story"
        className="rounded-3xl border-2 border-amber-200 bg-amber-50 p-6 shadow-sm"
      >
        <p className="text-xl font-semibold leading-relaxed text-slate-900">
          {passage.text}
        </p>
        <p className="mt-3 text-sm text-slate-600">{passage.reference}</p>
      </article>

      <section aria-label="本故事的目标单词">
        <h2 className="font-bold text-slate-800">Words to listen for</h2>
        <ul className="mt-2 flex flex-wrap gap-2">
          {targetWords.map((word) => (
            <li
              key={word.id}
              className="rounded-full bg-sky-100 px-4 py-2 font-bold text-sky-950"
            >
              {word.word}
            </li>
          ))}
        </ul>
      </section>

      <button
        type="button"
        className={`${buttonClass} w-full border-amber-600 bg-amber-500 text-amber-950`}
        aria-label="朗读故事"
        onClick={() => onSpeak(passage.text)}
      >
        🔊 朗读故事
      </button>
      <button
        type="button"
        className={`${buttonClass} w-full border-slate-300 bg-white text-slate-800`}
        aria-label="返回学习主页"
        onClick={onBack}
      >
        返回学习主页
      </button>
    </main>
  );
}

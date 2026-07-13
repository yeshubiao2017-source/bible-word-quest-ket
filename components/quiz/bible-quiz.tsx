"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { LISTENING_PASSAGE, WORDS, type WordEntry } from "../../lib/content/words";
import {
  DIAGNOSTIC_IDS,
  isQuestionCorrect,
  selectNextWord,
  type Question,
} from "../../lib/learning/learning";
import {
  addProfile,
  createInitialState,
  recordAnswer,
  selectProfile,
  setDiagnosticResult,
  type ChildProfile,
  type LearningState,
} from "../../lib/learning/progress";
import {
  advanceDiagnostic,
  makeDiagnosticQuestion,
  makePracticeQuestion,
  maskTargetWord,
  startDiagnostic,
  trackForPractice,
  type DiagnosticSession,
  type PracticeMode,
} from "../../lib/learning/session";
import { speakText } from "../../lib/speech";
import { createStore, type StorageLike } from "../../lib/storage";
import { LearningHome } from "./learning-home";
import { LearningQuestionCard } from "./learning-question-card";
import { ProfileScreen } from "./profile-screen";
import { StoryListeningScreen } from "./story-listening-screen";

export const RECOVERY_NOTICE = "存档格式异常，已安全恢复。";
export const SAVE_ERROR_NOTICE = "暂时无法保存到本机。请检查浏览器存储。";
export const AUDIO_NOTICE = "当前浏览器暂时无法朗读，请继续完成题目。";

type DiagnosticScreen = Readonly<{
  kind: "diagnostic";
  session: DiagnosticSession;
  question: Question;
}>;

type PracticeScreen = Readonly<{
  kind: "practice";
  mode: PracticeMode;
  word: WordEntry;
  question: Question;
}>;

type Screen =
  | Readonly<{ kind: "profiles" }>
  | DiagnosticScreen
  | Readonly<{ kind: "home" }>
  | PracticeScreen
  | Readonly<{ kind: "story" }>;

type Store = ReturnType<typeof createStore>;

const loadingShell = (
  <div className="flex min-h-screen items-center justify-center bg-amber-50 p-6">
    <p
      role="status"
      className="rounded-3xl border-2 border-emerald-200 bg-white px-6 py-5 text-center text-lg font-extrabold text-emerald-800 shadow-[0_6px_0_#a7f3d0]"
    >
      正在读取本机学习进度…
    </p>
  </div>
);

function activeProfile(state: LearningState): ChildProfile | null {
  const profileId = state.activeProfileId;
  if (!profileId || !Object.hasOwn(state.profiles, profileId)) return null;
  return state.profiles[profileId] ?? null;
}

function diagnosticScreen(session: DiagnosticSession): DiagnosticScreen {
  return {
    kind: "diagnostic",
    session,
    question: makeDiagnosticQuestion(session, WORDS),
  };
}

function routeForState(state: LearningState): Screen {
  const profile = activeProfile(state);
  if (!profile) return { kind: "profiles" };
  const session = startDiagnostic(profile);
  return session ? diagnosticScreen(session) : { kind: "home" };
}

function wordForQuestion(question: Question): WordEntry {
  const word = WORDS.find((candidate) => candidate.id === question.wordId);
  if (!word) throw new Error(`WORD_NOT_FOUND:${question.wordId}`);
  return word;
}

function utcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function newProfileId(): string {
  try {
    const candidate = window.crypto?.randomUUID?.();
    if (
      typeof candidate === "string" &&
      candidate.length > 0 &&
      candidate === candidate.trim()
    ) {
      return candidate;
    }
  } catch {
    // The timestamp/random suffix below remains local and canonical.
  }
  return `child-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function friendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message === "MAX_PROFILES") return "最多只能创建 3 个儿童档案。";
  if (message === "INVALID_PROFILE") return "请输入孩子的名字并选择头像。";
  if (message.startsWith("PROFILE_NOT_FOUND")) return "这个档案已不存在，请重新选择。";
  return "刚才的操作没有完成，请再试一次。";
}

export function BibleQuiz() {
  const [learningState, setLearningState] = useState<LearningState | null>(null);
  const [screen, setScreen] = useState<Screen>({ kind: "profiles" });
  const [profileName, setProfileName] = useState("");
  const [profileAvatar, setProfileAvatar] = useState("🌟");
  const [profileError, setProfileError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notices, setNotices] = useState<readonly string[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [selectedTileIndexes, setSelectedTileIndexes] = useState<readonly number[]>([]);
  const [answered, setAnswered] = useState(false);
  const [correct, setCorrect] = useState<boolean | null>(null);
  const hydratedRef = useRef(false);
  const answeredRef = useRef(false);
  const stateRef = useRef<LearningState | null>(null);
  const storeRef = useRef<Store | null>(null);

  function addNotice(message: string) {
    setNotices((current) =>
      current.includes(message) ? current : [...current, message],
    );
  }

  function resetAnswer() {
    answeredRef.current = false;
    setSelectedAnswer("");
    setSelectedTileIndexes([]);
    setAnswered(false);
    setCorrect(null);
    setActionError("");
  }

  function commit(next: LearningState) {
    stateRef.current = next;
    setLearningState(next);
    try {
      storeRef.current?.save(next);
    } catch {
      addNotice(SAVE_ERROR_NOTICE);
    }
  }

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || hydratedRef.current) return;
      hydratedRef.current = true;

      let next = createInitialState();
      try {
        const browserStorage = window.localStorage;
        let readFailed = false;
        const storage: StorageLike = {
          getItem(key) {
            try {
              return browserStorage.getItem(key);
            } catch (error) {
              readFailed = true;
              throw error;
            }
          },
          setItem(key, value) {
            browserStorage.setItem(key, value);
          },
          removeItem(key) {
            browserStorage.removeItem(key);
          },
        };
        const store = createStore(storage);
        storeRef.current = store;
        const loaded = store.load();
        next = loaded.state;
        if (loaded.recovered) {
          addNotice(readFailed ? SAVE_ERROR_NOTICE : RECOVERY_NOTICE);
        }
      } catch {
        addNotice(SAVE_ERROR_NOTICE);
      }

      stateRef.current = next;
      setLearningState(next);
      try {
        setScreen(routeForState(next));
      } catch (error) {
        setActionError(friendlyError(error));
        setScreen({ kind: "profiles" });
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (learningState === null) return loadingShell;

  const profile = activeProfile(learningState);

  function handleCreateProfile() {
    const current = stateRef.current;
    if (!current) return;
    setProfileError("");
    try {
      const next = addProfile(
        current,
        { id: newProfileId(), name: profileName, avatar: profileAvatar },
        new Date().toISOString(),
      );
      commit(next);
      setProfileName("");
      resetAnswer();
      setScreen(routeForState(next));
    } catch (error) {
      setProfileError(friendlyError(error));
    }
  }

  function handleSelectProfile(profileId: string) {
    const current = stateRef.current;
    if (!current) return;
    setProfileError("");
    try {
      const next = selectProfile(current, profileId);
      commit(next);
      resetAnswer();
      setScreen(routeForState(next));
    } catch (error) {
      setProfileError(friendlyError(error));
    }
  }

  function handleStartPractice(mode: PracticeMode) {
    const current = stateRef.current;
    const currentProfile = current ? activeProfile(current) : null;
    if (!currentProfile) {
      setScreen({ kind: "profiles" });
      return;
    }
    try {
      const track = trackForPractice(mode);
      const word = selectNextWord(WORDS, currentProfile, track, utcDate());
      resetAnswer();
      setScreen({
        kind: "practice",
        mode,
        word,
        question: makePracticeQuestion(mode, word),
      });
    } catch (error) {
      setActionError(friendlyError(error));
    }
  }

  function handleSelect(answer: string) {
    if (answered) return;
    setSelectedAnswer(answer);
  }

  function handleSelectTile(index: number) {
    if (answered || screen.kind !== "practice") return;
    const question = screen.question;
    if (
      question.type !== "phonics-ordering" ||
      !Number.isSafeInteger(index) ||
      index < 0 ||
      index >= question.tiles.length ||
      selectedTileIndexes.includes(index)
    ) {
      return;
    }
    const indexes = [...selectedTileIndexes, index];
    setSelectedTileIndexes(indexes);
    setSelectedAnswer(indexes.map((tileIndex) => question.tiles[tileIndex]).join(""));
  }

  function handleUndoTile() {
    if (answered || screen.kind !== "practice") return;
    const question = screen.question;
    if (question.type !== "phonics-ordering") return;
    const indexes = selectedTileIndexes.slice(0, -1);
    setSelectedTileIndexes(indexes);
    setSelectedAnswer(indexes.map((index) => question.tiles[index]).join(""));
  }

  function handleClearTiles() {
    if (answered) return;
    setSelectedTileIndexes([]);
    setSelectedAnswer("");
  }

  function handleCheck() {
    if (answeredRef.current || answered || !selectedAnswer) return;
    if (screen.kind !== "diagnostic" && screen.kind !== "practice") return;

    const isCorrect = isQuestionCorrect(screen.question, selectedAnswer);
    answeredRef.current = true;
    if (screen.kind === "practice") {
      const current = stateRef.current;
      const currentProfile = current ? activeProfile(current) : null;
      if (!current || !currentProfile) {
        answeredRef.current = false;
        setScreen({ kind: "profiles" });
        return;
      }
      try {
        const next = recordAnswer(current, {
          profileId: currentProfile.id,
          wordId: screen.word.id,
          track: trackForPractice(screen.mode),
          correct: isCorrect,
          answeredAt: new Date().toISOString(),
        });
        commit(next);
      } catch (error) {
        answeredRef.current = false;
        setActionError(friendlyError(error));
        return;
      }
    }

    setCorrect(isCorrect);
    setAnswered(true);
  }

  function handleContinue() {
    if (!answered || correct === null) return;
    if (screen.kind === "diagnostic") {
      const current = stateRef.current;
      const currentProfile = current ? activeProfile(current) : null;
      if (!current || !currentProfile) {
        setScreen({ kind: "profiles" });
        return;
      }
      try {
        const advanced = advanceDiagnostic(screen.session, correct);
        resetAnswer();
        if (!advanced.done) {
          setScreen(diagnosticScreen(advanced.session));
          return;
        }

        const next = setDiagnosticResult(
          current,
          currentProfile.id,
          advanced.track,
          advanced.result,
        );
        commit(next);
        setScreen(routeForState(next));
      } catch (error) {
        setActionError(friendlyError(error));
      }
      return;
    }

    if (screen.kind === "practice") {
      const current = stateRef.current;
      const currentProfile = current ? activeProfile(current) : null;
      if (!currentProfile) {
        setScreen({ kind: "profiles" });
        return;
      }
      try {
        const track = trackForPractice(screen.mode);
        const word = selectNextWord(WORDS, currentProfile, track, utcDate());
        const question = makePracticeQuestion(screen.mode, word);
        resetAnswer();
        setScreen({ kind: "practice", mode: screen.mode, word, question });
      } catch (error) {
        setActionError(friendlyError(error));
      }
    }
  }

  function handleSpeak(text: string) {
    try {
      if (
        typeof window.speechSynthesis === "undefined" ||
        typeof window.SpeechSynthesisUtterance === "undefined"
      ) {
        addNotice(AUDIO_NOTICE);
        return;
      }
      const result = speakText(text, {
        synth: window.speechSynthesis,
        Utterance: window.SpeechSynthesisUtterance,
      });
      if (!result.ok) addNotice(AUDIO_NOTICE);
    } catch {
      addNotice(AUDIO_NOTICE);
    }
  }

  let content;
  if (screen.kind === "profiles") {
    content = (
      <ProfileScreen
        profiles={Object.values(learningState.profiles)}
        activeProfileId={learningState.activeProfileId}
        name={profileName}
        avatar={profileAvatar}
        error={profileError}
        onSelectProfile={handleSelectProfile}
        onNameChange={(name) => {
          setProfileName(name);
          setProfileError("");
        }}
        onAvatarChange={(avatar) => {
          setProfileAvatar(avatar);
          setProfileError("");
        }}
        onCreate={handleCreateProfile}
      />
    );
  } else if (screen.kind === "diagnostic") {
    const word = wordForQuestion(screen.question);
    const count = DIAGNOSTIC_IDS[screen.session.track].length;
    content = (
      <LearningQuestionCard
        question={screen.question}
        mode="diagnostic"
        progressLabel={`${screen.session.track === "meaning" ? "词义测评" : "拼读测评"} · 第 ${screen.session.index + 1} / ${count} 题`}
        contextSentence={screen.question.sentence}
        glosses={word.storyGlosses}
        answered={answered}
        correct={correct}
        selectedAnswer={selectedAnswer}
        selectedTileIndexes={selectedTileIndexes}
        onSelect={handleSelect}
        onSelectTile={handleSelectTile}
        onUndoTile={handleUndoTile}
        onClearTiles={handleClearTiles}
        onCheck={handleCheck}
        onContinue={handleContinue}
        onSpeak={handleSpeak}
      />
    );
  } else if (screen.kind === "practice") {
    const contextSentence =
      screen.mode === "listening" && !answered
        ? maskTargetWord(screen.question.sentence, screen.question.targetWord)
        : screen.question.sentence;
    content = (
      <>
        <div className="mx-auto w-full max-w-2xl px-4 pt-4 sm:px-6">
          <button
            type="button"
            className="min-h-12 rounded-2xl border-2 border-slate-300 bg-white px-4 py-3 font-bold text-slate-800 shadow-[0_4px_0_#cbd5e1] active:translate-y-1 active:shadow-none"
            onClick={() => {
              resetAnswer();
              setScreen({ kind: "home" });
            }}
          >
            ← 返回学习主页
          </button>
        </div>
        <LearningQuestionCard
          question={screen.question}
          mode={screen.mode}
          progressLabel="单词闯关"
          contextSentence={contextSentence}
          glosses={screen.word.storyGlosses}
          answered={answered}
          correct={correct}
          selectedAnswer={selectedAnswer}
          selectedTileIndexes={selectedTileIndexes}
          onSelect={handleSelect}
          onSelectTile={handleSelectTile}
          onUndoTile={handleUndoTile}
          onClearTiles={handleClearTiles}
          onCheck={handleCheck}
          onContinue={handleContinue}
          onSpeak={handleSpeak}
        />
      </>
    );
  } else if (screen.kind === "story") {
    const targetWords = LISTENING_PASSAGE.targetWordIds.map((wordId) => {
      const word = WORDS.find((candidate) => candidate.id === wordId);
      if (!word) throw new Error(`STORY_WORD_NOT_FOUND:${wordId}`);
      return word;
    });
    content = (
      <StoryListeningScreen
        passage={LISTENING_PASSAGE}
        targetWords={targetWords}
        onSpeak={handleSpeak}
        onBack={() => setScreen(profile ? { kind: "home" } : { kind: "profiles" })}
      />
    );
  } else if (profile) {
    content = (
      <LearningHome
        profile={profile}
        onOpenLevel={() => handleStartPractice("meaning")}
        onStartChallenge={() => handleStartPractice("meaning")}
        onRetakePlacement={() => setScreen({ kind: "home" })}
        onSwitchProfile={() => {
          resetAnswer();
          setScreen({ kind: "profiles" });
        }}
      />
    );
  } else {
    content = (
      <ProfileScreen
        profiles={Object.values(learningState.profiles)}
        activeProfileId={learningState.activeProfileId}
        name={profileName}
        avatar={profileAvatar}
        error="请选择或创建学习档案。"
        onSelectProfile={handleSelectProfile}
        onNameChange={setProfileName}
        onAvatarChange={setProfileAvatar}
        onCreate={handleCreateProfile}
      />
    );
  }

  return (
    <div className="flex min-h-screen min-w-0 flex-col overflow-x-hidden bg-amber-50">
      <div className="mx-auto w-full max-w-3xl px-4 pt-4" aria-live="polite">
        {notices.map((notice) => (
          <p
            key={notice}
            role="status"
            className="mb-3 rounded-2xl border-2 border-amber-300 bg-white p-3 font-bold text-amber-900"
          >
            {notice}
          </p>
        ))}
        {actionError ? (
          <p role="alert" className="mb-3 rounded-2xl border-2 border-rose-300 bg-rose-50 p-3 font-bold text-rose-800">
            {actionError}
          </p>
        ) : null}
      </div>

      <motion.div
        key={screen.kind}
        className="min-w-0 flex-1"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
      >
        {content}
      </motion.div>

      <footer className="px-4 py-5 text-center text-xs font-semibold text-slate-500">
        界面底座来源：{" "}
        <a
          href="https://github.com/kiku-jw/bible-quiz-kids"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-2 underline-offset-2"
        >
          kiku-jw/bible-quiz-kids
        </a>
      </footer>
    </div>
  );
}

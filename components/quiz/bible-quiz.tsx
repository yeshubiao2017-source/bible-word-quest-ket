"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { LEVELS } from "../../lib/content/levels";
import { WORDS, type WordEntry } from "../../lib/content/words";
import {
  isQuestionCorrect,
  makeMeaningQuestion,
  type MeaningQuestion,
} from "../../lib/learning/learning";
import {
  buildChallengeWordIds,
  buildPracticeWordIds,
  passedChallenge,
} from "../../lib/learning/levels";
import {
  advancePlacement,
  buildPlacementWordIds,
  currentPlacementWordId,
  isPlacementSessionCompatible,
  startPlacement,
  type PlacementSession,
  type PlacementSummary,
} from "../../lib/learning/placement";
import {
  addProfile,
  awardCrown,
  createInitialState,
  recordAnswer,
  selectProfile,
  setPlacementSession,
  setPlacementSummary,
  type ChildProfile,
  type LearningState,
} from "../../lib/learning/progress";
import {
  advanceWordRound,
  currentRoundWordId,
  startWordRound,
  type WordRound,
} from "../../lib/learning/session";
import { speakText } from "../../lib/speech";
import { createStore, type StorageLike } from "../../lib/storage";
import { LearningHome } from "./learning-home";
import { LearningQuestionCard } from "./learning-question-card";
import { PlacementResult } from "./placement-result";
import { ProfileScreen } from "./profile-screen";

export const RECOVERY_NOTICE = "存档格式异常，已安全恢复。";
export const SAVE_ERROR_NOTICE = "暂时无法保存到本机。请检查浏览器存储。";
export const AUDIO_NOTICE = "当前浏览器暂时无法朗读，请继续完成题目。";

type PlacementScreen = Readonly<{
  kind: "placement";
  session: PlacementSession;
  word: WordEntry;
  question: MeaningQuestion;
}>;

type RoundScreen = Readonly<{
  kind: "round";
  round: WordRound;
  word: WordEntry;
  question: MeaningQuestion;
}>;

type RoundResult = Readonly<{
  kind: "round-result";
  levelId: number;
  score: number;
  total: number;
  challenge: boolean;
  passed: boolean;
}>;

type Screen =
  | Readonly<{ kind: "profiles" }>
  | PlacementScreen
  | Readonly<{ kind: "placement-result"; summary: PlacementSummary }>
  | Readonly<{ kind: "home" }>
  | RoundScreen
  | RoundResult;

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

const placementWordIds = buildPlacementWordIds(LEVELS);

function activeProfile(state: LearningState): ChildProfile | null {
  const profileId = state.activeProfileId;
  if (!profileId || !Object.hasOwn(state.profiles, profileId)) return null;
  return state.profiles[profileId] ?? null;
}

function wordById(wordId: string): WordEntry {
  const word = WORDS.find((candidate) => candidate.id === wordId);
  if (!word) throw new Error(`WORD_NOT_FOUND:${wordId}`);
  return word;
}

function placementScreen(session: PlacementSession): PlacementScreen {
  const word = wordById(currentPlacementWordId(session));
  return {
    kind: "placement",
    session,
    word,
    question: makeMeaningQuestion(word),
  };
}

function roundScreen(round: WordRound): RoundScreen {
  const word = wordById(currentRoundWordId(round));
  return {
    kind: "round",
    round,
    word,
    question: makeMeaningQuestion(word),
  };
}

function routeForState(state: LearningState): Screen {
  const profile = activeProfile(state);
  if (!profile) return { kind: "profiles" };
  return { kind: "home" };
}

function clearIncompatiblePlacementSessions(
  state: LearningState,
): LearningState {
  let next = state;
  for (const profile of Object.values(state.profiles)) {
    if (
      profile.placementSession &&
      !isPlacementSessionCompatible(profile.placementSession, placementWordIds)
    ) {
      next = setPlacementSession(next, profile.id, null);
    }
  }
  return next;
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
    // The timestamp/random suffix remains local and canonical.
  }
  return `child-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function friendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message === "MAX_PROFILES") return "最多只能创建 3 个儿童档案。";
  if (message === "INVALID_PROFILE") return "请输入孩子的名字并选择头像。";
  if (message.startsWith("PROFILE_NOT_FOUND")) return "这个档案已不存在，请重新选择。";
  if (message === "LEVEL_LOCKED") return "请先完成前面的关卡。";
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
        next = clearIncompatiblePlacementSessions(loaded.state);
        if (loaded.recovered) {
          addNotice(readFailed ? SAVE_ERROR_NOTICE : RECOVERY_NOTICE);
        }
        if (next !== loaded.state) {
          try {
            store.save(next);
          } catch {
            addNotice(SAVE_ERROR_NOTICE);
          }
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

  function beginPlacement(restart = false) {
    const current = stateRef.current;
    const currentProfile = current ? activeProfile(current) : null;
    if (!current || !currentProfile) {
      setScreen({ kind: "profiles" });
      return;
    }

    let session = currentProfile.placementSession;
    if (
      restart ||
      !session ||
      !isPlacementSessionCompatible(session, placementWordIds)
    ) {
      session = startPlacement(LEVELS);
      try {
        commit(setPlacementSession(current, currentProfile.id, session));
      } catch (error) {
        setActionError(friendlyError(error));
        return;
      }
    }

    resetAnswer();
    setScreen(placementScreen(session));
  }

  function handlePlacementBack() {
    resetAnswer();
    setScreen({ kind: "home" });
  }

  function beginRound(levelId: number, challenge: boolean) {
    const current = stateRef.current;
    const currentProfile = current ? activeProfile(current) : null;
    if (!currentProfile) {
      setScreen({ kind: "profiles" });
      return;
    }
    const level = LEVELS.find((candidate) => candidate.id === levelId);
    if (!level) {
      setActionError(friendlyError(new Error(`INVALID_LEVEL_ID:${levelId}`)));
      return;
    }
    if (levelId > currentProfile.unlockedThrough) {
      setActionError(friendlyError(new Error("LEVEL_LOCKED")));
      return;
    }
    const wordIds = challenge
      ? buildChallengeWordIds(level.wordIds, currentProfile)
      : buildPracticeWordIds(level.wordIds, currentProfile);
    resetAnswer();
    setScreen(roundScreen(startWordRound(levelId, wordIds, challenge)));
  }

  function handleSelect(answer: string) {
    if (!answered) setSelectedAnswer(answer);
  }

  function handleCheck() {
    if (
      answeredRef.current ||
      answered ||
      !selectedAnswer ||
      (screen.kind !== "placement" && screen.kind !== "round")
    ) {
      return;
    }
    const isCorrect = isQuestionCorrect(screen.question, selectedAnswer);
    answeredRef.current = true;

    if (screen.kind === "round") {
      const current = stateRef.current;
      const currentProfile = current ? activeProfile(current) : null;
      if (!current || !currentProfile) {
        answeredRef.current = false;
        setScreen({ kind: "profiles" });
        return;
      }
      try {
        commit(
          recordAnswer(current, {
            profileId: currentProfile.id,
            wordId: screen.word.id,
            track: "meaning",
            correct: isCorrect,
            answeredAt: new Date().toISOString(),
          }),
        );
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

    if (screen.kind === "placement") {
      const advanced = advancePlacement(screen.session, correct);
      if (!advanced.done) {
        const current = stateRef.current;
        const currentProfile = current ? activeProfile(current) : null;
        if (!current || !currentProfile) {
          setScreen({ kind: "profiles" });
          return;
        }
        try {
          commit(
            setPlacementSession(
              current,
              currentProfile.id,
              advanced.session,
            ),
          );
        } catch (error) {
          setActionError(friendlyError(error));
          return;
        }
        resetAnswer();
        setScreen(placementScreen(advanced.session));
        return;
      }
      resetAnswer();
      const current = stateRef.current;
      const currentProfile = current ? activeProfile(current) : null;
      if (!current || !currentProfile) {
        setScreen({ kind: "profiles" });
        return;
      }
      const summary: PlacementSummary = {
        totalScore: advanced.levelScores.reduce((sum, score) => sum + score, 0),
        levelScores: advanced.levelScores,
        recommendedLevelId: advanced.recommendedLevelId,
        completedAt: new Date().toISOString(),
      };
      try {
        commit(setPlacementSummary(current, currentProfile.id, summary));
        setScreen({ kind: "placement-result", summary });
      } catch (error) {
        setActionError(friendlyError(error));
      }
      return;
    }

    if (screen.kind === "round") {
      const advanced = advanceWordRound(screen.round, correct);
      resetAnswer();
      if (!advanced.done) {
        setScreen(roundScreen(advanced.round));
        return;
      }
      const passed = advanced.challenge
        ? passedChallenge(advanced.score, advanced.total)
        : false;
      if (advanced.challenge && passed) {
        const current = stateRef.current;
        const currentProfile = current ? activeProfile(current) : null;
        if (current && currentProfile) {
          commit(awardCrown(current, currentProfile.id, advanced.levelId));
        }
      }
      setScreen({ kind: "round-result", ...advanced, passed });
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
  } else if (screen.kind === "placement" || screen.kind === "round") {
    const progressLabel =
      screen.kind === "placement"
        ? `入门测评 · 第 ${screen.session.index + 1} / 50 题`
        : `${screen.round.challenge ? "最终挑战" : `第 ${screen.round.levelId} 关`} · 第 ${screen.round.index + 1} / ${screen.round.wordIds.length} 题`;
    content = (
      <LearningQuestionCard
        question={screen.question}
        mode={screen.kind === "placement" ? "diagnostic" : "meaning"}
        progressLabel={progressLabel}
        contextSentence={screen.question.sentence}
        glosses={screen.word.storyGlosses}
        answered={answered}
        correct={correct}
        selectedAnswer={selectedAnswer}
        selectedTileIndexes={[]}
        onSelect={handleSelect}
        onSelectTile={() => {}}
        onUndoTile={() => {}}
        onClearTiles={() => {}}
        onCheck={handleCheck}
        onContinue={handleContinue}
        onSpeak={handleSpeak}
        {...(screen.kind === "placement"
          ? { onBack: handlePlacementBack }
          : {})}
      />
    );
  } else if (screen.kind === "placement-result") {
    content = (
      <PlacementResult
        summary={screen.summary}
        onEnterRecommended={() =>
          beginRound(screen.summary.recommendedLevelId, false)
        }
        onRetake={() => beginPlacement(true)}
      />
    );
  } else if (screen.kind === "round-result") {
    const challengeMessage = screen.passed
      ? "挑战成功，获得皇冠！"
      : "挑战还差一点，错词已加入复习。";
    content = (
      <div className="mx-auto w-full max-w-xl space-y-5 p-6 text-center">
        <div className="rounded-3xl border-2 border-emerald-200 bg-white p-7 shadow-[0_6px_0_#a7f3d0]">
          <p className="text-5xl" aria-hidden="true">
            {screen.challenge ? (screen.passed ? "👑" : "💪") : "⭐"}
          </p>
          <h1 className="mt-3 text-2xl font-black text-slate-900">
            {screen.challenge ? challengeMessage : "本轮练习完成！"}
          </h1>
          <p className="mt-2 text-lg font-bold text-emerald-800">
            {screen.score} / {screen.total} 题正确
          </p>
        </div>
        <button
          type="button"
          className="min-h-12 w-full rounded-2xl border-2 border-emerald-700 bg-emerald-600 px-5 py-3 font-extrabold text-white"
          onClick={() => setScreen({ kind: "home" })}
        >
          返回关卡地图
        </button>
      </div>
    );
  } else if (profile) {
    content = (
      <LearningHome
        profile={profile}
        onOpenLevel={(levelId) => beginRound(levelId, false)}
        onStartChallenge={(levelId) => beginRound(levelId, true)}
        onStartPlacement={() => beginPlacement(false)}
        onRetakePlacement={() => beginPlacement(true)}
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

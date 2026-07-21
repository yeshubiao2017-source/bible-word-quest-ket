"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { progressIdForQuestion } from "../../lib/content/card-index";
import { LEVELS } from "../../lib/content/levels";
import { WORDS, WORD_CARD_INDEX, type WordEntry } from "../../lib/content/words";
import {
  createQuestionAutoReader,
  questionPresentationKey,
  type QuestionAutoReader,
} from "../../lib/question-autoread";
import {
  isQuestionCorrect,
  makeMeaningQuestion,
  type MeaningQuestion,
} from "../../lib/learning/learning";
import {
  buildChallengeWordIds,
  buildPracticeWordIds,
  passedChallenge,
  resolveQuestionIds,
} from "../../lib/learning/levels";
import {
  currentPlacementWordId,
  type PlacementSession,
  type PlacementSummary,
} from "../../lib/learning/placement";
import {
  continuePlacement,
  landingDestination,
  preparePlacement,
  reconcilePlacementSessions,
} from "../../lib/learning/placement-flow";
import {
  addProfile,
  awardCrown,
  createInitialState,
  recordAnswer,
  selectProfile,
  type ChildProfile,
  type LearningState,
} from "../../lib/learning/progress";
import { ADMIN_REVIEW_PROFILE } from "../../lib/learning/admin-review";
import {
  advanceWordRound,
  currentRoundWordId,
  startWordRound,
  type WordRound,
} from "../../lib/learning/session";
import { speakInOrder, speakText } from "../../lib/speech";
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
  autoReadScope: string;
  allowVolatile: boolean;
}>;

type RoundScreen = Readonly<{
  kind: "round";
  round: WordRound;
  word: WordEntry;
  question: MeaningQuestion;
  autoReadScope: string;
  review: boolean;
}>;

type RoundResult = Readonly<{
  kind: "round-result";
  levelId: number;
  score: number;
  total: number;
  challenge: boolean;
  passed: boolean;
  review: boolean;
}>;

type Screen =
  | Readonly<{ kind: "profiles" }>
  | PlacementScreen
  | Readonly<{ kind: "placement-result"; summary: PlacementSummary }>
  | Readonly<{ kind: "home" }>
  | Readonly<{ kind: "admin-review" }>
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

function placementScreen(
  session: PlacementSession,
  autoReadScope: string,
  allowVolatile: boolean,
): PlacementScreen {
  const word = wordById(currentPlacementWordId(session));
  return {
    kind: "placement",
    session,
    word,
    question: makeMeaningQuestion(word),
    autoReadScope,
    allowVolatile,
  };
}

function roundScreen(
  round: WordRound,
  autoReadScope: string,
  review = false,
): RoundScreen {
  const word = wordById(currentRoundWordId(round));
  return {
    kind: "round",
    round,
    word,
    question: makeMeaningQuestion(word),
    autoReadScope,
    review,
  };
}

function routeForState(state: LearningState): Screen {
  return { kind: landingDestination(state) };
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
  const autoReaderRef = useRef<QuestionAutoReader | null>(null);

  const addNotice = useCallback((message: string) => {
    setNotices((current) =>
      current.includes(message) ? current : [...current, message],
    );
  }, []);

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
    let sessionStorage: Storage | null = null;
    try {
      sessionStorage = window.sessionStorage;
    } catch {
      sessionStorage = null;
    }
    autoReaderRef.current = createQuestionAutoReader({
      storage: sessionStorage,
      createScope: newProfileId,
      startSequence({ sentence, targetWord, onError }) {
        try {
          if (
            typeof window.speechSynthesis === "undefined" ||
            typeof window.SpeechSynthesisUtterance === "undefined"
          ) {
            return { ok: false, reason: "AUDIO_UNAVAILABLE" };
          }
          return speakInOrder(
            sentence,
            targetWord,
            {
              synth: window.speechSynthesis,
              Utterance: window.SpeechSynthesisUtterance,
            },
            onError,
          );
        } catch {
          return { ok: false, reason: "AUDIO_UNAVAILABLE" };
        }
      },
    });

    return () => {
      autoReaderRef.current?.cancel();
      autoReaderRef.current = null;
    };
  }, []);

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
        next = reconcilePlacementSessions(loaded.state, LEVELS);
        if (loaded.recovered) {
          addNotice(readFailed ? SAVE_ERROR_NOTICE : RECOVERY_NOTICE);
        }
        if (next !== loaded.state || loaded.shouldPersist) {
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
  }, [addNotice]);

  let autoReadPresentationKey: string | null = null;
  let autoReadSentence = "";
  let autoReadTargetWord = "";
  let autoReadAllowVolatile = false;
  if (screen.kind === "placement") {
    autoReadPresentationKey = questionPresentationKey(
      screen.autoReadScope,
      "placement",
      screen.session.index,
      screen.word.id,
    );
    autoReadSentence = screen.question.sentence;
    autoReadTargetWord = screen.question.targetWord;
    autoReadAllowVolatile = screen.allowVolatile;
  } else if (screen.kind === "round") {
    autoReadPresentationKey = questionPresentationKey(
      screen.autoReadScope,
      "round",
      screen.round.index,
      screen.word.id,
    );
    autoReadSentence = screen.question.sentence;
    autoReadTargetWord = screen.question.targetWord;
    autoReadAllowVolatile = true;
  }

  useEffect(() => {
    if (autoReadPresentationKey === null) return;
    const reader = autoReaderRef.current;
    if (reader === null) return;
    reader.start({
      presentationKey: autoReadPresentationKey,
      sentence: autoReadSentence,
      targetWord: autoReadTargetWord,
      allowVolatile: autoReadAllowVolatile,
      onUnavailable: () => addNotice(AUDIO_NOTICE),
    });
    return () => reader.cancel();
  }, [
    addNotice,
    autoReadAllowVolatile,
    autoReadPresentationKey,
    autoReadSentence,
    autoReadTargetWord,
  ]);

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

    try {
      const resuming = !restart && currentProfile.placementSession !== null;
      const prepared = preparePlacement(
        current,
        currentProfile.id,
        LEVELS,
        restart,
      );
      const scope = autoReaderRef.current?.placementScope(
        currentProfile.id,
        restart,
      ) ?? { value: newProfileId(), persistent: false };
      if (prepared.state !== current) commit(prepared.state);
      resetAnswer();
      setScreen(
        placementScreen(
          prepared.session,
          scope.value,
          !resuming || scope.persistent,
        ),
      );
    } catch (error) {
      setActionError(friendlyError(error));
    }
  }

  function handleQuestionBack() {
    resetAnswer();
    setScreen(
      screen.kind === "round" && screen.review
        ? { kind: "admin-review" }
        : { kind: "home" },
    );
  }

  function beginRound(levelId: number, challenge: boolean, review = false) {
    const current = stateRef.current;
    const currentProfile = review
      ? ADMIN_REVIEW_PROFILE
      : current
        ? activeProfile(current)
        : null;
    if (!currentProfile) {
      setScreen({ kind: "profiles" });
      return;
    }
    const level = LEVELS.find((candidate) => candidate.id === levelId);
    if (!level) {
      setActionError(friendlyError(new Error(`INVALID_LEVEL_ID:${levelId}`)));
      return;
    }
    if (!review && levelId > currentProfile.unlockedThrough) {
      setActionError(friendlyError(new Error("LEVEL_LOCKED")));
      return;
    }
    const cardIds = challenge
      ? buildChallengeWordIds(level.wordIds, currentProfile)
      : buildPracticeWordIds(level.wordIds, currentProfile);
    const questionIds = resolveQuestionIds(
      cardIds,
      currentProfile,
      WORD_CARD_INDEX,
    );
    resetAnswer();
    setScreen(
      roundScreen(
        startWordRound(levelId, questionIds, challenge),
        newProfileId(),
        review,
      ),
    );
  }

  function handleAnswer(answer: string) {
    if (answeredRef.current || answered) return;
    setSelectedAnswer(answer);
    submitAnswer(answer);
  }

  function submitAnswer(answer: string) {
    if (
      answeredRef.current ||
      answered ||
      !answer ||
      (screen.kind !== "placement" && screen.kind !== "round")
    ) {
      return;
    }
    const isCorrect = isQuestionCorrect(screen.question, answer);
    answeredRef.current = true;

    if (screen.kind === "round" && !screen.review) {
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
            wordId: progressIdForQuestion(WORD_CARD_INDEX, screen.word.id),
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

  function handleCheck() {
    submitAnswer(selectedAnswer);
  }

  function handleContinue() {
    if (!answered || correct === null) return;

    if (screen.kind === "placement") {
      const current = stateRef.current;
      const currentProfile = current ? activeProfile(current) : null;
      if (!current || !currentProfile) {
        setScreen({ kind: "profiles" });
        return;
      }
      try {
        const advanced = continuePlacement(
          current,
          currentProfile.id,
          screen.session,
          correct,
          new Date().toISOString(),
        );
        commit(advanced.state);
        resetAnswer();
        setScreen(
          advanced.done
            ? { kind: "placement-result", summary: advanced.summary }
            : placementScreen(
                advanced.session,
                screen.autoReadScope,
                screen.allowVolatile,
              ),
        );
      } catch (error) {
        setActionError(friendlyError(error));
      }
      return;
    }

    if (screen.kind === "round") {
      const advanced = advanceWordRound(screen.round, correct);
      resetAnswer();
      if (!advanced.done) {
        setScreen(roundScreen(advanced.round, screen.autoReadScope, screen.review));
        return;
      }
      const passed = advanced.challenge
        ? passedChallenge(advanced.score, advanced.total)
        : false;
      if (advanced.challenge && passed && !screen.review) {
        const current = stateRef.current;
        const currentProfile = current ? activeProfile(current) : null;
        if (current && currentProfile) {
          commit(awardCrown(current, currentProfile.id, advanced.levelId));
        }
      }
      setScreen({ kind: "round-result", ...advanced, passed, review: screen.review });
    }
  }

  function handleSpeak(text: string) {
    autoReaderRef.current?.cancel();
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
        onOpenAdminReview={() => {
          resetAnswer();
          setScreen({ kind: "admin-review" });
        }}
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
        contextKind={screen.word.contextKind}
        glosses={screen.word.storyGlosses}
        answered={answered}
        correct={correct}
        selectedAnswer={selectedAnswer}
        selectedTileIndexes={[]}
        onAnswer={handleAnswer}
        onSelectTile={() => {}}
        onUndoTile={() => {}}
        onClearTiles={() => {}}
        onCheck={handleCheck}
        onContinue={handleContinue}
        onSpeak={handleSpeak}
        onBack={handleQuestionBack}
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
          onClick={() =>
            setScreen(screen.review ? { kind: "admin-review" } : { kind: "home" })
          }
        >
          返回关卡地图
        </button>
      </div>
    );
  } else if (screen.kind === "admin-review") {
    content = (
      <LearningHome
        profile={ADMIN_REVIEW_PROFILE}
        reviewMode
        onOpenLevel={(levelId) => beginRound(levelId, false, true)}
        onStartChallenge={(levelId) => beginRound(levelId, true, true)}
        onStartPlacement={() => {}}
        onRetakePlacement={() => {}}
        onSwitchProfile={() => {
          resetAnswer();
          setScreen({ kind: "profiles" });
        }}
      />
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
        onOpenAdminReview={() => {
          resetAnswer();
          setScreen({ kind: "admin-review" });
        }}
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

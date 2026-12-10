import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

type ElementProps = Readonly<Record<string, unknown> & { children?: ReactNode }>;

const loadUi = async () => {
  const [content, learning, progress, questionCard, profileScreen, home, story, leaderboard] =
    await Promise.all([
      import("../lib/content/words"),
      import("../lib/learning/learning"),
      import("../lib/learning/progress"),
      import("../components/quiz/learning-question-card"),
      import("../components/quiz/profile-screen"),
      import("../components/quiz/learning-home"),
      import("../components/quiz/story-listening-screen"),
      import("../components/quiz/leaderboard-card"),
    ]);
  return {
    ...content,
    ...learning,
    ...progress,
    ...questionCard,
    ...profileScreen,
    ...home,
    ...story,
    ...leaderboard,
  };
};

const loadLevelUi = async () => {
  const [contentLevels, levelRules, levelPath, placementResult, placementBreak] =
    await Promise.all([
      import("../lib/content/levels"),
      import("../lib/learning/levels"),
      import("../components/quiz/level-path"),
      import("../components/quiz/placement-result"),
      import("../components/quiz/placement-break"),
    ]);
  return {
    ...contentLevels,
    ...levelRules,
    ...levelPath,
    ...placementResult,
    ...placementBreak,
  };
};

function elements(node: ReactNode): ReactElement<ElementProps>[] {
  const found: ReactElement<ElementProps>[] = [];
  Children.forEach(node, (child) => {
    if (!isValidElement<ElementProps>(child)) return;
    found.push(child);
    found.push(...elements(child.props.children as ReactNode));
  });
  return found;
}

function profileFixture(
  id: string,
  name: string,
  avatar: string,
  supportLevel: "support" | "standard" | "challenge" = "standard",
) {
  return {
    id,
    name,
    avatar,
    createdAt: "2026-07-11T12:00:00Z",
    diagnostics: {
      meaning: { score: 4, supportLevel },
      phonics: { score: 3, supportLevel },
    },
    placement: null,
    priorPlacement: null,
    legacyPlacement: null,
    placementSession: null,
    unlockedThrough: 1,
    crowns: [],
    progress: {},
  } as const;
}

test("V16 avatar roster is balanced, project-local, and keeps legacy IDs readable", async () => {
  const { AVATAR_OPTIONS, avatarOptionFor } = await import("../lib/cloud/avatars");
  assert.equal(AVATAR_OPTIONS.length, 12);
  assert.deepEqual(
    Object.fromEntries(
      ["girl", "boy", "companion"].map((group) => [
        group,
        AVATAR_OPTIONS.filter((avatar) => avatar.group === group).length,
      ]),
    ),
    { girl: 4, boy: 4, companion: 4 },
  );
  assert.equal(new Set(AVATAR_OPTIONS.map((avatar) => avatar.id)).size, 12);
  assert.equal(new Set(AVATAR_OPTIONS.map((avatar) => avatar.imageSrc)).size, 12);
  for (const avatar of AVATAR_OPTIONS) {
    assert.ok(avatar.imageSrc?.startsWith("/avatars/v16/"));
    assert.equal(existsSync(join(process.cwd(), "public", avatar.imageSrc!.slice(1))), true);
  }
  assert.equal(avatarOptionFor("bible-lamb").imageSrc, "/avatars/v16/bible-lamb.jpg");
  assert.equal(avatarOptionFor("girl-buns").emoji, "👧🏻");
  assert.equal(avatarOptionFor("bible-rainbow").emoji, "🌈");
  assert.equal(avatarOptionFor("bible-ark").emoji, "⛵");
});

test("V17 leaderboard renders only the approved anonymous public fields", async () => {
  const { LeaderboardList } = await loadUi();
  const html = renderToStaticMarkup(
    <LeaderboardList
      entries={[
        {
          rank: 1,
          anonymousAlias: "勇敢小舟-123456",
          avatarId: "bible-lamb",
          highestLevel: 18,
          masteredWords: 84,
        },
        {
          rank: 2,
          anonymousAlias: "喜乐晨星-654321",
          avatarId: "boy-cap",
          highestLevel: 16,
          masteredWords: 72,
        },
      ]}
    />,
  );
  assert.match(html, /匿名闯关排行榜/);
  assert.match(html, /勇敢小舟-123456/);
  assert.match(html, /最高第 18 关/);
  assert.match(html, /掌握 84 词/);
  assert.match(html, /\/avatars\/v16\/bible-lamb\.jpg/);
  assert.doesNotMatch(html, /profileId|recoveryCode|孩子的名字/);
});

test("question card keeps Bible context first and submits a Chinese choice immediately", async () => {
  const {
    LearningQuestionCard,
    WORDS,
    makeMeaningQuestion,
    makePhonicsQuestion,
  } = await loadUi();
  const boat = WORDS.find(({ id }: { id: string }) => id === "a2-boat");
  assert.ok(boat);
  const meaning = makeMeaningQuestion(boat, () => 0.5);
  let contextSpoken = "";
  let submittedAnswer = "";
  const baseProps = {
    question: meaning,
    mode: "meaning" as const,
    stageLabel: "第 1 关 · 启程",
    currentQuestion: 1,
    totalQuestions: 6,
    contextSentence: meaning.sentence,
    contextKind: boat.contextKind,
    glosses: meaning.glosses,
    answered: false,
    correct: null,
    selectedAnswer: "",
    selectedTileIndexes: [],
    onAnswer(answer: string) {
      submittedAnswer = answer;
    },
    onSelectTile() {},
    onUndoTile() {},
    onClearTiles() {},
    onCheck() {},
    onContinue() {},
    onSpeak(text: string) {
      contextSpoken = text;
    },
    onBack() {},
  };

  const beforeTree = LearningQuestionCard(baseProps);
  const before = renderToStaticMarkup(beforeTree);
  assert.doesNotMatch(before, /<main(?:\s|>)/);
  assert.ok(before.indexOf('data-section="bible-context"') >= 0);
  assert.ok(before.indexOf('data-section="answer-controls"') >= 0);
  assert.ok(
    before.indexOf('data-section="bible-context"') <
      before.indexOf('data-section="answer-controls"'),
  );
  assert.match(before, /Jesus got into the boat/);
  assert.match(before, /圣经情境/);
  assert.match(before, /Matthew 8:23/);
  assert.match(before, /故事词语提示/);
  assert.match(before, /disciples/);
  assert.match(before, /门徒/);
  assert.ok(
    before.indexOf("门徒") < before.indexOf('data-section="answer-controls"'),
  );
  assert.doesNotMatch(before, /boat：/);
  assert.doesNotMatch(before, /朗读情境句/);
  assert.doesNotMatch(before, /检查答案/);
  const progress = elements(beforeTree).find(
    (element) => element.props.role === "progressbar",
  );
  assert.ok(progress);
  assert.equal(progress.props["aria-valuemin"], 0);
  assert.equal(progress.props["aria-valuenow"], 1);
  assert.equal(progress.props["aria-valuemax"], 6);
  assert.match(before, /第 1 关 · 启程/);
  assert.match(before, /1 \/ 6/);
  const idleChoices = elements(beforeTree).filter(
    (element) => typeof element.props["data-answer"] === "string",
  );
  assert.equal(idleChoices.length, 4);
  assert.deepEqual(
    idleChoices.map((element) => element.props["data-state"]),
    ["idle", "idle", "idle", "idle"],
  );
  const centeredChoiceLabels = elements(beforeTree).filter(
    (element) => typeof element.props["data-answer-label"] === "string",
  );
  assert.equal(centeredChoiceLabels.length, 4);
  assert.ok(
    centeredChoiceLabels.every((element) =>
      String(element.props.className).includes("text-center"),
    ),
  );
  const contextSpeak = elements(beforeTree).find(
    (element) => element.props["aria-label"] === "朗读情境句",
  );
  assert.equal(contextSpeak, undefined);

  contextSpoken = "";
  const meaningWordSpeak = elements(beforeTree).find(
    (element) => element.props["aria-label"] === "朗读单词",
  );
  assert.ok(meaningWordSpeak);
  (meaningWordSpeak.props.onClick as () => void)();
  assert.equal(contextSpoken, meaning.targetWord);

  const correctChoice = elements(beforeTree).find(
    (element) =>
      element.type === "button" &&
      element.props["data-answer"] === meaning.correctAnswer,
  );
  assert.ok(correctChoice);
  (correctChoice.props.onClick as () => void)();
  assert.equal(submittedAnswer, meaning.correctAnswer);

  assert.match(before, /返回关卡地图/);
  let backCount = 0;
  const withBackTree = LearningQuestionCard({
    ...baseProps,
    onBack: () => {
      backCount += 1;
    },
  });
  const withBack = renderToStaticMarkup(withBackTree);
  assert.match(withBack, /返回关卡地图/);
  const back = elements(withBackTree).find(
    (element) => element.props["aria-label"] === "返回关卡地图",
  );
  assert.ok(back);
  assert.equal(back.type, "button");
  assert.equal(back.props.type, "button");
  assert.match(String(back.props.className), /quiz-back-button/);
  (back.props.onClick as () => void)();
  assert.equal(backCount, 1);

  const lifeContext = renderToStaticMarkup(
    LearningQuestionCard({
      ...baseProps,
      contextKind: "faith-life",
      contextSentence: "Mia visited the dentist because one of her teeth hurt.",
    }),
  );
  assert.match(lifeContext, /生活情境/);
  assert.doesNotMatch(lifeContext, /圣经情境/);

  const christianLifeContext = renderToStaticMarkup(
    LearningQuestionCard({
      ...baseProps,
      contextKind: "christian-life",
      contextSentence: "Mia can follow the church Bible club online with a parent.",
    }),
  );
  assert.match(christianLifeContext, /基督徒生活情境/);
  assert.doesNotMatch(christianLifeContext, />生活情境</);

  const wrongChoice = meaning.choices.find(
    (choice: string) => choice !== meaning.correctAnswer,
  );
  assert.ok(wrongChoice);
  const afterTree = LearningQuestionCard({
    ...baseProps,
    answered: true,
    correct: false,
    selectedAnswer: wrongChoice,
  });
  const after = renderToStaticMarkup(afterTree);
  assert.match(after, /回答错误/);
  assert.match(after, /正确答案/);
  assert.match(after, /disciples/);
  assert.match(after, /门徒/);
  assert.match(after, /下一题/);
  const answeredChoices = elements(afterTree).filter(
    (element) => typeof element.props["data-answer"] === "string",
  );
  assert.equal(
    answeredChoices.find(
      (element) => element.props["data-answer"] === wrongChoice,
    )?.props["data-state"],
    "wrong",
  );
  assert.equal(
    answeredChoices.find(
      (element) => element.props["data-answer"] === meaning.correctAnswer,
    )?.props["data-state"],
    "correct",
  );
  assert.equal(
    answeredChoices.filter(
      (element) => element.props["data-state"] === "dimmed",
    ).length,
    2,
  );
  const feedback = elements(afterTree).find(
    (element) => element.props["data-result"] === "wrong",
  );
  assert.ok(feedback);
  assert.equal(feedback.props.role, "status");
  const next = elements(afterTree).find(
    (element) => element.props["aria-label"] === "下一题",
  );
  assert.ok(next);
  const correctAnswerRow = elements(afterTree).find(
    (element) => element.props["data-answer-row"] === meaning.correctAnswer,
  );
  assert.ok(correctAnswerRow);
  assert.ok(
    elements(correctAnswerRow.props.children as ReactNode).some(
      (element) => element.props["aria-label"] === "下一题",
    ),
  );
  assert.equal(
    elements(feedback.props.children as ReactNode).some(
      (element) => element.props["aria-label"] === "下一题",
    ),
    false,
  );

  const correctTree = LearningQuestionCard({
    ...baseProps,
    answered: true,
    correct: true,
    selectedAnswer: meaning.correctAnswer,
  });
  const correctSelected = elements(correctTree).find(
    (element) => element.props["data-answer"] === meaning.correctAnswer,
  );
  assert.equal(correctSelected?.props["data-state"], "correct");
  assert.equal(correctSelected?.props["aria-pressed"], true);
  const answeredWordSpeak = elements(afterTree).find(
    (element) => element.props["aria-label"] === "朗读单词",
  );
  assert.ok(answeredWordSpeak);

  let spoken = "";
  const masked = meaning.sentence.replaceAll(/boat/gi, "____");
  const listeningTree = LearningQuestionCard({
    ...baseProps,
    mode: "listening",
    contextSentence: masked,
    onSpeak: (text: string) => {
      spoken = text;
    },
  });
  const listening = renderToStaticMarkup(listeningTree).toLowerCase();
  assert.doesNotMatch(listening, /boat/);
  assert.match(listening, /播放单词/);
  const playWord = elements(listeningTree).find(
    (element) => element.props["aria-label"] === "播放单词",
  );
  assert.ok(playWord);
  (playWord.props.onClick as () => void)();
  assert.equal(spoken, "boat");

  const scaffold = makePhonicsQuestion(boat, "scaffold", () => 0.5);
  const scaffoldTree = LearningQuestionCard({
    ...baseProps,
    question: scaffold,
    mode: "phonics",
  });
  contextSpoken = "";
  const scaffoldWordSpeak = elements(scaffoldTree).find(
    (element) => element.props["aria-label"] === "朗读单词",
  );
  assert.ok(scaffoldWordSpeak);
  (scaffoldWordSpeak.props.onClick as () => void)();
  assert.equal(contextSpoken, scaffold.targetWord);

  const ordering = makePhonicsQuestion(boat, "ordering", () => 0.5);
  const orderingTree = LearningQuestionCard({
    ...baseProps,
    question: ordering,
    mode: "spelling",
    selectedAnswer: "boa",
    selectedTileIndexes: [1],
  });
  const orderingHtml = renderToStaticMarkup(orderingTree);
  assert.match(orderingHtml, /boa/);
  assert.match(orderingHtml, /撤销/);
  assert.match(orderingHtml, /清空/);
  const tileButtons = elements(orderingTree).filter(
    (element) => typeof element.props["data-tile-index"] === "number",
  );
  assert.equal(tileButtons.length, ordering.tiles.length);
  assert.deepEqual(
    tileButtons.map((button) => Boolean(button.props.disabled)),
    ordering.tiles.map((_: string, index: number) => index === 1),
  );
  contextSpoken = "";
  const orderingWordSpeak = elements(orderingTree).find(
    (element) => element.props["aria-label"] === "朗读单词",
  );
  assert.ok(orderingWordSpeak);
  (orderingWordSpeak.props.onClick as () => void)();
  assert.equal(contextSpoken, ordering.targetWord);
  const answeredOrderingTree = LearningQuestionCard({
    ...baseProps,
    question: ordering,
    mode: "spelling",
    answered: true,
    correct: true,
    selectedAnswer: ordering.correctAnswer,
    selectedTileIndexes: ordering.tiles.map((_: string, index: number) => index),
  });
  assert.ok(
    elements(answeredOrderingTree).some(
      (element) => element.props["aria-label"] === "下一题",
    ),
  );
});

test("placement result exposes eighty-question mastery, confidence, and five-band scores", async () => {
  const { LEVELS, LevelPath, PlacementResult, levelStatusFor } = await loadLevelUi();
  const summary = {
    version: 5,
    totalScore: 61,
    bandScores: [12, 10, 13, 15, 11],
    blockScores: [16, 16, 15, 14],
    recommendedBandId: 4,
    recommendedLevelId: 37,
    completedAt: "2026-07-11T12:00:00Z",
  } as const;
  const resultHtml = renderToStaticMarkup(
    <PlacementResult
      summary={summary}
      onEnterRecommended={() => {}}
      onRetake={() => {}}
    />,
  );
  assert.match(resultHtml, /61 \/ 80/);
  assert.match(resultHtml, /76%/);
  assert.match(resultHtml, /掌握到大等级 3/);
  assert.match(resultHtml, /推荐大等级 4/);
  assert.match(resultHtml, /从第 37 关开始/);
  assert.equal((resultHtml.match(/\/ 12<\/span>/g) ?? []).length, 2);
  assert.equal((resultHtml.match(/\/ 16<\/span>/g) ?? []).length, 1);
  assert.equal((resultHtml.match(/\/ 20<\/span>/g) ?? []).length, 6);
  assert.match(resultHtml, /完成度 100% · 完整结果/);

  const fatigueHtml = renderToStaticMarkup(
    <PlacementResult
      summary={{
        version: 5,
        totalScore: 60,
        bandScores: [12, 10, 13, 14, 11],
        blockScores: [20, 20, 10, 10],
        recommendedBandId: 4,
        recommendedLevelId: 34,
        completedAt: "2026-07-11T12:00:00Z",
      }}
      onEnterRecommended={() => {}}
      onRetake={() => {}}
    />,
  );
  assert.match(fatigueHtml, /可能受疲劳影响/);
  assert.match(fatigueHtml, /不是能力上限/);

  const base = profileFixture("mary", "Mary", "🌟");
  const masteredWordProgress = {
    meaning: { mastery: 2, attempts: 2, nextReviewAt: "2026-07-20" },
    listening: { mastery: 0, attempts: 0, nextReviewAt: null },
    phonics: { mastery: 0, attempts: 0, nextReviewAt: null },
    spelling: { mastery: 0, attempts: 0, nextReviewAt: null },
  } as const;
  const profile = {
    ...base,
    placement: summary,
    unlockedThrough: 3,
    crowns: [1],
    progress: Object.fromEntries(
      LEVELS[1].wordIds.map((wordId: string) => [wordId, masteredWordProgress]),
    ),
  } as const;
  const pathTree = (
    <LevelPath
      levels={LEVELS}
      profile={profile}
      onOpenLevel={() => {}}
      onStartChallenge={() => {}}
    />
  );
  const pathHtml = renderToStaticMarkup(pathTree);
  assert.equal((pathHtml.match(/data-band-id=/g) ?? []).length, 5);
  assert.equal((pathHtml.match(/data-level-id=/g) ?? []).length, 49);
  assert.equal((pathHtml.match(/aria-expanded="true"/g) ?? []).length, 1);
  assert.match(pathHtml, /data-band-id="1" data-band-current="true"/);
  assert.match(pathHtml, /data-level-status="crown"/);
  assert.match(pathHtml, /data-level-status="challenge"/);
  assert.match(pathHtml, /data-level-status="learning"/);
  assert.match(pathHtml, /data-level-status="locked"/);
  assert.equal(levelStatusFor(LEVELS[0], profile), "crown");
  assert.equal(levelStatusFor(LEVELS[1], profile), "challenge");
  assert.equal(levelStatusFor(LEVELS[2], profile), "learning");
  assert.equal(levelStatusFor(LEVELS[3], profile), "locked");

  const firstPassProgress = {
    meaning: { mastery: 1, attempts: 1, nextReviewAt: "2026-07-20" },
    listening: { mastery: 0, attempts: 0, nextReviewAt: null },
    phonics: { mastery: 0, attempts: 0, nextReviewAt: null },
    spelling: { mastery: 0, attempts: 0, nextReviewAt: null },
  } as const;
  const twentyThreeCorrectProfile = {
    ...base,
    unlockedThrough: 2,
    progress: Object.fromEntries(
      LEVELS[1].wordIds.map((wordId: string, index: number) => [
        wordId,
        index < 23
          ? firstPassProgress
          : {
              ...firstPassProgress,
              meaning: { ...firstPassProgress.meaning, mastery: 0 as const },
            },
      ]),
    ),
  } as const;
  assert.equal(
    levelStatusFor(LEVELS[1], twentyThreeCorrectProfile),
    "challenge",
  );

  const masteredFallbackProfile = {
    ...base,
    unlockedThrough: 2,
    progress: Object.fromEntries(
      LEVELS[1].wordIds.map((wordId: string, index: number) => [
        wordId,
        {
          ...firstPassProgress,
          meaning: {
            ...firstPassProgress.meaning,
            mastery: (index < 20 ? 2 : 0) as 0 | 2,
            attempts: 2,
          },
        },
      ]),
    ),
  } as const;
  assert.equal(
    levelStatusFor(LEVELS[1], masteredFallbackProfile),
    "challenge",
  );
});

test("placement break marks each twenty-question boundary without giving an early level", async () => {
  const { PlacementBreak } = await loadLevelUi();
  let continued = 0;
  let returned = 0;
  const tree = PlacementBreak({
    completedQuestions: 20,
    onContinue() {
      continued += 1;
    },
    onBack() {
      returned += 1;
    },
  });
  const html = renderToStaticMarkup(tree);
  assert.match(html, /第 1 组完成/);
  assert.match(html, /20 \/ 80/);
  assert.match(html, /完成度 25%/);
  assert.match(html, /阶段进度，不代表最终等级/);
  assert.match(html, /建议休息 2–5 分钟/);
  assert.doesNotMatch(html, /推荐第 \d+ 关/);

  const continueButton = elements(tree).find(
    (element) => element.props["aria-label"] === "开始第 2 组",
  );
  const backButton = elements(tree).find(
    (element) => element.props["aria-label"] === "先回关卡地图",
  );
  assert.ok(continueButton);
  assert.ok(backButton);
  (continueButton.props.onClick as () => void)();
  (backButton.props.onClick as () => void)();
  assert.equal(continued, 1);
  assert.equal(returned, 1);
});

test("profile and learning home expose controlled child and meaning-only levels", async () => {
  const { ProfileScreen, LearningHome } = await loadUi();
  const mary = profileFixture("mary", "Mary", "🌟");
  const profiles = [mary];
  const profileHtml = renderToStaticMarkup(
    <ProfileScreen
      profiles={profiles}
      activeProfileId="mary"
      name="Esther"
      avatar="bible-lamb"
      error="请输入名字"
      onSelectProfile={() => {}}
      onNameChange={() => {}}
      onAvatarChange={() => {}}
      onCreate={() => {}}
    />,
  );
  assert.doesNotMatch(profileHtml, /<main(?:\s|>)/);
  assert.match(profileHtml, /选择学习档案/);
  assert.match(profileHtml, /Mary/);
  assert.match(profileHtml, /Esther/);
  assert.match(profileHtml, /🌟/);
  assert.match(profileHtml, /\/avatars\/v16\/bible-lamb\.jpg/);
  assert.match(profileHtml, /\/avatars\/v16\/boy-cap\.jpg/);
  assert.match(profileHtml, /\/avatars\/v16\/bible-donkey\.jpg/);
  assert.match(profileHtml, /可选 80 题分层测评/);
  assert.match(profileHtml, /5 个大等级 · 49 关/);
  assert.match(profileHtml, /本机 \+ 云端双重备份/);
  assert.match(profileHtml, /class="sr-only">选择学习伙伴/);
  assert.doesNotMatch(profileHtml, /选一个喜欢的女孩/);
  assert.doesNotMatch(profileHtml, /<h3(?:\s|>)/);
  for (const group of ["女孩角色", "男孩角色", "圣经与动物伙伴"]) {
    assert.match(profileHtml, new RegExp(`aria-label="${group}"`));
    assert.equal((profileHtml.match(new RegExp(group, "g")) ?? []).length, 1);
  }
  const { AVATAR_OPTIONS } = await import("../lib/cloud/avatars");
  for (const option of AVATAR_OPTIONS) {
    assert.match(profileHtml, new RegExp(`aria-label="选择头像 ${option.label}"`));
    assert.equal(
      (profileHtml.match(new RegExp(option.label, "g")) ?? []).length,
      1,
    );
  }
  assert.match(profileHtml, /家长小工具/);
  assert.match(profileHtml, />创建档案</);
  assert.doesNotMatch(profileHtml, /创建并开始/);
  assert.match(profileHtml, /可直接进入第 1 关/);
  assert.match(profileHtml, /role="alert"/);
  assert.match(profileHtml, /min-h-12/);

  const maxHtml = renderToStaticMarkup(
    <ProfileScreen
      profiles={[
        mary,
        profileFixture("sam", "Sam", "🐑"),
        profileFixture("ruth", "Ruth", "⛵", "challenge"),
      ]}
      activeProfileId="mary"
      name=""
      avatar="🌟"
      error=""
      onSelectProfile={() => {}}
      onNameChange={() => {}}
      onAvatarChange={() => {}}
      onCreate={() => {}}
    />,
  );
  assert.match(maxHtml, /最多创建 3 个/);
  assert.doesNotMatch(maxHtml, /创建新档案/);

  let startedPlacement = 0;
  let retakenPlacement = 0;
  let openedLevel = 0;
  const homeTree = LearningHome({
    profile: mary,
    onOpenLevel(levelId) {
      openedLevel = levelId;
    },
    onStartChallenge() {},
    onStartPlacement() {
      startedPlacement += 1;
    },
    onRetakePlacement() {
      retakenPlacement += 1;
    },
    onSwitchProfile() {},
  });
  const homeHtml = renderToStaticMarkup(homeTree);
  assert.doesNotMatch(homeHtml, /<main(?:\s|>)/);
  assert.match(homeHtml, /Mary/);
  assert.match(homeHtml, /KET 单词冒险/);
  assert.match(homeHtml, /匿名闯关排行榜/);
  assert.match(homeHtml, /完成第 10 关后/);
  assert.match(homeHtml, /不显示孩子的档案名/);
  assert.match(homeHtml, /可选 80 题分层测评/);
  assert.match(homeHtml, /5 个大等级 · 49 关/);
  assert.match(homeHtml, /本机 \+ 云端双重备份/);
  assert.match(homeHtml, /直接开始第 1 关/);
  assert.match(homeHtml, /参加可选分级测评/);
  assert.doesNotMatch(homeHtml, /重新测评/);
  assert.doesNotMatch(homeHtml, /听音辨词|拼读填空|完整拼词|圣经故事听力/);
  assert.equal((homeHtml.match(/data-level-id=/g) ?? []).length, 49);
  assert.equal((homeHtml.match(/data-level-status="locked"/g) ?? []).length, 48);
  assert.match(homeHtml, /data-level-id="1" data-level-status="learning"/);
  const directStartButton = elements(homeTree).find(
    (element) => element.props["aria-label"] === "直接开始第 1 关",
  );
  assert.ok(directStartButton);
  (directStartButton.props.onClick as () => void)();
  assert.equal(openedLevel, 1);
  const startButton = elements(homeTree).find(
    (element) => element.props["aria-label"] === "参加可选分级测评",
  );
  assert.ok(startButton);
  (startButton.props.onClick as () => void)();
  assert.equal(startedPlacement, 1);
  assert.equal(retakenPlacement, 0);
  assert.match(homeHtml, /min-h-12/);
});

test("parent tools requires the exact profile name before permanent deletion", async () => {
  const { ParentTools } = await import("../components/quiz/parent-tools");
  const mary = profileFixture("mary", "Mary", "bible-lamb");
  const baseProps = {
    profile: mary,
    recoveryCode: "BWQ1-000000000000000000000000000000000000000000000000",
    cloudStatus: "已保存到本机和云端",
    error: "",
    recoveryInput: "",
    deleting: false,
    onBack() {},
    onCopyRecoveryCode() {},
    onExport() {},
    onRecoveryInputChange() {},
    onRecover() {},
    onDeleteConfirmationChange() {},
    onDelete() {},
  } as const;

  const lockedHtml = renderToStaticMarkup(
    <ParentTools {...baseProps} deleteConfirmation="mary" />,
  );
  assert.match(lockedHtml, /永久删除档案/);
  assert.match(lockedHtml, /本机和云端/);
  assert.match(lockedHtml, /无法恢复/);
  assert.match(lockedHtml, /其他设备/);
  assert.match(lockedHtml, /再次同步上传/);
  assert.match(lockedHtml, /输入档案名 Mary/);
  assert.match(
    lockedHtml,
    /aria-label="永久删除 Mary 的档案"[^>]*disabled/,
  );

  let deleted = 0;
  const readyTree = ParentTools({
    ...baseProps,
    deleteConfirmation: "Mary",
    onDelete() {
      deleted += 1;
    },
  });
  const deleteButton = elements(readyTree).find(
    (element) =>
      element.type === "button" &&
      element.props["aria-label"] === "永久删除 Mary 的档案",
  );
  assert.ok(deleteButton);
  assert.equal(deleteButton.props.disabled, false);
  (deleteButton.props.onClick as () => void)();
  assert.equal(deleted, 1);
});

test("public profile screen does not expose the administrator review entry", async () => {
  const { ProfileScreen, LearningHome } = await loadUi();
  const { ADMIN_REVIEW_PROFILE } = await import("../lib/learning/admin-review");
  const profileTree = ProfileScreen({
    profiles: [profileFixture("mary", "Mary", "🌟")],
    activeProfileId: "mary",
    name: "",
    avatar: "🌟",
    error: "",
    onSelectProfile() {},
    onNameChange() {},
    onAvatarChange() {},
    onCreate() {},
  });
  const profileHtml = renderToStaticMarkup(profileTree);
  assert.doesNotMatch(profileHtml, /管理员审阅/);
  const adminButton = elements(profileTree).find(
    (element) => element.props.children === "打开管理员审阅",
  );
  assert.equal(adminButton, undefined);

  const reviewTree = LearningHome({
    profile: ADMIN_REVIEW_PROFILE,
    reviewMode: true,
    onOpenLevel() {},
    onStartChallenge() {},
    onStartPlacement() {},
    onRetakePlacement() {},
    onSwitchProfile() {},
  });
  const reviewHtml = renderToStaticMarkup(reviewTree);
  assert.match(reviewHtml, /课程质量审阅/);
  assert.match(reviewHtml, /全部 49 关已开放/);
  assert.match(reviewHtml, /答题不写入儿童档案/);
  assert.equal((reviewHtml.match(/data-level-id=/g) ?? []).length, 49);
  assert.equal((reviewHtml.match(/aria-expanded="true"/g) ?? []).length, 5);
  assert.equal((reviewHtml.match(/data-level-status="locked"/g) ?? []).length, 0);
  assert.doesNotMatch(reviewHtml, /可选 50 题分层测评/);
});

test("profile statuses and learning home distinguish fresh, draft, and completed placement", async () => {
  const { ProfileScreen, LearningHome } = await loadUi();
  const { LEVELS } = await loadLevelUi();
  const {
    buildPlacementWordIds,
    isPlacementSessionCompatible,
    startPlacement,
  } = await import("../lib/learning/placement");
  const summary = {
    version: 3,
    totalScore: 37,
    bandScores: [10, 9, 8, 7, 3],
    recommendedBandId: 4,
    recommendedLevelId: 37,
    completedAt: "2026-07-11T13:00:00Z",
  } as const;
  const draft = {
    ...startPlacement(LEVELS),
    index: 12,
    bandScores: [2, 2, 1, 1, 1] as const,
    blockScores: [7, 0, 0, 0] as const,
  } as const;
  assert.equal(
    isPlacementSessionCompatible(draft, buildPlacementWordIds(LEVELS)),
    true,
  );
  const fresh = profileFixture("fresh", "Fresh", "🌟");
  const completed = {
    ...profileFixture("done", "Done", "🐑"),
    placement: summary,
    unlockedThrough: 37,
  } as const;
  const retaking = {
    ...profileFixture("draft", "Draft", "⛵"),
    placement: summary,
    placementSession: draft,
    unlockedThrough: 37,
  } as const;

  const profilesHtml = renderToStaticMarkup(
    <ProfileScreen
      profiles={[fresh, completed, retaking]}
      activeProfileId="fresh"
      name=""
      avatar="🌟"
      error=""
      onSelectProfile={() => {}}
      onNameChange={() => {}}
      onAvatarChange={() => {}}
      onCreate={() => {}}
    />,
  );
  assert.match(profilesHtml, /可直接进入第 1 关/);
  assert.match(profilesHtml, /进入关卡 · 推荐第 37 关/);
  assert.match(profilesHtml, /继续测评 · 已完成 12 \/ 80 题/);
  assert.equal((profilesHtml.match(/进入关卡 · 推荐第 37 关/g) ?? []).length, 1);

  let startCount = 0;
  let retakeCount = 0;
  const callbacks = {
    onOpenLevel() {},
    onStartChallenge() {},
    onStartPlacement() {
      startCount += 1;
    },
    onRetakePlacement() {
      retakeCount += 1;
    },
    onSwitchProfile() {},
  };

  const draftOnly = {
    ...fresh,
    placementSession: draft,
  } as const;
  const draftHomeTree = LearningHome({ profile: draftOnly, ...callbacks });
  const draftHomeHtml = renderToStaticMarkup(draftHomeTree);
  assert.match(draftHomeHtml, /继续测评 · 已完成 12 \/ 80 题/);
  assert.match(draftHomeHtml, /直接开始第 1 关/);
  assert.equal((draftHomeHtml.match(/data-level-status="locked"/g) ?? []).length, 48);
  const draftButton = elements(draftHomeTree).find(
    (element) => element.props["aria-label"] === "继续测评",
  );
  assert.ok(draftButton);
  (draftButton.props.onClick as () => void)();
  assert.equal(startCount, 1);
  assert.equal(retakeCount, 0);

  const completedHomeTree = LearningHome({ profile: completed, ...callbacks });
  const completedHomeHtml = renderToStaticMarkup(completedHomeTree);
  assert.match(completedHomeHtml, /重新测评/);
  assert.doesNotMatch(completedHomeHtml, /参加可选分级测评/);
  assert.equal((completedHomeHtml.match(/data-level-id=/g) ?? []).length, 49);
  assert.ok(
    (completedHomeHtml.match(/data-level-status="locked"/g) ?? []).length < 49,
  );
  const retakeButton = elements(completedHomeTree).find(
    (element) => element.props["aria-label"] === "重新测评",
  );
  assert.ok(retakeButton);
  (retakeButton.props.onClick as () => void)();
  assert.equal(startCount, 1);
  assert.equal(retakeCount, 1);

  const retakingHomeTree = LearningHome({ profile: retaking, ...callbacks });
  const retakingHomeHtml = renderToStaticMarkup(retakingHomeTree);
  assert.match(retakingHomeHtml, /继续测评 · 已完成 12 \/ 80 题/);
  assert.equal((retakingHomeHtml.match(/data-level-id=/g) ?? []).length, 49);
  assert.ok(
    (retakingHomeHtml.match(/data-level-status="locked"/g) ?? []).length < 49,
  );
  assert.doesNotMatch(retakingHomeHtml, /参加可选分级测评/);

  const completedEighty = {
    ...completed,
    placement: {
      version: 5,
      totalScore: 61,
      bandScores: [12, 10, 13, 15, 11],
      blockScores: [16, 16, 15, 14],
      recommendedBandId: 4,
      recommendedLevelId: 37,
      completedAt: "2026-07-12T13:00:00Z",
    },
    priorPlacement: summary,
  } as const;
  const completedEightyHtml = renderToStaticMarkup(
    <LearningHome profile={completedEighty} {...callbacks} />,
  );
  assert.match(
    completedEightyHtml,
    /旧 50 题结果已作为历史记录保留，不与本次 80 题分数合并/,
  );

  const legacyOnly = {
    ...fresh,
    legacyPlacement: {
      totalScore: 31,
      levelScores: [5, 5, 4, 4, 3, 3, 2, 2, 2, 1],
      recommendedLevelId: 5,
      completedAt: "2026-07-11T13:00:00Z",
    },
  } as const;
  const legacyHomeHtml = renderToStaticMarkup(
    <LearningHome profile={legacyOnly} {...callbacks} />,
  );
  assert.match(legacyHomeHtml, /旧版测评记录已保留/);
  assert.match(legacyHomeHtml, /可以参加新版可选测评/);
});

test("story listening screen renders only the approved English passage", async () => {
  const { StoryListeningScreen, LISTENING_PASSAGE, WORDS } = await loadUi();
  const targetWords = LISTENING_PASSAGE.targetWordIds.map((id: string) => {
    const word = WORDS.find((candidate: { id: string }) => candidate.id === id);
    assert.ok(word);
    return word;
  });
  let spoken = "";
  let returned = false;
  const tree = StoryListeningScreen({
    passage: LISTENING_PASSAGE,
    targetWords,
    onSpeak: (text: string) => {
      spoken = text;
    },
    onBack: () => {
      returned = true;
    },
  });
  const html = renderToStaticMarkup(tree);
  assert.doesNotMatch(html, /<main(?:\s|>)/);
  assert.match(html, /Jesus Calms the Storm/);
  assert.match(html, /Jesus and his disciples were in a boat/);
  assert.match(html, /Mark 4:35–41/);
  for (const word of targetWords) assert.match(html, new RegExp(word.word));
  assert.doesNotMatch(
    html,
    /耶稣和门徒在船上，风暴来临后，耶稣使湖面平静。/,
  );
  assert.match(html, /朗读故事/);
  assert.match(html, /返回学习主页/);
  assert.match(html, /min-h-12/);

  const buttons = elements(tree).filter((element) => element.type === "button");
  const speakButton = buttons.find(
    (button) => button.props["aria-label"] === "朗读故事",
  );
  const backButton = buttons.find(
    (button) => button.props["aria-label"] === "返回学习主页",
  );
  assert.ok(speakButton);
  assert.ok(backButton);
  (speakButton.props.onClick as () => void)();
  (backButton.props.onClick as () => void)();
  assert.equal(spoken, LISTENING_PASSAGE.text);
  assert.equal(returned, true);
});

test("BibleQuiz renders only a stable loading shell before local hydration", async () => {
  const {
    BibleQuiz,
    RECOVERY_NOTICE,
    SAVE_ERROR_NOTICE,
    AUDIO_NOTICE,
  } = await import("../components/quiz/bible-quiz");

  assert.equal(RECOVERY_NOTICE, "存档格式异常，已安全恢复。");
  assert.equal(SAVE_ERROR_NOTICE, "暂时无法保存到本机。请检查浏览器存储。");
  assert.equal(AUDIO_NOTICE, "当前浏览器暂时无法朗读，请继续完成题目。");

  const html = renderToStaticMarkup(<BibleQuiz />);
  assert.match(html, /role="status"/);
  assert.match(html, /正在读取本机学习进度…/);
  assert.doesNotMatch(html, /Біблійна Вікторина|Почати подорож|Питання/);
  assert.doesNotMatch(html, /Йосія|Єремії|Jeremiah|Josiah/);
});

# KET 50词10关快速切片 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用 50 个词先跑通 10 关、50 题测评、推荐关卡、词义练习、最终挑战和本地保存，形成可在浏览器完整验收的快速切片。

**Architecture:** 保留现有 Next.js/React 外壳，把关卡、测评、闯关和进度规则拆成纯 TypeScript 模块，再由 `BibleQuiz` 组合页面状态。50 个 pilot 词每关 5 个，因此快速切片的普通练习使用 `min(10, 本关词数)`；扩充到每关 20–30 词后会自然恢复为每轮 10 题。现有听力、拼读和拼写代码暂时保留但不从第一阶段首页进入。

**Tech Stack:** Next.js 16、React 19、TypeScript、Node test runner、React server rendering tests、`localStorage`、pixi。

---

## 范围说明

本计划只交付“可运行快速切片”，不宣称完成 250 词或官方词表全覆盖。后续另写计划完成：官方主词库导入/去重、覆盖率报告、第一阶段从 50 词扩充到 250 词。

## 文件职责

- `lib/content/words.ts`：扩展词条为 4 个中文选项并补齐 50 个 pilot 词。
- `lib/content/levels.ts`：定义 10 关及每关 5 个词的稳定映射。
- `lib/content/validate.ts`：校验四选项、关卡引用和 50 词分布。
- `lib/learning/placement.ts`：50 题测评、逐层计分和推荐算法。
- `lib/learning/levels.ts`：练习轮次、掌握率、最终挑战题数及通过判定。
- `lib/learning/progress.ts`：儿童档案的测评、解锁、皇冠和单词进度状态。
- `lib/storage.ts`：验证 version 2 状态并从 version 1 安全迁移。
- `components/quiz/level-path.tsx`：10 关路径。
- `components/quiz/placement-result.tsx`：测评结果与推荐关卡。
- `components/quiz/learning-home.tsx`：第一阶段首页，只显示词义关卡入口。
- `components/quiz/bible-quiz.tsx`：组合测评、练习、挑战和结果页面。
- `tests/*.test.ts(x)`：各纯逻辑和页面结构的机械验收。
- `docs/STATUS.md`、`README.md`：记录快速切片实际能力与未完成边界。

### Task 1: 四选项与10关内容结构

**Files:**
- Create: `lib/content/levels.ts`
- Modify: `lib/content/words.ts`
- Modify: `lib/content/validate.ts`
- Modify: `lib/learning/learning.ts`
- Modify: `tests/content.test.ts`
- Modify: `tests/learning.test.ts`

- [x] **Step 1: 写失败的内容测试**

在 `tests/content.test.ts` 增加以下断言：

```ts
test("pilot catalog has ten levels, fifty unique words, and four choices", async () => {
  const { LEVELS, WORDS, validateCatalog, validateLevels } = await loadContent();
  assert.equal(LEVELS.length, 10);
  assert.equal(WORDS.length, 50);
  assert.equal(new Set(WORDS.map((word) => word.id)).size, 50);
  assert.deepEqual(LEVELS.map((level) => level.wordIds.length), Array(10).fill(5));
  assert.deepEqual(validateCatalog(WORDS), []);
  assert.deepEqual(validateLevels(LEVELS, WORDS), []);
  for (const word of WORDS) {
    assert.equal(word.choicesZh.length, 4);
    assert.equal(new Set(word.choicesZh).size, 4);
    assert.equal(word.choicesZh.filter((choice) => choice === word.meaningZh).length, 1);
    assert.match(word.contextSentence.toLowerCase(), new RegExp(`\\b${word.word.toLowerCase()}\\b`));
  }
});
```

- [x] **Step 2: 运行内容测试，确认因新结构不存在而失败**

Run: `pixi run npm run test:content`

Expected: FAIL，提示 `LEVELS`、`validateLevels` 不存在或词数/选项数不符合要求。

- [x] **Step 3: 扩展词条类型和 helper**

把 `WordEntry.choicesZh` 改为四元组，给词条增加 `levelId: number`，把 `phonics` 改为 `PhonicsExercise | null`；把 `EntryInput.distractorsZh` 改为三元组并允许 `phonics` 省略。`entry()` 必须按下面方式冻结四选项：

```ts
const frozenChoices = Object.freeze([
  meaningZh,
  distractorsZh[0],
  distractorsZh[1],
  distractorsZh[2],
] as const);

return Object.freeze({
  id,
  word,
  levelId,
  level: difficulty === "b1-challenge" ? "b1" : "a2",
  difficulty,
  meaningZh,
  choicesZh: frozenChoices,
  contextSentence: sentence,
  reference,
  storyGlosses: frozenGlosses,
  acceptedSpellings: Object.freeze([...(acceptedSpellings ?? [word])]),
  phonics: frozenPhonics,
});
```

`frozenPhonics` 在没有输入时为 `null`。已有词可以保留 phonics 数据；新增词不为当前不开放的拼读功能补写占位内容。`makePhonicsQuestion()` 遇到 `phonics === null` 时抛出 `PHONICS_NOT_AVAILABLE:<wordId>`，并在 `tests/learning.test.ts` 覆盖这个错误。旧 3 个 B1 演示词从原位置移除，其中进入 pilot 的词按本阶段候选词处理，正式 KET 覆盖状态要等后续官方主词库审计。

- [x] **Step 4: 建立10关映射并补齐50词**

在 `lib/content/levels.ts` 定义：

```ts
export type LevelDefinition = Readonly<{
  id: number;
  title: string;
  wordIds: readonly string[];
}>;

export const LEVELS: readonly LevelDefinition[] = Object.freeze([
  { id: 1, title: "启程", wordIds: ["a2-boat", "a2-lake", "a2-home", "a2-bread", "a2-fish"] },
  { id: 2, title: "寻找", wordIds: ["a2-sleep", "a2-find", "a2-share", "a2-hungry", "a2-sheep"] },
  { id: 3, title: "同行", wordIds: ["a2-afraid", "a2-lost", "a2-family", "a2-child", "a2-friend"] },
  { id: 4, title: "日常", wordIds: ["a2-house", "a2-road", "a2-water", "a2-food", "a2-money"] },
  { id: 5, title: "回应", wordIds: ["a2-help", "a2-follow", "a2-listen", "a2-answer", "a2-ask"] },
  { id: 6, title: "选择", wordIds: ["a2-believe", "a2-choose", "a2-carry", "a2-remember", "a2-return"] },
  { id: 7, title: "品格", wordIds: ["a2-strong", "a2-safe", "a2-kind", "a2-ready", "a2-important"] },
  { id: 8, title: "旅程", wordIds: ["a2-journey", "a2-village", "a2-arrive", "a2-leave", "a2-decide"] },
  { id: 9, title: "信息", wordIds: ["a2-message", "a2-promise", "a2-protect", "a2-forgive", "a2-truth"] },
  { id: 10, title: "勇气", wordIds: ["a2-calm", "a2-dangerous", "a2-surprised", "a2-worried", "a2-wonderful"] },
].map((level) => Object.freeze({ ...level, wordIds: Object.freeze([...level.wordIds]) })));
```

在 `words.ts` 为上述 50 个 `id` 建立完整词条。中文意思按下列顺序固定，干扰项使用同关其他词义循环取后三个，保证四项唯一：

```ts
const PILOT_MEANINGS = [
  ["船", "湖", "家", "面包", "鱼"],
  ["睡觉", "找到", "分享", "饥饿的", "羊"],
  ["害怕的", "迷路的；丢失的", "家庭", "孩子", "朋友"],
  ["房子", "道路", "水", "食物", "钱"],
  ["帮助", "跟随", "听", "回答", "询问"],
  ["相信", "选择", "携带", "记得", "返回"],
  ["强壮的", "安全的", "友善的", "准备好的", "重要的"],
  ["旅程", "村庄", "到达", "离开", "决定"],
  ["信息", "承诺", "保护", "原谅", "真相"],
  ["平静的", "危险的", "惊讶的", "担心的", "极好的；奇妙的"],
] as const;
```

已有 12 个 A2 词保留当前情境。其余词按下表录入，不在实现时重新自由生成：

| level | word | meaningZh | contextSentence | reference |
|---:|---|---|---|---|
| 3 | family | 家庭 | Joshua and his family chose to serve the Lord. | Joshua 24:15 · simplified |
| 3 | child | 孩子 | Jesus welcomed each child who came to him. | Mark 10:14 · simplified |
| 3 | friend | 朋友 | Jesus called Lazarus his friend. | John 11:11 · simplified |
| 4 | house | 房子 | The wise man built his house on rock. | Matthew 7:24 · simplified |
| 4 | road | 道路 | A wounded man lay beside the road. | Luke 10:30 · simplified |
| 4 | water | 水 | Jesus offered the woman living water. | John 4:10 · simplified |
| 4 | food | 食物 | Jesus gave food to the hungry crowd. | Matthew 14:19 · simplified |
| 4 | money | 钱 | A woman found her lost money and called her friends. | Luke 15:8–9 · simplified |
| 5 | help | 帮助 | A kind Samaritan stopped to help the hurt man. | Luke 10:33–34 · simplified |
| 5 | follow | 跟随 | Jesus asked Peter to follow him. | Matthew 4:19 · simplified |
| 5 | listen | 听 | Mary sat near Jesus to listen to him. | Luke 10:39 · simplified |
| 5 | answer | 回答 | Samuel gave an answer when God called his name. | 1 Samuel 3:10 · simplified |
| 5 | ask | 询问 | God came to Solomon and began to ask what gift he wanted. | 1 Kings 3:5 · simplified |
| 6 | believe | 相信 | Thomas saw Jesus and began to believe. | John 20:27–29 · simplified |
| 6 | choose | 选择 | Jesus said Mary was right to choose listening to him. | Luke 10:42 · simplified |
| 6 | carry | 携带 | Four friends helped carry a man to Jesus. | Mark 2:3 · simplified |
| 6 | remember | 记得 | Joseph asked the man to remember him. | Genesis 40:14 · simplified |
| 6 | return | 返回 | The lost son decided to return to his father. | Luke 15:18 · simplified |
| 7 | strong | 强壮的 | Samson was strong when God gave him strength. | Judges 14:6 · simplified |
| 7 | safe | 安全的 | Noah and his family were safe inside the ark. | Genesis 7:23 · simplified |
| 7 | kind | 友善的 | Ruth was kind to Naomi and stayed with her. | Ruth 1:16 · simplified |
| 7 | ready | 准备好的 | The servants kept their lamps ready. | Matthew 25:7 · simplified |
| 7 | important | 重要的 | Jesus taught that loving God is the most important command. | Mark 12:29–30 · simplified |
| 8 | journey | 旅程 | The wise men began a long journey to find Jesus. | Matthew 2:1–2 · simplified |
| 8 | village | 村庄 | Jesus entered a village where Martha welcomed him. | Luke 10:38 · simplified |
| 8 | arrive | 到达 | Jesus did not arrive in Bethany until Lazarus had died. | John 11:6–17 · simplified |
| 8 | leave | 离开 | Abraham obeyed God and prepared to leave his home. | Genesis 12:1–4 · simplified |
| 8 | decide | 决定 | Daniel had to decide not to eat the king's food. | Daniel 1:8 · simplified |
| 9 | message | 信息 | An angel brought Mary a message from God. | Luke 1:26–31 · simplified |
| 9 | promise | 承诺 | God made a promise and placed a rainbow in the clouds. | Genesis 9:13 · simplified |
| 9 | protect | 保护 | The shepherd stayed near to protect the sheep. | John 10:11–12 · simplified |
| 9 | forgive | 原谅 | Jesus taught Peter to forgive again and again. | Matthew 18:21–22 · simplified |
| 9 | truth | 真相 | Jesus said that the truth would make people free. | John 8:32 · simplified |
| 10 | calm | 平静的 | The lake became calm when Jesus spoke. | Mark 4:39 · simplified |
| 10 | dangerous | 危险的 | Paul's ship sailed through a dangerous storm. | Acts 27:14–20 · simplified |
| 10 | surprised | 惊讶的 | The disciples were surprised when Jesus walked on the water. | Matthew 14:25–27 · simplified |
| 10 | worried | 担心的 | Martha was worried about many things. | Luke 10:41 · simplified |
| 10 | wonderful | 极好的；奇妙的 | The people saw the wonderful things Jesus did. | Matthew 21:15 · simplified |

实现时逐字段按表录入，不得改变目标词、中文核心释义、故事事件或 reference。每个情境必须包含目标词，并采用 `Book chapter:verse · simplified` 格式。新增词使用 `phonics: null`，第一阶段首页不暴露拼读练习。

- [x] **Step 5: 加入关卡校验**

在 `lib/content/validate.ts` 导出：

```ts
export function validateLevels(
  levels: unknown,
  words: unknown,
): string[];
```

校验：关卡数组恰好 10 项、`id` 为连续 1–10、每关 5 个唯一词、跨关不重复、所有引用存在、每个词的 `levelId` 与关卡一致、50 个词全部被引用。把 `choicesZh` 长度校验从 3 改为 4；`phonics` 为 `null` 或现有完整合法对象。

- [x] **Step 6: 运行内容测试并提交**

Run: `pixi run npm run test:content`

Expected: PASS。

```bash
git add lib/content/words.ts lib/content/levels.ts lib/content/validate.ts lib/learning/learning.ts tests/content.test.ts tests/learning.test.ts
git commit -m "feat: 建立50词10关内容结构"
```

### Task 2: 50题测评与推荐算法

**Files:**
- Create: `lib/learning/placement.ts`
- Create: `tests/placement.test.ts`

- [x] **Step 1: 写失败的测评测试**

测试必须覆盖：50 个不重复词、每关 5 题、逐题推进、全错推荐第1关、连续两层不稳固推荐第一层、孤立失误推荐第10关、只有第10关不稳固仍推荐第10关、全对推荐第10关。

核心断言：

```ts
assert.equal(buildPlacementWordIds(LEVELS).length, 50);
assert.equal(new Set(buildPlacementWordIds(LEVELS)).size, 50);
assert.equal(recommendLevel([0, 0, 5, 5, 5, 5, 5, 5, 5, 5]), 1);
assert.equal(recommendLevel([5, 5, 3, 2, 5, 5, 5, 5, 5, 5]), 3);
assert.equal(recommendLevel([5, 3, 5, 5, 5, 5, 5, 5, 5, 5]), 10);
assert.equal(recommendLevel([5, 5, 5, 5, 5, 5, 5, 5, 5, 2]), 10);
assert.equal(recommendLevel(Array(10).fill(5)), 10);
```

- [x] **Step 2: 运行测试并确认失败**

Run: `pixi run npm exec -- tsx --test tests/placement.test.ts`

Expected: FAIL，模块尚不存在。

- [x] **Step 3: 实现纯逻辑模块**

导出以下稳定接口：

```ts
export type PlacementSession = Readonly<{
  wordIds: readonly string[];
  index: number;
  levelScores: readonly number[];
}>;

export type PlacementSummary = Readonly<{
  totalScore: number;
  levelScores: readonly number[];
  recommendedLevelId: number;
  completedAt: string;
}>;

export function buildPlacementWordIds(levels: readonly LevelDefinition[]): readonly string[];
export function startPlacement(levels: readonly LevelDefinition[]): PlacementSession;
export function currentPlacementWordId(session: PlacementSession): string;
export function advancePlacement(
  session: PlacementSession,
  correct: boolean,
): Readonly<{ done: false; session: PlacementSession }> |
   Readonly<{ done: true; levelScores: readonly number[]; recommendedLevelId: number }>;
export function recommendLevel(levelScores: readonly number[]): number;
```

`recommendLevel()` 把 4–5 视为稳固，从前向后找首个连续两层 `<4` 的位置；找不到时返回 10。所有输入在修改前验证，返回新冻结对象，不修改调用方数组。

- [x] **Step 4: 运行测试并提交**

Run: `pixi run npm exec -- tsx --test tests/placement.test.ts`

Expected: PASS。

```bash
git add lib/learning/placement.ts tests/placement.test.ts
git commit -m "feat: 实现50题分层测评"
```

### Task 3: 练习轮次与最终挑战规则

**Files:**
- Create: `lib/learning/levels.ts`
- Create: `tests/levels.test.ts`

- [x] **Step 1: 写失败的关卡逻辑测试**

覆盖：pilot 每轮 5 个不重复词、优先错词/未掌握词、70% 掌握率开放挑战、挑战数为 30% 向上取整、80% 向上取整通过、失败不清空进度。

```ts
assert.equal(practiceQuestionCount(5), 5);
assert.equal(practiceQuestionCount(25), 10);
assert.equal(challengeQuestionCount(5), 2);
assert.equal(challengeQuestionCount(25), 8);
assert.equal(requiredChallengeCorrect(8), 7);
assert.equal(passedChallenge(7, 8), true);
assert.equal(passedChallenge(6, 8), false);
assert.equal(canOpenChallenge({ seen: 5, mastered: 4, total: 5 }), true);
```

- [x] **Step 2: 运行测试并确认失败**

Run: `pixi run npm exec -- tsx --test tests/levels.test.ts`

Expected: FAIL，模块尚不存在。

- [x] **Step 3: 实现纯函数**

导出：

```ts
export const MASTERED_AT = 2;
export function practiceQuestionCount(total: number): number;
export function challengeQuestionCount(total: number): number;
export function requiredChallengeCorrect(totalQuestions: number): number;
export function passedChallenge(correct: number, totalQuestions: number): boolean;
export function canOpenChallenge(input: { seen: number; mastered: number; total: number }): boolean;
export function buildPracticeWordIds(
  levelWordIds: readonly string[],
  profile: ChildProfile,
  rng?: () => number,
): readonly string[];
export function buildChallengeWordIds(
  levelWordIds: readonly string[],
  profile: ChildProfile,
  rng?: () => number,
): readonly string[];
```

`buildPracticeWordIds()` 先按 meaning mastery、是否到期和 attempts 排序，再在相同优先级内随机；同一轮不得重复。`buildChallengeWordIds()` 先取 `ceil(题数/2)` 个薄弱词，其余从其他词中抽取。

- [x] **Step 4: 运行测试并提交**

Run: `pixi run npm exec -- tsx --test tests/levels.test.ts`

Expected: PASS。

```bash
git add lib/learning/levels.ts tests/levels.test.ts
git commit -m "feat: 实现关卡练习与最终挑战规则"
```

### Task 4: version 2档案与本地迁移

**Files:**
- Modify: `lib/learning/progress.ts`
- Modify: `lib/storage.ts`
- Modify: `tests/progress.test.ts`
- Modify: `tests/storage.test.ts`

- [x] **Step 1: 写失败的进度与迁移测试**

新档案必须为：

```ts
{
  id: "ester",
  name: "Ester",
  avatar: "sun",
  createdAt: NOW,
  diagnostics: { meaning: null, phonics: null },
  placement: null,
  unlockedThrough: 1,
  crowns: [],
  progress: {},
}
```

测试 `setPlacementSummary()` 将推荐关卡及以下解锁；`awardCrown()` 去重皇冠并只解锁下一关；version 1 读取后迁移为 version 2、保留所有儿童基本资料和单词进度，但要求重新完成新测评。

- [x] **Step 2: 运行测试并确认失败**

Run: `pixi run npm run test:domain && pixi run npm run test:platform`

Expected: FAIL，version 2 字段和迁移函数不存在。

- [x] **Step 3: 更新进度模型**

把 `LearningState.version` 改为 `2`。为减少无关重构，保留旧 `diagnostics` 字段供现有内部模块兼容，但新的页面路由不再调用双测评。给 `ChildProfile` 增加：

```ts
placement: PlacementSummary | null;
unlockedThrough: number;
crowns: readonly number[];
```

导出：

```ts
export function setPlacementSummary(
  state: LearningState,
  profileId: string,
  summary: PlacementSummary,
): LearningState;

export function awardCrown(
  state: LearningState,
  profileId: string,
  levelId: number,
): LearningState;
```

`recordAnswer()` 保留四轨兼容结构，但第一阶段只有 `meaning` 会被新页面调用；`MASTERED_AT = 2` 由关卡逻辑判断，不改变已有 0–3 mastery 存储上限。

`setPlacementSummary()` 使用 `Math.max(profile.unlockedThrough, summary.recommendedLevelId)`，重新测评不得锁回已经开放的关卡。`awardCrown()` 将 `levelId` 去重加入 `crowns`，并把 `unlockedThrough` 提升到 `Math.max(当前值, Math.min(10, levelId + 1))`。

- [x] **Step 4: 实现存储迁移和严格校验**

`createStore().load()` 接受合法 version 2；遇到合法 version 1 时调用 `migrateV1()`，返回 `{ state: migratedState, recovered: false }`。迁移后的每个档案使用 `placement: null`、`unlockedThrough: 1`、`crowns: []`，并保留旧 `diagnostics` 和 `progress`。畸形 version 1/2 仍回退到空 version 2 状态并返回 `recovered: true`。

- [x] **Step 5: 运行测试并提交**

Run: `pixi run npm run test:domain && pixi run npm run test:platform`

Expected: PASS。

```bash
git add lib/learning/progress.ts lib/storage.ts tests/progress.test.ts tests/storage.test.ts
git commit -m "feat: 保存测评关卡与皇冠进度"
```

### Task 5: 测评结果与10关路径组件

**Files:**
- Create: `components/quiz/placement-result.tsx`
- Create: `components/quiz/level-path.tsx`
- Modify: `components/quiz/learning-home.tsx`
- Modify: `components/quiz/bible-quiz.tsx`
- Modify: `tests/ui.test.tsx`

- [x] **Step 1: 写失败的组件测试**

使用 `renderToStaticMarkup()` 验证：结果页显示 `42 / 50`、10 层成绩和“推荐从第 7 关开始”；关卡路径显示 10 个关卡按钮及 `locked`、`learning`、`challenge`、`crown` 状态；首页不再显示听力、拼读、拼写和故事入口。

- [x] **Step 2: 运行测试并确认失败**

Run: `pixi run npm run test:ui`

Expected: FAIL，新组件不存在且旧首页仍显示四种活动。

- [x] **Step 3: 实现 `PlacementResult`**

Props 固定为：

```ts
export type PlacementResultProps = Readonly<{
  summary: PlacementSummary;
  onEnterRecommended(): void;
  onRetake(): void;
}>;
```

页面显示总分、各关 `x / 5`、推荐关卡和一个主按钮“进入第 N 关”。

- [x] **Step 4: 实现 `LevelPath` 和精简首页**

```ts
export type LevelStatus = "locked" | "learning" | "challenge" | "crown";
export type LevelPathProps = Readonly<{
  levels: readonly LevelDefinition[];
  profile: ChildProfile;
  onOpenLevel(levelId: number): void;
  onStartChallenge(levelId: number): void;
}>;
```

`LearningHome` 只保留儿童信息、总掌握数、“重新测评”、`LevelPath` 和“切换学习档案”。锁定关卡按钮必须 disabled；圣经情境仍只在题目页出现。

- [x] **Step 5: 运行测试并提交**

Run: `pixi run npm run test:ui`

Expected: PASS。

```bash
git add components/quiz/placement-result.tsx components/quiz/level-path.tsx components/quiz/learning-home.tsx components/quiz/bible-quiz.tsx tests/ui.test.tsx
git commit -m "feat: 展示测评结果与10关路径"
```

### Task 6: 组合50题测评、练习轮次和最终挑战

**Files:**
- Modify: `components/quiz/bible-quiz.tsx`
- Modify: `tests/session.test.ts`
- Modify: `tests/ui.test.tsx`

- [x] **Step 1: 写失败的会话与页面测试**

新增纯会话测试，证明 50 次 `advancePlacement()` 后得到结果、进入推荐关卡；普通轮次完成后回到首页；挑战通过调用 `awardCrown()`，失败不授予皇冠并保留复习记录。UI 测试确认题目页始终先显示圣经情境再显示四个中文选项。

- [x] **Step 2: 运行测试并确认失败**

Run: `pixi run npm run test:session && pixi run npm run test:ui`

Expected: FAIL，`BibleQuiz` 仍使用旧双测评和无限单题练习流程。

- [x] **Step 3: 替换页面状态机**

`Screen` 改为以下可辨识联合：

```ts
type Screen =
  | Readonly<{ kind: "profiles" }>
  | Readonly<{ kind: "placement"; session: PlacementSession }>
  | Readonly<{ kind: "placement-result"; summary: PlacementSummary }>
  | Readonly<{ kind: "home" }>
  | Readonly<{ kind: "round"; levelId: number; wordIds: readonly string[]; index: number; score: number; challenge: boolean }>
  | Readonly<{ kind: "round-result"; levelId: number; score: number; total: number; challenge: boolean }>;
```

新档案或 `placement === null` 时进入测评。完成测评后用当前时间补齐 `PlacementSummary.completedAt`，先保存 `setPlacementSummary()`，再显示结果；“进入推荐关卡”创建普通 round。每道题继续复用 `makeMeaningQuestion()` 和 `LearningQuestionCard`。普通轮次和挑战轮次都逐题调用 `recordAnswer(... track: "meaning")`；挑战通过后调用 `awardCrown()`，挑战失败不授予皇冠、不清空任何进度，答错词会因 `recordAnswer()` 立即进入复习队列。

- [x] **Step 4: 隐藏第一阶段不使用的交互**

`BibleQuiz` 只向 `LearningQuestionCard` 传入 meaning question，因此不会渲染 phonics tiles。不要删除或修改旧 speech、story 和 phonics 组件；它们只是暂时没有首页入口，避免本切片无关重构。

- [x] **Step 5: 运行局部测试并提交**

Run: `pixi run npm run test:session && pixi run npm run test:ui`

Expected: PASS。

```bash
git add components/quiz/bible-quiz.tsx tests/session.test.ts tests/ui.test.tsx
git commit -m "feat: 跑通10关词义闯关流程"
```

### Task 7: 全量验证、浏览器验收和状态记录

**Files:**
- Modify: `README.md`
- Modify: `docs/STATUS.md`

- [x] **Step 1: 运行完整自动检查**

```bash
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
git diff --check
```

Expected: 所有命令退出码为 0；测试输出无失败，lint 无 warning，build 完成。

- [x] **Step 2: 完成隔离 worktree 的历史桌面浏览器验收**

历史验收实际打开 `http://localhost:3001/`，机械走完：创建儿童档案 → 完成 50 题 → 查看推荐关卡 → 进入普通练习 → 达到挑战条件 → 完成最终挑战 → 解锁下一关 → 刷新确认进度保留。

如果完整人工答题耗时过长，只允许在开发环境通过已测试的本地存储 fixture 加速到各状态；仍需分别真实点击测评题、普通题和挑战题至少一次。

`http://localhost:3001/` 是临时服务，不是稳定交付地址；它只证明当时开发分支的流程，不能替代正式交付验收。当前 `http://localhost:3000/` 仍是正式分支旧版；合并到 `feature/ket-bible-mvp` 后，必须重新启动服务，并在正式 `http://localhost:3000/` 重做真实浏览器验收。

- [x] **Step 3: 验收 iPad 尺寸**

在约 `768 × 1024` 视口确认：10关路径可滚动、按钮可点击、题目页圣经情境位于上方、四个选项完整显示、无横向滚动。

- [x] **Step 4: 更新文档**

`README.md` 明确写“当前快速切片为 50 个 pilot 词，不是 250 词或完整官方词库”；`docs/STATUS.md` 记录运行日期、测试数量、lint/typecheck/build 结果和浏览器验收路径。

- [x] **Step 5: 提交验收记录**

```bash
git add README.md docs/STATUS.md
git commit -m "docs: 记录50词10关快速切片验收"
```

## 完成定义

- 50 个不重复 KET 候选 pilot 词，10 关各 5 词，所有词义题为四选一。
- 50 题测评逐层计分并自动推荐第 1–10 关。
- 推荐关卡及以下可进入，其他关卡按皇冠顺序解锁。
- 普通练习、70% 挑战门槛、30% 抽题和80%通过规则可运行。
- 多儿童档案独立保存，version 1 数据可迁移，损坏数据可恢复。
- 历史隔离 worktree 的桌面和 iPad 浏览器完整主流程已通过验收；这不代表当前正式 `http://localhost:3000/` 可用。合并到 `feature/ket-bible-mvp` 后，仍必须重新启动服务并在正式 `http://localhost:3000/` 重做真实浏览器验收。
- 页面和文档明确标注这是 50 词快速切片，不宣称完整 KET 覆盖。

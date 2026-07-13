# 测评续做与 250 词扩充 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把已验证的 50 词切片升级为新档案先看功能首页、50 题可返回续做、10 关共 250 个官方可追溯 A2 Key 词的本地正式验收版。

**2026-07-13 进度：** Task 1–12 已完成并写入源码/文档；Task 13 的完整最终门禁与 Task 14 的候选、合并、正式浏览器验收待执行。历史步骤的 checkbox 保留原始执行记录，不再逐项回填，避免把计划草稿误作逐命令日志。

**Architecture:** 浏览器状态升级为 version 3，并把未完成的 `PlacementSession` 与儿童档案原子保存在同一个 `localStorage` state 中。内容层拆为 10 个独立关卡 seed 文件，由统一构建器生成游戏词条；官方 PDF 只读下载到 Git 忽略目录，由 Python 坐标提取器生成私有完整索引和可提交审计摘要，项目只提交实际使用的 250 条映射。

**Tech Stack:** Next.js 15、React 19、TypeScript、Tailwind CSS、Node test runner、Python 3.12、pdfplumber、pixi、Git worktree。

---

## 文件结构

- `lib/learning/progress.ts`：version 3 状态、测评 draft 的不可变写入与完成清理。
- `lib/learning/placement.ts`：50 题 session 校验、当前题、恢复兼容性与推进。
- `lib/storage.ts`：v1/v2/v3 验证、迁移和局部清理损坏 draft。
- `components/quiz/profile-screen.tsx`：功能概览、档案状态和创建入口。
- `components/quiz/learning-question-card.tsx`：测评专用返回按钮。
- `components/quiz/bible-quiz.tsx`：首页、开始/继续/返回、持久化和恢复编排。
- `data/sources/cambridge-a2-2025.json`：官方来源 manifest。
- `tools/vocab/extract_cambridge_a2.py`：双栏坐标提取与审计命令。
- `tests_py/test_extract_cambridge_a2.py`：解析器回归测试。
- `data/game/cambridge-a2-250-selection.json`：本项目 250 个游戏词与官方条目映射。
- `lib/content/word-seeds/types.ts`：内容 seed 契约。
- `lib/content/word-seeds/level-01.ts` 至 `level-10.ts`：每个文件 25 词。
- `lib/content/words.ts`：统一构建 `WordEntry`、生成干扰项并导出 `WORDS`。
- `lib/content/levels.ts`：每关 25 个学习词和 5 个固定测评代表词。
- `lib/content/validate.ts`：250 词、来源映射、选项和关卡完整性校验。
- `docs/audits/cambridge-a2-2025-coverage.md`：来源、计数、异常和 250 词覆盖结果。
- `docs/references/open-source-vocabulary-apps.md`：参考项目实测与许可证边界。
- `README.md`、`docs/STATUS.md`：正式运行、保存位置、边界和验收状态。

### Task 1: version 3 测评 draft 状态模型

**Files:**
- Modify: `tests/progress.test.ts`
- Modify: `lib/learning/progress.ts`

- [ ] **Step 1: 写 version 3 与 draft 生命周期红测**

在 `tests/progress.test.ts` 增加：新档案含 `placementSession: null`；`setPlacementSession()` 只修改目标档案；`setPlacementSummary()` 保存结果并清除 draft；重新测评 draft 不删除旧结果。

```ts
const draft = {
  wordIds: Array.from({ length: 50 }, (_, index) => `a2-word-${index + 1}`),
  index: 3,
  levelScores: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0],
} as const;
const withDraft = setPlacementSession(state, "a", draft);
assert.deepEqual(withDraft.profiles.a.placementSession, draft);
assert.equal(state.profiles.a.placementSession, null);
const completed = setPlacementSummary(withDraft, "a", summary);
assert.equal(completed.profiles.a.placementSession, null);
assert.deepEqual(completed.profiles.a.placement, summary);
```

- [ ] **Step 2: 运行红测**

Run: `pixi run npm test -- --test-name-pattern="placement session"`

Expected: FAIL，`setPlacementSession` 尚未导出或 version/字段断言不符。

- [ ] **Step 3: 实现最小状态 API**

将状态类型升级并新增不可变写入函数：

```ts
export type ChildProfile = Readonly<{
  // existing fields
  placement: PlacementSummary | null;
  placementSession: PlacementSession | null;
}>;

export type LearningState = Readonly<{
  version: 3;
  activeProfileId: string | null;
  profiles: Readonly<Record<string, ChildProfile>>;
}>;

export function setPlacementSession(
  state: LearningState,
  profileId: string,
  placementSession: PlacementSession | null,
): LearningState {
  const profile = requireProfile(state, profileId);
  return {
    ...state,
    profiles: {
      ...state.profiles,
      [profileId]: { ...profile, placementSession },
    },
  };
}
```

`createInitialState()` 返回 version 3；`addProfile()` 初始化 `placementSession: null`；`setPlacementSummary()` 在同一对象更新中写 summary 并清空 session。

- [ ] **Step 4: 运行 progress 测试**

Run: `pixi run npm test -- tests/progress.test.ts`

Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add lib/learning/progress.ts tests/progress.test.ts
git commit -m "feat: 保存未完成测评状态"
```

### Task 2: v1/v2 迁移与损坏 draft 局部恢复

**Files:**
- Modify: `tests/storage.test.ts`
- Modify: `lib/learning/placement.ts`
- Modify: `lib/storage.ts`

- [ ] **Step 1: 写迁移与局部恢复红测**

增加四组断言：v1→v3、v2→v3、合法 v3 round-trip、损坏 `placementSession` 只改为 `null` 且 `recovered: true`，同时保留 profile、placement、crowns 和 progress。

```ts
const loaded = createStore(memoryStorage({
  [DEFAULT_KEY]: JSON.stringify({
    ...completePersistedState(),
    version: 3,
    profiles: {
      ester: {
        ...completePersistedState().profiles.ester,
        placementSession: { wordIds: ["bad"], index: 99, levelScores: [] },
      },
    },
  }),
})).load();
assert.equal(loaded.recovered, true);
assert.equal(loaded.state.profiles.ester.placementSession, null);
assert.deepEqual(loaded.state.profiles.ester.crowns, [5]);
assert.ok(loaded.state.profiles.ester.progress["a2-boat"]);
```

- [ ] **Step 2: 运行红测**

Run: `pixi run npm test -- tests/storage.test.ts`

Expected: FAIL，旧实现只认识 version 2 或会清空整份 state。

- [ ] **Step 3: 暴露 session 结构校验**

在 `lib/learning/placement.ts` 导出无副作用校验：

```ts
export function parsePlacementSession(value: unknown): PlacementSession | null {
  try {
    const session = validateSession(value);
    return freezeSession(session.wordIds, session.index, session.levelScores);
  } catch {
    return null;
  }
}

export function isPlacementSessionCompatible(
  session: PlacementSession,
  expectedWordIds: readonly string[],
): boolean {
  return session.wordIds.length === expectedWordIds.length &&
    session.wordIds.every((wordId, index) => wordId === expectedWordIds[index]);
}
```

- [ ] **Step 4: 实现三级加载路径**

`lib/storage.ts` 分别验证 v1/v2/v3；v1/v2 profile 添加 `placementSession: null`；v3 profile 基础字段有效而 draft 无效时返回仅清 draft 的 state，并把 `recovered` 设为 `true`。其他基础字段损坏仍恢复到全新 state。

- [ ] **Step 5: 运行 storage 与 placement 测试**

Run: `pixi run npm test -- tests/storage.test.ts tests/placement.test.ts`

Expected: PASS。

- [ ] **Step 6: 提交**

```bash
git add lib/learning/placement.ts lib/storage.ts tests/storage.test.ts tests/placement.test.ts
git commit -m "feat: 迁移并校验测评草稿"
```

### Task 3: 功能首页、返回与断点续测

**Files:**
- Modify: `tests/ui.test.tsx`
- Modify: `components/quiz/profile-screen.tsx`
- Modify: `components/quiz/learning-question-card.tsx`
- Modify: `components/quiz/bible-quiz.tsx`

- [ ] **Step 1: 写功能概览与返回按钮红测**

`ProfileScreen` 必须渲染“50题分层测评”“10关词义闯关”“进度仅保存在这台设备”；新档案按钮为“创建档案”；`LearningQuestionCard` 仅在传入 `onBack` 时渲染“返回功能首页”，点击调用一次。

```ts
let backCount = 0;
const tree = LearningQuestionCard({
  ...baseProps,
  onBack: () => { backCount += 1; },
});
assert.match(renderToStaticMarkup(tree), /返回功能首页/);
const back = elements(tree).find((element) =>
  element.props["aria-label"] === "返回功能首页");
assert.ok(back);
(back.props.onClick as () => void)();
assert.equal(backCount, 1);
```

- [ ] **Step 2: 运行 UI 红测**

Run: `pixi run npm test -- tests/ui.test.tsx`

Expected: FAIL，概览文案和 `onBack` 尚不存在。

- [ ] **Step 3: 实现展示组件**

`ProfileScreen` 的档案按钮按状态显示：

```ts
const status = profile.placementSession
  ? `继续测评 · 已完成 ${profile.placementSession.index} / 50 题`
  : profile.placement
    ? `进入关卡 · 推荐第 ${profile.placement.recommendedLevelId} 关`
    : "查看功能并开始测评";
```

`LearningQuestionCardProps` 新增 `onBack?: () => void`，按钮放在题目进度之前、触屏高度至少 44px。

- [ ] **Step 4: 实现路由与原子保存**

`BibleQuiz` 的规则固定为：hydrate、创建和选择档案后进入 `{ kind: "home" }`；`beginPlacement()` 若有兼容 draft 就恢复，否则创建 session 并先 `commit(setPlacementSession(...))`；每次 `advancePlacement()` 未完成时先提交新 session 再换题；返回只重置未提交的 UI 选择并进入 home；完成时用 `setPlacementSummary()` 同时保存结果与清 draft。

首页传入：

```tsx
<LearningHome
  profile={profile}
  onBeginPlacement={beginPlacement}
  onOpenLevel={...}
  onStartChallenge={...}
  onSwitchProfile={() => setScreen({ kind: "profiles" })}
/>
```

尚无 `placement` 的 profile 在 `LearningHome` 中展示功能、开始/继续按钮和锁定的关卡预览；已有结果继续展示关卡地图。重新测评调用同一个 `beginPlacement({ restart: true })`，先保存新 draft、保留旧 summary。

- [ ] **Step 5: 运行 UI 与全量测试**

Run: `pixi run npm test`

Expected: 全部 PASS。

- [ ] **Step 6: 提交**

```bash
git add components/quiz/bible-quiz.tsx components/quiz/profile-screen.tsx components/quiz/learning-home.tsx components/quiz/learning-question-card.tsx tests/ui.test.tsx
git commit -m "feat: 增加功能首页和测评续做"
```

### Task 4: 官方词表来源与可重跑提取器

**Files:**
- Modify: `pixi.toml`
- Modify: `pixi.lock`
- Modify: `.gitignore`
- Create: `data/sources/cambridge-a2-2025.json`
- Create: `tools/vocab/extract_cambridge_a2.py`
- Create: `tests_py/test_extract_cambridge_a2.py`

- [ ] **Step 1: 用 pixi 添加解析运行时**

Run: `pixi add python=3.12 pdfplumber`

Expected: `pixi.toml` 和 `pixi.lock` 记录 Python 与 pdfplumber；不使用 `pip` 或 `conda`。

- [ ] **Step 2: 写解析器红测**

用合成的左右栏行测试 entry、example、换行续项、重复 headword 和特殊条目：

```py
class ParseEntryLinesTest(unittest.TestCase):
    def test_examples_do_not_become_entries(self):
        rows = parse_entry_lines([
            "message (n, v)",
            "• a message from a friend",
            "mobile (phone) (n)",
            "yog(h)urt (n)",
        ], page=12, column="left")
        self.assertEqual([row.headword_display for row in rows], [
            "message", "mobile (phone)", "yog(h)urt",
        ])
```

- [ ] **Step 3: 运行 Python 红测**

Run: `pixi run python -m unittest tests_py/test_extract_cambridge_a2.py -v`

Expected: FAIL，解析模块尚不存在。

- [ ] **Step 4: 实现坐标提取命令**

命令接口固定为：

```bash
pixi run python tools/vocab/extract_cambridge_a2.py \
  --pdf data/raw/a2-key-vocabulary-2025.pdf \
  --private-output data/derived/private/cambridge-a2-2025-entries.json \
  --audit-output data/derived/cambridge-a2-2025-audit.json
```

脚本逐页读取 4–23 页，按 `page.width / 2` 分左右栏；保留 `source_page`、`source_column`、`source_row_text`，计算 SHA-256。第 25–32 页另按坐标提取 25 个 topic，反向联结 alphabetical entries 并输出 matched/unmatched/ambiguous/multi-mapped。检测绿色背景矩形并断言 `37 entry additions + 1 POS addition`；固定回归覆盖 `message (n, v)`、`metre/meter`、`mobile (phone)`、`yog(h)urt` 与 phrasal verbs。PDF、完整抽取 JSON 加入 `.gitignore`，audit 计数和异常清单可提交。

- [ ] **Step 5: 写并验证 manifest**

`data/sources/cambridge-a2-2025.json` 固定：官方准备页、PDF URL、`August 2025`、32 页、SHA-256 `2abe174d067cd17ffa061cfc4bbbc0e5a55185ac696a5ef8ba49372c753a3ad6`、下载日期和版权边界。

- [ ] **Step 6: 运行解析器测试与真实 PDF 审计**

Run: `pixi run python -m unittest tests_py/test_extract_cambridge_a2.py -v`

Run: `pixi run python tools/vocab/extract_cambridge_a2.py --pdf data/raw/a2-key-vocabulary-2025.pdf --private-output data/derived/private/cambridge-a2-2025-entries.json --audit-output data/derived/cambridge-a2-2025-audit.json`

Expected: tests PASS；真实输出约 1,727 entry rows、1,722 normalized strings，并明确列出 `coat / it / may / miss / visit` 重复项。若数字因坐标容差与已审计基准不一致，先修解析器，不能改期望值掩盖问题。

- [ ] **Step 7: 提交**

```bash
git add pixi.toml pixi.lock .gitignore data/sources data/derived/cambridge-a2-2025-audit.json tools/vocab tests_py
git commit -m "feat: 建立官方A2词表审计流程"
```

### Task 5: 250 词选择、内容契约与关卡规则

**Files:**
- Create: `data/game/cambridge-a2-250-selection.json`
- Create: `lib/content/word-seeds/types.ts`
- Modify: `lib/content/words.ts`
- Modify: `lib/content/levels.ts`
- Modify: `lib/learning/placement.ts`
- Modify: `tests/content.test.ts`
- Modify: `tests/placement.test.ts`
- Modify: `tests/levels.test.ts`

- [ ] **Step 1: 写 250/25/5 结构红测**

```ts
assert.equal(WORDS.length, 250);
assert.equal(new Set(WORDS.map((word) => word.id)).size, 250);
assert.equal(LEVELS.length, 10);
for (const level of LEVELS) {
  assert.equal(level.wordIds.length, 25);
  assert.equal(level.placementWordIds.length, 5);
  assert.ok(level.placementWordIds.every((id) => level.wordIds.includes(id)));
}
assert.equal(buildPlacementWordIds(LEVELS).length, 50);
```

同时断言旧的非官方词 `a2-promise / a2-protect / a2-forgive / a2-truth / a2-calm` 不再计入 `WORDS`，`listen` 的 `sourceStableId` 唯一映射官方 `listen (to)`。

- [ ] **Step 2: 运行结构红测**

Run: `pixi run npm test -- tests/content.test.ts tests/placement.test.ts tests/levels.test.ts`

Expected: FAIL，当前仍是 50 词、每关 5 词。

- [ ] **Step 3: 建立内容 seed 契约**

```ts
export type WordSeed = Readonly<{
  id: string;
  word: string;
  partOfSpeech: string;
  sense: string;
  meaningZh: string;
  contextSentence: string;
  storyId: string;
  reference: string;
  storyGlosses?: readonly StoryGlossSeed[];
  sourceStableId: string;
  coverageStatus: "matched";
  placementRepresentative?: true;
}>;
```

`WordEntry` 增加上述来源与 sense 字段；`words.ts` 只负责汇总 10 个 seed 文件、验证同关中文释义唯一，并从同一关其余词义确定性生成 3 个不重复干扰项。

- [ ] **Step 4: 写 250 条官方映射选择文件**

`data/game/cambridge-a2-250-selection.json` 每条包含 `gameWordId`、`headwordDisplay`、`posRaw`、`sourceStableId`、`sourcePage`、`levelId`、`placementRepresentative`、`reviewStatus: "reviewed"`。从私有完整索引机械联结，断言 250 条全部 matched、无 ambiguous、每关 25 条、每关 5 个代表词。

- [ ] **Step 5: 更新 level 与 placement 契约**

```ts
export type LevelDefinition = Readonly<{
  id: number;
  title: string;
  wordIds: readonly string[];
  placementWordIds: readonly string[];
}>;
```

`buildPlacementWordIds()` 读取每关 `placementWordIds` 的 5 个 ID，不再要求 `wordIds.length === 5`；仍要求 10 关、50 个代表词全局无重复且代表词属于本关。

- [ ] **Step 6: 运行结构测试**

Run: `pixi run npm test -- tests/content.test.ts tests/placement.test.ts tests/levels.test.ts`

Expected: 在内容 seed 尚未填满前仍 FAIL；契约和错误信息测试 PASS。

- [ ] **Step 7: 提交契约与选择清单**

```bash
git add data/game lib/content/word-seeds/types.ts lib/content/words.ts lib/content/levels.ts lib/learning/placement.ts tests/content.test.ts tests/placement.test.ts tests/levels.test.ts
git commit -m "feat: 定义250词内容与测评代表词"
```

### Task 6: 制作第 1–2 关 50 词

**Files:**
- Create: `lib/content/word-seeds/level-01.ts`
- Create: `lib/content/word-seeds/level-02.ts`
- Test: `tests/content.test.ts`

- [ ] **Step 1: 写第 1–2 关定向红测**

断言各 25 条、ID/词义唯一、目标词（忽略大小写）出现在情境句、reference 非空、`sourceStableId` 能在 selection 唯一匹配，并保留原 10 个可映射试点词。

- [ ] **Step 2: 运行红测**

Run: `pixi run npm test -- tests/content.test.ts`

Expected: FAIL，第 1–2 关 seed 文件缺失或数量不足。

- [ ] **Step 3: 写 50 条完整 seed**

每条使用实际词性/sense、简明中文义、原创简化圣经情境、故事 ID 和经文引用；例如：

```ts
{
  id: "a2-boat",
  word: "boat",
  partOfSpeech: "n",
  sense: "a small vessel for travelling on water",
  meaningZh: "船",
  contextSentence: "Jesus got into the boat, and his disciples followed him.",
  storyId: "jesus-calms-storm",
  reference: "Matthew 8:23 · simplified",
  storyGlosses: [{ term: "disciples", meaningZh: "门徒" }],
  sourceStableId: "boat--n",
  coverageStatus: "matched",
  placementRepresentative: true,
}
```

- [ ] **Step 4: 运行内容测试**

Run: `pixi run npm test -- tests/content.test.ts`

Expected: 第 1–2 关断言 PASS；全量 250 数量测试仍等待其余关卡。

- [ ] **Step 5: 提交**

```bash
git add lib/content/word-seeds/level-01.ts lib/content/word-seeds/level-02.ts tests/content.test.ts
git commit -m "feat: 扩充前两关到50词"
```

### Task 7: 制作第 3–4 关 50 词

**Files:**
- Create: `lib/content/word-seeds/level-03.ts`
- Create: `lib/content/word-seeds/level-04.ts`
- Test: `tests/content.test.ts`

- [ ] **Step 1: 写第 3–4 关红测并运行**

Run: `pixi run npm test -- tests/content.test.ts`

Expected: FAIL，第 3–4 关数量或来源映射不足。

- [ ] **Step 2: 写 50 条完整 seed**

遵循 Task 6 的同一完整契约；不使用逐字现代圣经译文；同关中文义不得重复；超纲必要词写入 `storyGlosses`。

- [ ] **Step 3: 运行内容测试**

Run: `pixi run npm test -- tests/content.test.ts`

Expected: 第 1–4 关共 100 条通过结构、来源和情境检查。

- [ ] **Step 4: 提交**

```bash
git add lib/content/word-seeds/level-03.ts lib/content/word-seeds/level-04.ts tests/content.test.ts
git commit -m "feat: 扩充第三四关到100词"
```

### Task 8: 制作第 5–6 关 50 词

**Files:**
- Create: `lib/content/word-seeds/level-05.ts`
- Create: `lib/content/word-seeds/level-06.ts`
- Test: `tests/content.test.ts`

- [ ] **Step 1: 写第 5–6 关红测并运行**

Run: `pixi run npm test -- tests/content.test.ts`

Expected: FAIL，第 5–6 关数量或来源映射不足。

- [ ] **Step 2: 写 50 条完整 seed**

保留 `help / follow / listen / answer / ask / believe / choose / carry / remember / return`，其中 `listen` 明确映射 `listen (to)`；新增 40 条来自 selection 的 reviewed 条目。

- [ ] **Step 3: 运行内容测试并提交**

Run: `pixi run npm test -- tests/content.test.ts`

```bash
git add lib/content/word-seeds/level-05.ts lib/content/word-seeds/level-06.ts tests/content.test.ts
git commit -m "feat: 扩充第五六关到150词"
```

### Task 9: 制作第 7–8 关 50 词

**Files:**
- Create: `lib/content/word-seeds/level-07.ts`
- Create: `lib/content/word-seeds/level-08.ts`
- Test: `tests/content.test.ts`

- [ ] **Step 1: 写第 7–8 关红测并运行**

Run: `pixi run npm test -- tests/content.test.ts`

Expected: FAIL，第 7–8 关数量或来源映射不足。

- [ ] **Step 2: 写 50 条完整 seed**

将品格、状态、地点和旅程词按难度递增；保留两关现有 10 个可映射试点词；所有 50 条具有唯一官方 stable ID。

- [ ] **Step 3: 运行内容测试并提交**

Run: `pixi run npm test -- tests/content.test.ts`

```bash
git add lib/content/word-seeds/level-07.ts lib/content/word-seeds/level-08.ts tests/content.test.ts
git commit -m "feat: 扩充第七八关到200词"
```

### Task 10: 制作第 9–10 关 50 词并替换 5 个非官方词

**Files:**
- Create: `lib/content/word-seeds/level-09.ts`
- Create: `lib/content/word-seeds/level-10.ts`
- Test: `tests/content.test.ts`

- [ ] **Step 1: 写替换红测并运行**

断言 `message / dangerous / surprised / worried / wonderful` 等可映射试点词保留，五个非官方词从正式 250 清除，并由 selection 中五个同层官方词替换。

Run: `pixi run npm test -- tests/content.test.ts`

Expected: FAIL，旧词仍存在或新两关未满 50 条。

- [ ] **Step 2: 写 50 条完整 seed**

情境以更抽象但仍可由儿童理解的 A2 名词、动词、形容词和副词为主。五个被替换的词可出现在非目标情境中，但不得作为 `WordEntry` 或官方覆盖计数。

- [ ] **Step 3: 运行 250 词全量内容测试**

Run: `pixi run npm test -- tests/content.test.ts tests/placement.test.ts tests/levels.test.ts`

Expected: 250 unique、每关 25、每关 5 个测评代表词、50 题无重复、所有来源 matched，全部 PASS。

- [ ] **Step 4: 提交**

```bash
git add lib/content/word-seeds/level-09.ts lib/content/word-seeds/level-10.ts tests/content.test.ts
git commit -m "feat: 完成250词十关内容"
```

### Task 11: 25 词关卡练习与挑战规则

**Files:**
- Modify: `tests/levels.test.ts`
- Modify: `lib/learning/levels.ts`
- Modify: `components/quiz/level-path.tsx`
- Modify: `components/quiz/bible-quiz.tsx`

- [ ] **Step 1: 写新规则红测**

断言普通练习一轮最多 10 题且优先未掌握词；25 个词全部至少有学习记录且其中至少 18 个（70% 向上取整）达到 mastery 2 才开放挑战；挑战固定 8 题；至少 7/8 通过。

```ts
assert.equal(CHALLENGE_WORD_COUNT(25), 8);
assert.equal(passedChallenge(7, 8), true);
assert.equal(passedChallenge(6, 8), false);
assert.equal(buildPracticeWordIds(level.wordIds, profile).length, 10);
```

- [ ] **Step 2: 运行红测**

Run: `pixi run npm test -- tests/levels.test.ts tests/ui.test.tsx`

Expected: FAIL，旧规则按 5 词计算或练习轮次与新要求不一致。

- [ ] **Step 3: 实现最小规则更新**

把比例计算改为基于实际 `wordIds.length`；挑战题数 `Math.ceil(total * 0.3)`；通过数 `Math.ceil(challengeTotal * 0.8)`；UI 文案不写死 5 词。

- [ ] **Step 4: 运行全量测试并提交**

Run: `pixi run npm test`

Expected: PASS。

```bash
git add lib/learning/levels.ts components/quiz/level-path.tsx components/quiz/bible-quiz.tsx tests/levels.test.ts tests/ui.test.tsx
git commit -m "feat: 适配25词关卡挑战规则"
```

### Task 12: 覆盖报告、开源比较与用户文档

**Files:**
- Create: `docs/audits/cambridge-a2-2025-coverage.md`
- Create: `docs/references/open-source-vocabulary-apps.md`
- Modify: `README.md`
- Modify: `docs/STATUS.md`
- Modify: `docs/superpowers/specs/2026-07-12-placement-resume-and-250-word-expansion-design.md`
- Modify: `docs/superpowers/plans/2026-07-12-placement-resume-and-250-word-expansion.md`

- [ ] **Step 1: 生成覆盖结果**

从 selection 和私有官方索引生成并记录：250/250 matched、0 unmatched、0 ambiguous、10×25、50 个测评代表词；列明 44 个 exact 保留、`listen → listen (to)`、5 个非官方试点词及其替换。不得宣称完整覆盖所有考试词汇。

- [ ] **Step 2: 记录开源项目实测边界**

写入 HSK Cards（MIT、轻量本地进度）、Spellie（PolyForm Noncommercial，只借鉴交互）、WordPecker（MIT、后端过重）、LibreLingo（AGPL、已归档）；记录已真实打开 HSK Cards 并翻卡、Spellie 切换难度。不得复制限制许可证代码或素材。

- [ ] **Step 3: 更新 README 与 STATUS**

明确：档案保存在当前浏览器 `localStorage`；3000 与 3001 不共享；清除站点数据会丢失；没有云同步；正式版本为 250 词/10 关/50 题；给出 pixi 启动、测试、官方审计和本地备份说明。

- [ ] **Step 4: 勾选计划并提交**

```bash
git add README.md docs data/derived/cambridge-a2-2025-audit.json
git commit -m "docs: 记录250词来源与验收边界"
```

### Task 13: 分支完成前机械验证与代码审查

**Files:**
- Modify if required by findings: only files already in scope

- [ ] **Step 1: 运行全部自动检查**

```bash
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
pixi run python -m unittest tests_py/test_extract_cambridge_a2.py -v
pixi run npm audit --audit-level=high
git diff --check
```

Expected: tests/lint/typecheck/build/Python/audit/diff 全部通过；任何失败先修复并重跑对应命令。

- [ ] **Step 2: 进行需求与质量双审查**

按 spec 逐条核对功能、250 覆盖、保存边界和许可证；独立代码审查重点检查 state migration、draft 双计分、错误恢复、内容重复义和关卡比例。

- [ ] **Step 3: 提交审查修复**

```bash
git add lib components tests tests_py tools data README.md docs
git commit -m "fix: 修正250词验收问题"
```

若无修复，不创建空提交。

### Task 14: 本地合并、3000 服务与真实浏览器验收

> 2026-07-13 实际记录：已在候选 `3001` 确认新构建的 10 × 25 词页面和前两题正确反馈；已合并到 `feature/ket-bible-mvp`（`900e7ce`）、重建/重启 `3000`、确认 HTTP 成功，并在真实浏览器完成第 1 题作答反馈与返回首页（未点“继续”，首页正确显示 `0 / 50`）。下列“3题后刷新”和完整长流程/iPad 项尚未作为真实浏览器事实完成，保留未勾选，避免以自动测试替代浏览器验收。

**Files:**
- Modify: `docs/STATUS.md`
- Modify: `README.md` only if runtime facts differ

- [ ] **Step 1: 在 3001 验收候选分支**

确认服务进程来自 `codex/ket-50-word-fast-slice`，HTTP 返回 200；真实浏览器创建档案、查看功能首页、开始测评、完成 3 题、返回、看到 3/50、刷新并继续第 4 题；再验证完成测评结果、进入关卡、普通练习、挑战、刷新保持和 iPad 视口无横向溢出。

- [ ] **Step 2: 依据 finishing-development-branch 流程本地合并**

在 canonical checkout 确认 `feature/ket-bible-mvp` 工作树干净且仍指向已知旧版，然后执行非破坏性本地 merge。用户已授权本轮 1–5 连续完成，但未授权 push 和 worktree 清理，因此只合并，不推送、不删除 worktree。

- [ ] **Step 3: 重建并重启 3000**

在 `feature/ket-bible-mvp` 运行 `pixi run npm run build`，重启正式本地服务；确认监听进程 cwd/命令来自 canonical checkout，`curl http://localhost:3000/` 返回 HTTP 200。

- [ ] **Step 4: 在 3000 重新做真实浏览器主流程**

不能复用 3001 的 localStorage 结论。在 3000 新建验收档案，重复：功能首页 → 开始测评 → 三题 → 返回 → 3/50 → 刷新 → 第 4 题；使用可控测试档案完成 50 题，验证推荐关卡、25 词关卡、10 题练习、8 题挑战、7/8 门槛和本机保存。切换到 iPad 视口确认返回按钮、4 个选项和关卡卡片可见且没有水平滚动。

- [ ] **Step 5: 更新最终状态并提交**

记录分支、merge commit、3000 HTTP 200、浏览器步骤与结果、自动检查新鲜输出、未 push/未清理边界。

```bash
git add README.md docs/STATUS.md docs/superpowers/plans/2026-07-12-placement-resume-and-250-word-expansion.md
git commit -m "docs: 记录250词正式验收结果"
```

最终交付链接前，再次确认 `http://localhost:3000/` 实际可打开；只把已实测的 3000 链接交给用户。

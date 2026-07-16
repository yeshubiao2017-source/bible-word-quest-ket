# Cambridge A2 完整课程 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在隔离的私有 Sites 候选分支中完成 1,722 个儿童可见单词卡、1,727 个官方源条目、49 关、5 个大等级和新版 50 题水平测试，并在全量审计和浏览器复验后统一发布 Version 3。

**Architecture:** 官方 PDF 先由现有 Python 提取器生成被 Git 忽略的完整 master，再由可重跑课程构建器保留前 250 词并为剩余 headword 分配稳定 card/question ID 和关卡。运行时把 1,727 个题目变体按 1,722 个 card ID 聚合，关卡与进度使用 card ID，实际题目使用 question ID；静态内容按关卡拆分，所有来源、内容、学习和 UI 契约在构建前机械验证。

**Tech Stack:** TypeScript 5、React 19、Next.js/vinext、Node.js test runner、Python 3.12、pdfplumber、pixi、Web Speech API、`localStorage`、OpenAI Sites。

---

## 文件结构

### 新建

- `tools/vocab/build_full_curriculum.py`：从 private master 和现有 250 词选择生成稳定的 1,727 行课程来源清单。
- `tests_py/test_build_full_curriculum.py`：验证分组、ID、容量、前 250 回归和确定性。
- `data/game/cambridge-a2-full-selection.json`：提交的 1,727 行源映射；重复 headword 共享 card ID、使用不同 question ID。
- `tests/full-curriculum.test.ts`：全量 1,727/1,722/49 关和来源反向连接审计。
- `lib/content/word-seeds/level-11.ts` 至 `level-49.ts`：按关卡保存完成审阅的原创教学内容。
- `lib/content/card-index.ts`：card ID、question ID、变体轮换和进度 ID 的纯逻辑。
- `lib/learning/bands.ts`：5 个大等级、关卡范围和容量规则。
- `tests/bands.test.ts`：大等级与 49 关边界测试。
- `docs/audits/cambridge-a2-2025-full-coverage.md`：最终来源和内容覆盖证据。
- `docs/handoffs/2026-07-16-sites-v3-full-curriculum.md`：精确提交、部署和浏览器复验记录。

### 修改

- `package.json`：加入 Python 来源测试和发布级全量审计脚本。
- `lib/content/selection.ts`：解析完整选择行和 card/question 双 ID。
- `lib/content/word-seeds/types.ts`：加入 card ID、question ID、`contextKind` 和 source stable ID。
- `lib/content/word-seeds/define.ts`：按每关目标 card 数装配变体，不再固定 25 行。
- `lib/content/word-seeds/index.ts`：显式装配 49 个关卡文件。
- `lib/content/words.ts`：生成题目变体、稳定四选项和 card 索引。
- `lib/content/levels.ts`：从完整选择生成 49 关和 band 元数据。
- `lib/content/validate.ts`：验证 49 关、可变容量、card/variant 和内容版权字段。
- `lib/learning/levels.ts`：保持 10 题练习和百分比挑战，接入 card→question 轮换。
- `lib/learning/session.ts`：回合保存 question ID，进度写入 card ID。
- `lib/learning/placement.ts`：50 题改为 5 个 band 各 10 题。
- `lib/learning/placement-flow.ts`：保存新版测评版本和 band 分数。
- `lib/learning/progress.ts`：支持 49 关、新版测评结果和旧结果标记。
- `lib/storage.ts`：迁移旧存档并保留档案、进度、皇冠。
- `components/quiz/level-path.tsx`：按大等级分组显示 49 关。
- `components/quiz/learning-home.tsx`：显示新版测评和大等级推荐。
- `components/quiz/placement-result.tsx`：展示 5 个 band 分数和推荐关卡。
- `components/quiz/bible-quiz.tsx`：使用 card/question 双 ID，不改变自动朗读交互。
- `tests/*.test.ts(x)`：更新所有固定 10 关、25 词、10 段分数的测试夹具。
- `docs/STATUS.md`：只在最终发布后记录 Version 3 事实。

## Task 1: 恢复完整官方来源并锁定发布级来源门

**Files:**
- Modify: `package.json`
- Test: `tests_py/test_extract_cambridge_a2.py`
- Local ignored input: `/tmp/bible-ket-research/a2-key-vocabulary-2025.pdf`
- Local ignored output: `data/derived/private/cambridge-a2-2025-entries.json`

- [ ] **Step 1: 运行现有提取器测试，记录当前 GREEN**

Run:

```bash
pixi run python -m unittest discover -s tests_py -p 'test_extract_cambridge_a2.py'
```

Expected: 全部测试通过。

- [ ] **Step 2: 验证只读 PDF 与 manifest 完全一致**

Run:

```bash
shasum -a 256 /tmp/bible-ket-research/a2-key-vocabulary-2025.pdf
```

Expected: `2abe174d067cd17ffa061cfc4bbbc0e5a55185ac696a5ef8ba49372c753a3ad6`。

- [ ] **Step 3: 生成被忽略的完整 master 并重新生成聚合 audit**

Run:

```bash
pixi run python tools/vocab/extract_cambridge_a2.py \
  --pdf /tmp/bible-ket-research/a2-key-vocabulary-2025.pdf \
  --private-output data/derived/private/cambridge-a2-2025-entries.json \
  --audit-output data/derived/cambridge-a2-2025-audit.json
```

Expected: 输出包含 `1727 entries, 1722 normalized headwords`，audit 无差异或只有确定性的重新格式化差异。

- [ ] **Step 4: 给 package scripts 加入发布级来源门**

在 `package.json` 增加：

```json
"test:vocab-source": "python -m unittest discover -s tests_py",
"test:full-source": "REQUIRE_SELECTION_SOURCE=1 tsx --test tests/selection.test.ts tests/full-curriculum.test.ts"
```

- [ ] **Step 5: 运行来源门并提交**

Run:

```bash
pixi run npm run test:vocab-source
git diff --check
```

Expected: Python 测试全部通过，差异检查通过。

Commit:

```bash
git add package.json
git commit -m "test: 锁定完整词表来源门"
```

## Task 2: 生成完整选择清单并证明 1,727→1,722→49

**Files:**
- Create: `tools/vocab/build_full_curriculum.py`
- Create: `tests_py/test_build_full_curriculum.py`
- Create: `data/game/cambridge-a2-full-selection.json`
- Create: `tests/full-curriculum.test.ts`
- Modify: `lib/content/selection.ts`

- [ ] **Step 1: 写失败的 Python 测试**

测试必须构造包含普通词和 `may::n`/`may::modal-v` 的小 master，并断言：

```python
self.assertEqual(len(rows), 3)
self.assertEqual(len({row["gameCardId"] for row in rows}), 2)
self.assertEqual(
    {row["gameQuestionId"] for row in rows if row["gameCardId"] == "a2-may"},
    {"a2-may-n", "a2-may-modal-v"},
)
self.assertEqual(rows, build_rows(master, existing_selection))
```

另加真实容量函数测试：

```python
self.assertEqual(level_card_capacities(), {
    **{level: 25 for level in range(1, 11)},
    **{level: 30 for level in range(11, 21)},
    **{level: 35 for level in range(21, 31)},
    **{level: 40 for level in range(31, 41)},
    **{level: 50 for level in range(41, 49)},
    49: 22,
})
```

- [ ] **Step 2: 运行 Python 测试确认 RED**

Run:

```bash
pixi run python -m unittest tests_py.test_build_full_curriculum
```

Expected: FAIL，模块或函数尚不存在。

- [ ] **Step 3: 实现确定性课程构建器**

公开接口固定为 `level_card_capacities() -> dict[int, int]`、`slugify_headword(headword: str) -> str`、`build_rows(master: dict, existing_selection: list[dict]) -> list[dict]` 和 `validate_rows(rows: list[dict], master: dict) -> None`。容量函数使用以下完整实现：

```python
def level_card_capacities() -> dict[int, int]:
    capacities = {level: 25 for level in range(1, 11)}
    capacities.update({level: 30 for level in range(11, 21)})
    capacities.update({level: 35 for level in range(21, 31)})
    capacities.update({level: 40 for level in range(31, 41)})
    capacities.update({level: 50 for level in range(41, 49)})
    capacities[49] = 22
    return capacities
```

每行精确包含：

```python
{
    "gameCardId": "a2-may",
    "gameQuestionId": "a2-may-modal-v",
    "headwordDisplay": "may",
    "spokenWord": "may",
    "acceptedSpellings": ["may"],
    "posRaw": "modal v",
    "sourceStableId": "may::modal-v",
    "sourcePage": 14,
    "levelId": 41,
    "bandId": 5,
    "placementRepresentative": False,
    "reviewStatus": "reviewed",
}
```

算法约束：前 250 行保留 `gameCardId`、`gameQuestionId`、headword、source stable ID、source page 和 level，旧 `placementRepresentative` 不沿用；剩余源条目按 normalized headword 分组；相同 headword 共享 card ID；question ID 用 POS/stable-ID 后缀消歧；先按官方 topic、entry type、词长和源顺序形成稳定难度 key，再按容量填充 11–49 关；最后在每个 band 的 card 中按稳定等距位置选择 10 个代表词，总计恰为 50，并按 level 和组内稳定顺序输出。

- [ ] **Step 4: 实现严格 TypeScript parser**

在 `lib/content/selection.ts` 将 `SelectionRow` 扩展为上述字段，限制 `levelId` 为 1–49、`bandId` 为 1–5，并拒绝多余 key、accessor、稀疏 `acceptedSpellings`、非 canonical string 和非法 card/question ID。

- [ ] **Step 5: 生成完整选择文件**

Run:

```bash
pixi run python tools/vocab/build_full_curriculum.py \
  --master data/derived/private/cambridge-a2-2025-entries.json \
  --existing data/game/cambridge-a2-250-selection.json \
  --output data/game/cambridge-a2-full-selection.json
```

Expected: `1727 source rows, 1722 cards, 49 levels`。

- [ ] **Step 6: 写并运行 TypeScript 全量失败测试，再接入完整选择**

`tests/full-curriculum.test.ts` 断言：

```ts
assert.equal(selection.length, 1727);
assert.equal(new Set(selection.map((row) => row.sourceStableId)).size, 1727);
assert.equal(new Set(selection.map((row) => row.gameQuestionId)).size, 1727);
assert.equal(new Set(selection.map((row) => row.gameCardId)).size, 1722);
assert.deepEqual(levelCardCounts, [
  ...Array(10).fill(25), ...Array(10).fill(30),
  ...Array(10).fill(35), ...Array(10).fill(40),
  ...Array(8).fill(50), 22,
]);
```

Run:

```bash
pixi run npm run test:full-source
```

Expected: PASS，并从 private master 证明每个 stable ID 恰好出现一次。

- [ ] **Step 7: 提交来源映射切片**

```bash
git add tools/vocab/build_full_curriculum.py tests_py/test_build_full_curriculum.py data/game/cambridge-a2-full-selection.json tests/full-curriculum.test.ts lib/content/selection.ts
git commit -m "feat: 建立完整 A2 课程来源映射"
```

## Task 3: 建立 card/question 变体模型和可变关卡装配

**Files:**
- Create: `lib/content/card-index.ts`
- Modify: `lib/content/word-seeds/types.ts`
- Modify: `lib/content/word-seeds/define.ts`
- Modify: `lib/content/words.ts`
- Modify: `lib/content/validate.ts`
- Test: `tests/content.test.ts`
- Test: `tests/word-seeds.test.ts`
- Test: `tests/full-curriculum.test.ts`

- [ ] **Step 1: 写变体轮换和内容 schema 的失败测试**

使用两个 `may` 变体和一个 `boat` 的合成夹具锁定模型；完整运行时计数等所有内容批次完成后再断言。核心断言：

```ts
assert.equal(cardIndex.byCardId.size, 2);
assert.equal(cardIndex.cardIdByQuestionId.size, 3);
assert.deepEqual(
  cardIndex.byCardId.get("a2-may")?.map(({ id }) => id),
  ["a2-may-n", "a2-may-modal-v"],
);
assert.equal(questionIdForCard(cardIndex, "a2-may", 0), "a2-may-n");
assert.equal(questionIdForCard(cardIndex, "a2-may", 1), "a2-may-modal-v");
assert.equal(questionIdForCard(cardIndex, "a2-may", 2), "a2-may-n");
```

内容校验必须拒绝缺失 `contextKind`、错误 stable ID、target 不在句中、gloss 不在句中以及 duplicate question ID。

- [ ] **Step 2: 运行测试确认 RED**

```bash
pixi run npm run test:content
pixi run npm exec -- tsx --test tests/word-seeds.test.ts tests/full-curriculum.test.ts
```

- [ ] **Step 3: 扩展 seed 类型**

`WordSeed` 和 `WordEntry` 使用：

```ts
type ContextKind = "bible-story" | "faith-life";
type WordSeed = Readonly<{
  id: string;
  cardId: string;
  word: string;
  partOfSpeech: string;
  sense: string;
  meaningZh: string;
  contextSentence: string;
  contextKind: ContextKind;
  storyId: string;
  reference: string;
  storyGlosses?: readonly StoryGlossSeed[];
  sourceStableId: string;
  coverageStatus: "matched";
}>;
```

前 250 个 seed 在装配时默认 `cardId === id`，并根据 reference 的 `· simplified` 标记迁移为 `bible-story`，不改原句。

- [ ] **Step 4: 实现 card 索引和轮换**

`lib/content/card-index.ts` 导出：

```ts
export function buildCardIndex(words: readonly WordEntry[]): CardIndex<WordEntry>;
export function questionIdForCard(index: CardIndex<WordEntry>, cardId: string, attempts: number): string;
export function progressIdForQuestion(index: CardIndex<WordEntry>, questionId: string): string;
```

索引按完整选择文件顺序冻结；`attempts % variants.length` 选择变体；未知 ID 抛稳定错误。

- [ ] **Step 5: 取消固定 25 的选项和 seed 逻辑**

`defineLevelSeeds(levelId, expectedCardCount, rows)` 按唯一 card ID 计数；`words.ts` 构建四选项时扫描同关卡后再扫描全目录，按 `meaningZh` 去重直到恰好 3 个干扰项，保持确定性。

- [ ] **Step 6: 运行测试并提交**

```bash
pixi run npm run test:content
pixi run npm exec -- tsx --test tests/word-seeds.test.ts tests/full-curriculum.test.ts
pixi run npm run typecheck
git diff --check
git add lib/content tests/content.test.ts tests/word-seeds.test.ts tests/full-curriculum.test.ts
git commit -m "feat: 支持单词卡多词义变体"
```

## Task 4: 完成大等级 2 内容（11–20 关，300 cards）

**Files:**
- Create: `lib/content/word-seeds/level-11.ts` through `level-20.ts`
- Modify: `lib/content/word-seeds/index.ts`
- Test: `tests/full-curriculum.test.ts`

- [ ] **Step 1: 写大等级 2 缺失内容的失败审计**

断言 11–20 每关恰好 30 个唯一 card ID、所有对应 source stable ID 均有 seed、所有 `reviewStatus` 为 `reviewed`。

- [ ] **Step 2: 按选择文件逐关创作内容**

每个 seed 行使用完整格式：

```ts
["a2-example", "a2-example", "example", "n", "a thing used to show the rule", "例子", "Our Bible class uses an example to explain kindness.", "faith-life", "class-life", "Faith-life context · original", []]
```

实际文件不得使用该示例代替真实词。每个真实 row 必须有准确中文词义、原创简化句、合法 context kind/reference；遇到超纲情境词时在最后一个数组字段提供 `storyGlosses`。

- [ ] **Step 3: 每完成一关运行局部审计**

```bash
pixi run npm exec -- tsx --test tests/word-seeds.test.ts tests/full-curriculum.test.ts
```

Expected: 已完成关卡不再报告缺失；未完成关卡继续 RED，直到 level 20 全部完成。

- [ ] **Step 4: 运行大等级 2 GREEN 并提交**

```bash
pixi run npm run test:content
pixi run npm run typecheck
git diff --check
git add lib/content/word-seeds tests/full-curriculum.test.ts
git commit -m "feat: 完成 A2 大等级二课程内容"
```

## Task 5: 完成大等级 3 内容（21–30 关，350 cards）

**Files:**
- Create: `lib/content/word-seeds/level-21.ts` through `level-30.ts`
- Modify: `lib/content/word-seeds/index.ts`
- Test: `tests/full-curriculum.test.ts`

- [ ] **Step 1: 将审计目标扩到 level 30 并确认 RED**

```bash
pixi run npm exec -- tsx --test tests/full-curriculum.test.ts
```

- [ ] **Step 2: 逐关创作 350 个 card 的全部题目变体**

遵循 Task 4 的完整字段和内容规则；现代出行、科技和服务词优先使用 `faith-life`，不得虚构圣经人物使用现代设备。

- [ ] **Step 3: 运行内容、来源和类型门**

```bash
pixi run npm run test:content
pixi run npm run test:full-source
pixi run npm run typecheck
git diff --check
```

- [ ] **Step 4: 提交**

```bash
git add lib/content/word-seeds tests/full-curriculum.test.ts
git commit -m "feat: 完成 A2 大等级三课程内容"
```

## Task 6: 完成大等级 4 内容（31–40 关，400 cards）

**Files:**
- Create: `lib/content/word-seeds/level-31.ts` through `level-40.ts`
- Modify: `lib/content/word-seeds/index.ts`
- Test: `tests/full-curriculum.test.ts`

- [ ] **Step 1: 将审计目标扩到 level 40 并确认 RED**

```bash
pixi run npm exec -- tsx --test tests/full-curriculum.test.ts
```

Expected: FAIL，明确列出 level 31–40 尚缺的 source stable IDs；不得把缺失内容降级成 skip。

- [ ] **Step 2: 逐关创作 400 个 card 的全部题目变体**

描述词和抽象词的句子必须让词义自然出现；不得只写“老师教了 X 这个词”作为通用占位句。

- [ ] **Step 3: 运行内容、来源、类型和差异门并修复全部失败**

```bash
pixi run npm run test:content
pixi run npm run test:full-source
pixi run npm run typecheck
git diff --check
```

Expected: 四项命令全部退出码 0。

- [ ] **Step 4: 提交**

```bash
git add lib/content/word-seeds tests/full-curriculum.test.ts
git commit -m "feat: 完成 A2 大等级四课程内容"
```

## Task 7: 完成大等级 5 内容（41–49 关，422 cards）

**Files:**
- Create: `lib/content/word-seeds/level-41.ts` through `level-49.ts`
- Modify: `lib/content/word-seeds/index.ts`
- Test: `tests/full-curriculum.test.ts`

- [ ] **Step 1: 将审计目标扩到全部 49 关并确认 RED**

```bash
pixi run npm exec -- tsx --test tests/full-curriculum.test.ts
```

Expected: FAIL，明确列出 level 41–49 尚缺的 source stable IDs；已经完成的 level 1–40 保持通过。

- [ ] **Step 2: 逐关创作 422 个 card 和全部重复 headword 变体**

对 `coat`、`it`、`may`、`miss`、`visit` 明确检查所有 stable ID 都有独立题目变体；同一 card 的不同变体必须使用能区分词义的中文答案和情境句。

- [ ] **Step 3: 运行完整内容审计**

```bash
pixi run npm run test:content
pixi run npm run test:full-source
pixi run npm exec -- tsx --test tests/word-seeds.test.ts tests/full-curriculum.test.ts
pixi run npm run typecheck
git diff --check
```

Expected: 1,727 questions、1,722 cards、49 levels 全部 GREEN，来源审计不得 SKIP。

- [ ] **Step 4: 提交**

```bash
git add lib/content/word-seeds tests/full-curriculum.test.ts
git commit -m "feat: 完成全部 Cambridge A2 课程内容"
```

## Task 8: 实现 5 个大等级、49 关练习和挑战

**Files:**
- Create: `lib/learning/bands.ts`
- Modify: `lib/content/levels.ts`
- Modify: `lib/content/validate.ts`
- Modify: `lib/learning/levels.ts`
- Modify: `lib/learning/session.ts`
- Test: `tests/bands.test.ts`
- Test: `tests/levels.test.ts`
- Test: `tests/session.test.ts`

- [ ] **Step 1: 写失败测试**

断言：

```ts
assert.equal(LEVELS.length, 49);
assert.deepEqual(BANDS.map(({ levelIds }) => levelIds.length), [10, 10, 10, 10, 9]);
assert.equal(practiceQuestionCount(50), 10);
assert.equal(challengeQuestionCount(30), 9);
assert.equal(challengeQuestionCount(35), 11);
assert.equal(challengeQuestionCount(40), 12);
assert.equal(challengeQuestionCount(50), 15);
assert.equal(challengeQuestionCount(22), 7);
assert.equal(requiredChallengeCorrect(15), 12);
```

多变体卡以 attempts 轮换 question ID，但 `recordAnswer` 更新 card ID 的四轨进度。

- [ ] **Step 2: 运行测试确认 RED**

```bash
pixi run npm exec -- tsx --test tests/bands.test.ts tests/levels.test.ts tests/session.test.ts
```

- [ ] **Step 3: 实现大等级和 49 关装配**

`BandDefinition` 固定为：

```ts
type BandDefinition = Readonly<{
  id: 1 | 2 | 3 | 4 | 5;
  title: string;
  levelIds: readonly number[];
}>;
```

`LEVELS` 从完整选择按唯一 card ID 建立；每个 level 的 `placementWordIds` 允许 0 个或多个，仅收录该关中被选为 band 代表词的 question ID。水平测试按 band 汇总这些 ID，并验证每个 band 恰为 10 个。

- [ ] **Step 4: 接入变体轮换并保持挑战百分比**

练习/挑战先按 card 进度选 card ID，再调用 `questionIdForCard(cardId, meaning.attempts)`。挑战开放仍按 card seen/mastered 计算，避免重复变体把总词数抬高。

- [ ] **Step 5: 运行测试并提交**

```bash
pixi run npm exec -- tsx --test tests/bands.test.ts tests/levels.test.ts tests/session.test.ts
pixi run npm run typecheck
git add lib/content lib/learning tests/bands.test.ts tests/levels.test.ts tests/session.test.ts
git commit -m "feat: 支持五个大等级和四十九关"
```

## Task 9: 把水平测试改为 5×10 分层测评

**Files:**
- Modify: `lib/learning/placement.ts`
- Modify: `lib/learning/placement-flow.ts`
- Modify: `lib/learning/progress.ts`
- Modify: `components/quiz/placement-result.tsx`
- Test: `tests/placement.test.ts`
- Test: `tests/placement-flow.test.ts`
- Test: `tests/progress.test.ts`
- Test: `tests/ui.test.tsx`

- [ ] **Step 1: 写新版 50 题失败测试**

`PlacementSession` 使用 `bandScores: readonly number[5]` 和 `version: 2`。断言每个 band 10 个唯一代表词、总计 50；第 `index` 题只可能增加 `Math.floor(index / 10)` 对应分数。

- [ ] **Step 2: 写推荐算法失败测试**

固定规则：从 band 1 起检查；若某 band 得分低于 8，推荐该 band 的起始关；若达到 8，则继续下一 band；全部达到 8 时推荐 level 41。band 内推荐关卡根据该 band 的 10 题得分分为起始、第 4、第 7 关三个锚点，且不得越过 band 末关。

- [ ] **Step 3: 实现新版 session、summary 和 flow**

```ts
type PlacementSummaryV2 = Readonly<{
  version: 2;
  totalScore: number;
  bandScores: readonly [number, number, number, number, number];
  recommendedBandId: 1 | 2 | 3 | 4 | 5;
  recommendedLevelId: number;
  completedAt: string;
}>;
```

代表词顺序写在完整选择文件中并保持稳定；刷新恢复继续用精确 ordered word set 判断兼容性。

- [ ] **Step 4: 更新结果 UI 和 50 题文案**

显示总分、5 个大等级分数、推荐大等级与起始关；不显示 49×5 或数百题。

- [ ] **Step 5: 运行测试并提交**

```bash
pixi run npm exec -- tsx --test tests/placement.test.ts tests/placement-flow.test.ts tests/progress.test.ts tests/ui.test.tsx
pixi run npm run typecheck
git add lib/learning components/quiz/placement-result.tsx tests
git commit -m "feat: 按五个大等级进行水平测试"
```

## Task 10: 迁移本机存档并保留现有学习进度

**Files:**
- Modify: `lib/storage.ts`
- Modify: `lib/learning/progress.ts`
- Test: `tests/storage.test.ts`
- Test: `tests/progress.test.ts`

- [ ] **Step 1: 写 v3→v4 迁移失败测试**

夹具包含一个旧测评结果、进行中的旧 50 题草稿、前 10 关皇冠和 `a2-boat` 四轨进度。加载后断言：档案、active ID、进度和皇冠保留；旧草稿清除；旧完成结果保存为 legacy；新字段默认安全值。

- [ ] **Step 2: 写 49 关边界失败测试**

`unlockedThrough` 接受 1–49；crowns 只接受唯一、已解锁、1–49 的 level ID；恶意 getter、稀疏数组、非 canonical string 仍安全拒绝。

- [ ] **Step 3: 实现 schema v4 和逐档案迁移**

保持 localStorage key `bible-vocabulary-state`。迁移不得修改输入对象；某个档案的测评字段损坏时只清除该测评字段，不能丢掉其他档案或全部进度。

- [ ] **Step 4: 运行存储和进度测试并提交**

```bash
pixi run npm exec -- tsx --test tests/storage.test.ts tests/progress.test.ts
pixi run npm run typecheck
git add lib/storage.ts lib/learning/progress.ts tests/storage.test.ts tests/progress.test.ts
git commit -m "feat: 迁移完整课程本机进度"
```

## Task 11: 实现分组地图并接入完整会话 UI

**Files:**
- Modify: `components/quiz/level-path.tsx`
- Modify: `components/quiz/learning-home.tsx`
- Modify: `components/quiz/bible-quiz.tsx`
- Modify: `app/globals.css`
- Test: `tests/ui.test.tsx`
- Test: `tests/question-autoread.test.ts`

- [ ] **Step 1: 写 5 个分组和 49 关失败 UI 测试**

服务端静态渲染断言 5 个 `data-band-id`、49 个 `data-level-id`、当前 band 展开、其他 band 可折叠；第 49 关显示 22 个词，level 41 显示 50 个词。

- [ ] **Step 2: 写变体与自动朗读回归测试**

回合题目从 question ID 取准确 context/meaning，但 presentation key 包含当前 question ID；快速切到同 card 的另一 variant 时旧语音被取消，不串题。保留 `boat` 的句子→`boat` 顺序和 `disciples：门徒`。

- [ ] **Step 3: 实现大等级分组地图**

使用原生 `<button>` 控制展开状态，保留触屏最小高度、locked/learning/challenge/crown 四状态和现有视觉语言。默认展开包含 `unlockedThrough` 的 band，已完成 band 可重新展开。

- [ ] **Step 4: 接入 card/question 双 ID**

`bible-quiz.tsx` 的 round 保存 question IDs，计分调用 card ID；返回、刷新和继续仍读取同一题，手动朗读取消自动序列。

- [ ] **Step 5: 运行 UI、语音和类型测试并提交**

```bash
pixi run npm run test:ui
pixi run npm exec -- tsx --test tests/question-autoread.test.ts tests/session.test.ts
pixi run npm run lint
pixi run npm run typecheck
git add components app/globals.css tests
git commit -m "feat: 展示完整课程大等级地图"
```

## Task 12: 完整机械质量门和覆盖文档

**Files:**
- Create: `docs/audits/cambridge-a2-2025-full-coverage.md`
- Modify: `docs/STATUS.md` only after deployment succeeds

- [ ] **Step 1: 运行发布级来源审计**

```bash
pixi run npm run test:vocab-source
pixi run npm run test:full-source
```

Expected: 不得 SKIP；1,727/1,722/49 全部通过。

- [ ] **Step 2: 运行完整质量门**

```bash
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
pixi run npm audit --audit-level=high
git diff --check
```

Expected: 全部退出码 0；`dist/server/index.js` 和 `dist/.openai/hosting.json` 存在；仅允许记录既有、非失败的 vinext 提示。

- [ ] **Step 3: 写覆盖报告**

报告必须记录：源 URL/version/SHA、1,727 stable IDs、1,722 card IDs、49 关容量表、5 个重复 headword、前 250 回归、内容校验、测试命令与精确结果。不得把跳过测试写成通过。

- [ ] **Step 4: 提交已验证源码和审计**

```bash
git add docs/audits/cambridge-a2-2025-full-coverage.md
git commit -m "test: 记录完整 A2 课程质量门"
```

## Task 13: 隔离本地真实浏览器验收

**Files:**
- No source changes unless a verified defect is found
- Verification log: `docs/handoffs/2026-07-16-sites-v3-full-curriculum.md`

- [ ] **Step 1: 在非 3000 端口启动生产预览**

```bash
pixi run npm run start -- --port 3005
```

Expected: `http://localhost:3005/` 返回 200；3000 服务进程和正式分支不变。

- [ ] **Step 2: 真实浏览器验证核心路径**

验证新建/切换档案、50 题开始/返回/刷新/完成、5 个大等级、49 关，以及 1/10/11/20/21/30/31/40/41/48/49 边界关卡。

- [ ] **Step 3: 验证内容和语音边界**

检查 `boat` 的句子→单词、`disciples：门徒`、四选项、即时反馈；再检查中后段普通词、多词表达和重复 headword 变体。快速切题、返回和刷新无重复/串题；语音不可用时只有非阻断提示。

- [ ] **Step 4: 验证 iPad 和控制台**

在 768×1024 与 1024×1366 下检查无横向溢出、按钮可触摸、地图可滚动；控制台无应用 error/warn。

- [ ] **Step 5: 发现缺陷时使用 systematic-debugging + TDD 修复并重跑 Task 12–13**

不得直接在浏览器验收记录中把未修复异常解释为通过。

## Task 14: 私有 Sites 发布、线上复验和冻结 handoff

**Files:**
- Create/complete: `docs/handoffs/2026-07-16-sites-v3-full-curriculum.md`
- Modify: `docs/STATUS.md`

- [ ] **Step 1: 记录并推送精确已验证源码提交**

推送 `codex/sites-private-test`，确认远端提交与本地 HEAD 相同；不 force push。

- [ ] **Step 2: 使用现有 `.openai/hosting.json` 保存并发布 Sites Version 3**

不得创建新的公开站点，不改变 owner-only 访问策略，不写入 token、D1 或 R2 儿童数据。

- [ ] **Step 3: 等待部署 `succeeded` 并核对精确提交**

部署失败时保留 Version 2 在线，不把失败版本标记为当前版本。

- [ ] **Step 4: 在线真实浏览器复验**

在 `https://bible-word-quest-ket.yeshubiao2017.chatgpt.site` 重做：档案、50 题恢复、5 大等级/49 关、`boat` gloss/即时反馈、一个 level 41+ 单词、快速切题/刷新、本机 `localStorage` 和控制台检查。

- [ ] **Step 5: 完成 STATUS 和 handoff**

记录源码提交、文档提交、Sites version、部署状态、私有策略、所有命令结果、浏览器事实、未观察到的语音限制和回退点。仅写真实证据。

- [ ] **Step 6: 最终重跑轻量门并提交文档**

```bash
git diff --check
git status --short
git add docs/STATUS.md docs/handoffs/2026-07-16-sites-v3-full-curriculum.md
git commit -m "docs: 记录 Sites Version 3 完整课程验证"
```

## 最终完成审计

逐项核对设计规格的每个完成条件，证据必须同时证明：

- 1,727 个官方源 stable ID 全部且仅消费一次；
- 1,722 个 card ID 和 49 关容量完全正确；
- 前 250 词、自动朗读、`disciples：门徒`、四选项和即时反馈没有回归；
- 5 个大等级、50 题测评、旧存档迁移、49 关挑战和最终皇冠已验证；
- Python、TypeScript、lint、typecheck、vinext build、依赖审计、diff check 全部通过；
- 本地和私有 Sites 真实浏览器均复验；
- Version 3 部署为 `succeeded` 且访问策略仍仅所有者；
- `feature/ket-bible-mvp` 和 localhost:3000 未修改。

任何一项缺少直接证据时，任务保持未完成。

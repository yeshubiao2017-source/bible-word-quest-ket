# Bible Word Quest 圣经故事情境覆盖审计

审计日期：2026-07-21  
审计基线：`sites-v8-stable` / `e1d93a8008a642cc465282311f6c08d3b622ce81`  
审计分支：`codex/bible-context-audit`  
范围：只读分析课程数据并生成候选清单；未修改稳定版课程、未发布。

## 1. 结论

当前圣经情境比例低，主要是数据生成流程造成的，不代表这些 A2 核心词普遍无法用于圣经故事。

- 运行时共有 1,727 个题目变体、1,722 张唯一词卡。
- 当前标记为 `bible-story` 的有 250 个题目变体（14.5%）；标记为 `faith-life` 的有 1,477 个（85.5%）。
- Level 1–10 几乎全部是圣经情境；Level 11–49 全部由生成器写成 `faith-life`。
- 在 1,477 个现有 `faith-life` 题目中，825 个目标词形能在公版 World English Bible（WEB）正文中找到。
- 其中 427 个目标词形也实际出现在 50 个 Open Bible Stories 的儿童化故事叙述中。这是最优先的故事改写候选池，但仍须人工核对词义和词性。
- 另有 111 个是可机械识别的高置信现代词下限，例如 `DVD`、`computer`、`motorway`、`video game`；这些应继续保留生活/信仰情境。
- 剩余 939 个需要逐词判断：很多词即使不在故事原文中，也能自然用于原创故事描述；但不能为了覆盖率虚构情节。

因此，可以明显增加圣经导向。推荐先处理 427 个 A 类候选，经人工词义对齐后预计第一轮可安全转换约 300–360 个题目变体，使整体圣经情境比例由 14.5% 提升到约 32%–35%。这是基于抽样的工作量估计，不是已完成数量或质量承诺。

## 2. 为什么现在只有少部分

### 2.1 生成器把 Level 11+ 固定为生活情境

`tools/vocab/build_word_seed_levels.py` 在生成每条 Level 11+ seed 时，无条件写入：

```text
contextKind = faith-life
storyId = faith-life-level-N
reference = Faith-life context · original
```

这一步没有先判断目标词能否自然映射到圣经故事。

### 2.2 后续人工修订只替换句子，没有同步分类元数据

`lib/content/words.ts` 的 Level 11–49 override 只覆盖 `contextSentence`。即使某句以后被改得具有信仰或故事色彩，`contextKind`、`storyId`、`reference` 仍保留生成器原值。

### 2.3 当前设计规范本来就允许原创圣经故事描述

项目规范要求：能自然对应时，用忠于事实的原创简化英文并附经文；现代词或不适合古代故事的词保留 `faith-life`。本次建议不是把词硬塞进经文，而是落实既有规则，并同步更新四个字段：

1. `contextSentence`
2. `contextKind`
3. `storyId`
4. `reference`

## 3. 分层审计结果

以下均按题目变体计数；同一词卡若有不同词义变体，会分别审计。

| Level | 总数 | 当前圣经 | A：故事文本出现 | B：人工故事描述复核 | C：高置信现代词 |
|---|---:|---:|---:|---:|---:|
| 1–10 | 251 | 250 | 0 | 1 | 0 |
| 11–20 | 301 | 0 | 49 | 232 | 20 |
| 21–30 | 351 | 0 | 64 | 222 | 65 |
| 31–40 | 402 | 0 | 196 | 197 | 9 |
| 41–49 | 422 | 0 | 118 | 287 | 17 |
| 合计 | 1,727 | 250 | 427 | 939 | 111 |

分类含义：

- A：目标词形出现在 50 个关键圣经故事的叙述文本中，优先人工核对并改写。
- B：未在故事叙述中直接命中，或只能在完整 WEB 经文中命中；可用原创描述，但必须逐词确认。
- C：高置信现代物品、制度、交通、媒体或运动词；当前数字是保守下限，不等于全部不能转换的词。

## 4. 人工抽样

从四个后续 Level 段的 A 类候选中等距抽取 40 条，每段 10 条：

- 34/40 可直接找到词义相符、事实可靠的故事落点。
- 5/40 是同形但不同词义或词性，例如 `block`（街区 vs. 挡住）、`nurse`（护士 vs. 哺乳）、`store`（商店 vs. 储存）、`case`（盒子 vs. 情况）、`building`（建筑物 vs. 建造）。
- 1/40 暴露词条自身对齐问题：`across` 的英文释义接近“到另一边”，但中文写为“交叉”；应先修正词义，再决定情境。

抽样说明：这是确定性等距抽样，用于发现误判模式，不是随机统计抽样。427 条不得直接批量改写，必须先做词义、词性、故事事实三重核对。

## 5. 推荐实施边界

若用户批准后续改写，建议按以下顺序进行：

1. 先处理 A 类 427 条，逐条确认目标词义与故事用法一致。
2. 每条使用原创 A1–A2 英文，不复制 WEB 或 Open Bible Stories 句子。
3. 同步更新 `contextSentence`、`contextKind`、`storyId`、`reference`，并增加字段一致性防回归测试。
4. 再从 B 类中选择能自然描述人物动作、地点、物品、情绪、时间和因果关系的词。
5. C 类及明显现代词继续使用儿童家庭、教会、社区或现代信仰生活情境。

禁止：让圣经人物使用电脑、汽车、现代学校制度等；为覆盖目标词虚构不存在的事件；把词在经文中“出现”当作当前 A2 词义已对齐。

## 6. 数据源与版权边界

- World English Bible（WEB）：Public Domain；本审计只记录目标词形是否出现、经文编号和计数。
- unfoldingWord Open Bible Stories v9：CC BY-SA 4.0；本审计只把它作为 50 个故事的词形和参考经文索引，不把其叙述文本写入课程或仓库。
- 最终课程情境必须是原创简化英文，并由经文参考支撑。

审计输入校验：

```text
WEB canonical verses: 31,098
WEB SHA-256: 5ffa2626f170a109a4a96afc90775c06f0821cb4ba81ed34e63663e085708d68
OBS v9 stories: 50
OBS archive SHA-256: acda700f26ece09fceec8205895b3fd966ad5880ae794bab9bdfbbfe0efbf54a
```

## 7. 产物与复跑

- 完整机器可读结果：`docs/audits/bible-context-candidate-audit.json`
- 管理员/人工审阅表：`docs/audits/bible-context-candidate-audit.tsv`
- 审计脚本：`tools/content/audit-bible-contexts.ts`

在依赖与两个审计源已准备好的情况下复跑：

```bash
pixi run npm exec tsx -- tools/content/audit-bible-contexts.ts \
  /private/tmp/bible-context-audit-eng-web.usfx.xml \
  /private/tmp/bible-context-audit-en-obs-v9/en_obs/content \
  docs/audits/bible-context-candidate-audit.json \
  docs/audits/bible-context-candidate-audit.tsv
```

机械验收：

```bash
jq -e '.summary.totalQuestions == 1727 and (.rows | length) == 1727' \
  docs/audits/bible-context-candidate-audit.json
jq -e '[.rows[].questionId] | unique | length == 1727' \
  docs/audits/bible-context-candidate-audit.json
jq -e '[.rows[].cardId] | unique | length == 1722' \
  docs/audits/bible-context-candidate-audit.json
git diff --check
```


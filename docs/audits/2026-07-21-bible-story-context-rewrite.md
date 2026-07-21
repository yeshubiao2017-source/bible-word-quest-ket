# Bible Word Quest｜A 类圣经故事情境改写（第一批）

日期：2026-07-21
改写分支：`codex/bible-story-context-rewrite`
基线：`sites-v8-stable` / `e1d93a8008a642cc465282311f6c08d3b622ce81`
状态：完整质量门通过，已保存并私有发布为 Sites Version 9，等待用户线上验收。

## 范围

本批只处理 2026-07-21 审计中标为 `A-story-language-candidate` 的题目：目标词形已出现在关键圣经故事的简化叙述中。每条改写均：

1. 使用原创 A1–A2 英文，而非复制圣经译文或 Open Bible Stories 文本；
2. 将 `contextSentence`、`contextKind`、`storyId` 与 `reference` 一起更新；
3. 让运行时标签显示“圣经情境”，并给出以 `· simplified` 结尾的经文范围；
4. 不更改选词来源、中文释义、关卡、测评题集、儿童档案或进度规则。

## 结果

| 范围 | A 类候选 | 本批改写 | 保守保留生活情境 |
|---|---:|---:|---:|
| Level 11–20 | 49 | 40 | 9 |
| Level 21–30 | 64 | 50 | 14 |
| Level 31–40 | 196 | 124 | 72 |
| Level 41–49 | 118 | 111 | 7 |
| 合计 | 427 | 325 | 102 |

运行时覆盖率：

| 指标 | 改写前 | 改写后 |
|---|---:|---:|
| `bible-story` 题目变体 | 250 / 1,727（14.5%） | 575 / 1,727（33.3%） |
| `faith-life` 题目变体 | 1,477 | 1,152 |
| 仅含圣经情境的词卡 | 249 / 1,722 | 574 / 1,722 |
| 仅含生活情境的词卡 | 1,472 / 1,722 | 1,147 / 1,722 |
| 混合词卡 | 1 | 1 |

## 保守排除原则

102 个 A 类词形命中没有被硬改。典型情形包括：

- 同形异义：`bank`（银行/河岸）、`course`（课程/`of course`）、`nurse`（护士/哺乳）、`store`（商店/储存）、`hit`（棒球击球）、`ruler`（尺子/统治者）。
- 现代或原始词义不相符：`follow`（社交媒体关注）、`drive`、`driver`、`rock`（摇滚乐）、`case`（收纳盒）。
- 低辨识度功能词：例如单独的冠词、代词或介词；本批不为了数字把它们改成形式上的故事句。
- 词典对齐问题：例如 `across` 的中文释义与英文释义不一致；该类词先保留，避免内容标签掩盖词义问题。

这些词仍保留已有原创生活/信仰情境，不表示无法在未来 B 类人工策划中使用。

## 实现与防回归

- 新建 `lib/content/bible-story-contexts/`，按 Level 段保存已审核覆盖项。
- `lib/content/words.ts` 只在存在审核覆盖项时才覆盖四个相关运行时字段；原始 curriculum seed 与选择来源保持不变。
- `tests/bible-story-contexts.test.ts` 机械断言：
  - 每条覆盖项均来自审计 A 类；
  - 目标词精确出现在句子中；
  - story ID、经文后缀和运行时 `contextKind` 一致；
  - 至少保留 300 条审核覆盖项；
  - Level 11+ 不会出现未经审核的 `bible-story` 标记。

## 验收结果

- `pixi run npm test`：99 / 99 passed。本次验收的私有 Cambridge 来源主文件只作为未提交的本机输入，不纳入 Git。
- `REQUIRE_SELECTION_SOURCE=1 pixi run npm run test:full-source`：13 / 13 passed；在同一私有来源主文件上完成强制反向核对。
- `pixi run npm run lint`、`pixi run npm run typecheck`、`pixi run npm run build`：均通过。build 只保留既有 vinext 路由分类与静态 chunk 体积提示。
- `pixi run python -m unittest discover -s tests_py -v`：44 项完成，无失败；6 项因官方 PDF fixture 在本机不可用跳过。
- `pixi run npm audit --audit-level=high`：0 vulnerabilities；`git diff --check`：通过。
- 改写后重新运行故事情境审计：`bible-story` 为 575、`faith-life` 为 1,152、总题目变体为 1,727，与本报告覆盖率一致。
- 本地管理员审阅：确认 49 关全部展开且答题不写入儿童档案；Level 21 的 `grow`、`plant` 和 Level 41 的 `broken` 均实际显示“圣经情境”、原创英文句和 `· simplified` 经文，答题与“继续”流程正常，浏览器无应用 error/warn。

## 私有发布

- 精确源码提交 `c23c8d4aae9075efa778d47bf068f9869679f675` 已保存为 Sites Version 9，并成功部署到 <https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。
- 保持现有 custom 私有访问策略：只允许所有者访问、没有任何群组；本轮没有修改访问权限。
- 线上已使用所有者会话打开“管理员审阅”，确认 49 关全部开放且审阅答题不会写入儿童档案。该页保留为用户验收入口。

## 可复跑验证

```text
pixi run npm test
REQUIRE_SELECTION_SOURCE=1 pixi run npm run test:full-source
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
pixi run python -m unittest discover -s tests_py -v
pixi run npm audit --audit-level=high
git diff --check
```

## 下一步

1. 由用户在私有站点的管理员审阅入口验收 Version 9。
2. 后续如继续提高覆盖率，再对 B 类 939 条建立独立的人工故事描述计划，不把它们与本批 A 类混合处理。

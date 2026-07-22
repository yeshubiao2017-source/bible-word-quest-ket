# 全课程来源元数据与词义一致性审计计划

日期：2026-07-22
源码分支：`codex/christian-context-pilot`
基线：Sites Version 11 / `6ae029f`

## 目标

对完整课程的 1,727 个题目变体做只读、可复跑的来源元数据审计，逐项联结：

- 私有 Cambridge 来源记录：`sourceStableId`、headword、`posRaw`、页码与原始行文本；
- 全课程选择记录：question/card ID、关卡和来源字段；
- 运行时题目：POS、English sense、中文义、情境句、`contextKind`、来源标签。

本批产出审计矩阵和候选清单；不改写词义、中文义、来源 ID、关卡、儿童进度或 Sites Version。

## 已确认的第一小批落地

用户已确认审计候选后，允许且仅允许以下内容修订：

- `a2-excuse`：情境句使用“原谅某人”的直接宾语；
- `a2-secretary`：保留政府教育部门负责人义，中文义为“教育部长；政府部门负责人”；
- `a2-thanks`：按 `exclam` 对齐为 `used to show appreciation / 谢谢；感谢`；
- `a2-unhappy`：保留 `unhappy::n`，以版本化来源字面 POS 例外记录教学 adjective 解释。

实现必须同步 stable-ID content override、运行时 seed/情境、审计状态与防回归测试；不得改动来源 master、selection、ID、关卡、测评、儿童进度或 Sites Version。

## 已确认的来源例外

官方 PDF（SHA-256 `2abe174d067cd17ffa061cfc4bbbc0e5a55185ac696a5ef8ba49372c753a3ad6`）第 22 页字面印作 `unhappy (n)`。运行时教学义为形容词“not happy or pleased / 不开心的”。因此 `unhappy::n` 在本批记录为“官方来源字面 POS 与教学语义冲突”，不是当前抽取错位；在用户确认来源政策前保留既有 stable ID。

## 第一批范围

1. 对 1,727 条做机械扫描：来源 master ↔ selection ↔ runtime 的一对一联结、ID/卡片/关卡不变量、POS 规范化、override 同步和情境元数据规则。
2. 输出 44 条优先人工候选：
   - `unhappy` 的已确认来源字面 POS 冲突；
   - 其余 31 条已修正 sense/中文义项目；
   - `secretary`、`thanks` 两条情境级 POS 复核；
   - `coat`、`it`、`may`、`miss`、`visit` 五张共享卡的 10 个来源变体。
3. 将完整逐题矩阵写入 Git 忽略的 `data/derived/private/`；提交的审计文档和 TSV 仅记录候选、汇总和判断，不复制完整官方词表。

## 验收标准

- 矩阵恰有 1,727 行，每条 question ID、source stable ID 均恰一次；card ID 为 1,722 个。
- 每条都可追溯到私有来源记录和运行时项目；结构性不一致必须使审计命令失败。
- 44 条候选均具有来源证据、运行时证据、影响范围、审计状态与下一步建议。
- `unhappy` 明确区分“来源字面 POS”与“教学/语义 POS”，不把未确认的来源修订伪装成已完成。
- 通过新增审计测试、完整应用测试、强制来源测试、Python 来源测试、lint、typecheck、build、难度运行时核对和 `git diff --check`。

## 后续边界

候选清单经用户确认后，才按小批量处理。任何实际来源 metadata 修订必须同时更新 selection、私有 master 生成链、运行时 seed、派生难度工件和防回归测试；每次发布都保存新的私有 Sites Version，不覆盖或删除 Version 10/11。

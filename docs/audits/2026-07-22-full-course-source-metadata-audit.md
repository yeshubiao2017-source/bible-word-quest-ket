# 全课程来源元数据与词义一致性审计

日期：2026-07-22
源码分支：`codex/christian-context-pilot`
基线：Sites Version 11 / 内容提交 `6ae029f`

## 范围与方法

初始阶段只审计；用户确认后，已按本报告的三条候选完成小批内容修订。`tools/vocab/audit_source_metadata.ts` 将 1,727 条私有 Cambridge 来源记录、全课程 selection 与运行时 `WORDS` 逐题联结，并检查：

- `sourceStableId`、question/card ID、headword、关卡、页码和 POS；
- 运行时 English sense、中文义、情境句、`contextKind` 与来源标签；
- 436 条 content override 与运行时的同步；
- 44 条优先人工项的来源与运行时证据。

完整逐题矩阵位于 Git 忽略的 `data/derived/private/2026-07-22-full-course-source-metadata-audit.json`。可提交的候选表为 `docs/audits/2026-07-22-full-course-source-metadata-candidates.tsv`，不复制完整官方词表。

## 官方 PDF 证据

- 重新下载并校验的官方 PDF SHA-256 为 `2abe174d067cd17ffa061cfc4bbbc0e5a55185ac696a5ef8ba49372c753a3ad6`，与 manifest 和私有 master 一致。
- 已渲染并人工检查 PDF 第 22 页。页面字面印作 `unhappy (n)`；私有 master 的 `sourceRowText` 也为同一记录。
- 但当前教学义为形容词 `not happy or pleased / 不开心的`。这确认 `unhappy::n` 是**官方来源字面 POS 与教学语义冲突**，不是本项目当前抽取错位。

## 机械扫描结果

| 检查 | 结果 |
| --- | --- |
| 私有来源记录 / selection / runtime | 1,727 / 1,727 / 1,727，逐题一对一通过 |
| unique question ID / source stable ID / card ID | 1,727 / 1,727 / 1,722，通过 |
| 来源页、headword、`posRaw` 反向联结 | 0 个不一致 |
| source stable POS 与来源 POS 规范化比较 | 0 个不一致；241 条仅为 `adj & adv` → `adj+adv`、`mv` → `modal-v`、`unc n` → `unc-n` 等表记差异 |
| 运行时 source/card/word/POS 联结 | 0 个不一致 |
| 运行时情境目标词与三类来源标签规则 | 0 个不一致 |
| 436 条 content override 的 sense / 中文义同步 | 0 个不一致 |
| PDF SHA-256 | 与 manifest 一致 |

命令：

```bash
pixi run npm run audit:source-metadata -- \
  --private-output data/derived/private/2026-07-22-full-course-source-metadata-audit.json \
  --candidate-output docs/audits/2026-07-22-full-course-source-metadata-candidates.tsv \
  --pdf /tmp/bible-ket-research/a2-key-vocabulary-2025.pdf
```

## 44 条人工优先项结论

| 范围 | 条数 | 结论 |
| --- | ---: | --- |
| `unhappy` | 1 | 用户已确认来源字面 POS 例外；保留 `unhappy::n`，教学 POS 按 adjective 解释。 |
| 已修正 sense / 中文义项目 | 31 | 30 条来源、词义、中文义和情境一致；已修订 `a2-excuse` 的句义。 |
| `secretary`、`thanks` | 2 | 用户已确认并完成词义/POS 表达对齐。 |
| 五张共享卡的 10 个变体 | 10 | 各变体可分别追溯到来源、词义与运行时情境；不需要来源 metadata、card ID 或关卡改动。 |

### 已确认并实施的小批内容修订

1. `a2-excuse`：情境句改为 `After Mia said sorry for her mistake, her friend chose to excuse her.`，使直接宾语为“人”，和 English sense、中文义“原谅”一致。
2. `a2-secretary`：保留政府教育部门负责人义与现有情境，中文义改为“教育部长；政府部门负责人”。
3. `a2-thanks`：保持 POS `exclam` 与现有引号情境，将 English sense 改为 `used to show appreciation`，中文义改为“谢谢；感谢”。

三项已同步写入 stable-ID content override、运行时 seed 与情境 override；未改动 `sourceStableId`、question/card ID、关卡、测评或儿童本机进度。除三项与 `unhappy` 的来源政策外，第一批其余 40 条确认无需改动。

## 后续边界

- 后续任何新候选仍须先确认，再在独立的小批提交中改动，并保持 `gameQuestionId`、`gameCardId`、关卡、测评和儿童本机进度语义稳定。
- `unhappy::n` 已固定为来源字面 POS 例外；不能把教学 POS 的 adjective 解释伪装为官方来源已修订。
- `npm audit --audit-level=high` 当前仍报告 6 个 high：`fast-uri` 可由常规 `npm audit fix` 处理；`sharp` 的路径需要 `npm audit fix --force`，会降级到 `next@14.2.35`。两者均继续独立跟踪，不与本审计或后续内容修订混合。
- 不会覆盖或删除 Sites Version 10/11；任何未来发布均创建新的私有 Version。

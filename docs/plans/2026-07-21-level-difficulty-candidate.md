# Level 1–49 难度排序候选计划

日期：2026-07-21
分支：`codex/difficulty-order-audit`
基线：Sites Version 9 / `69c4006`
状态：候选生成与机械检查完成；其结果已在独立运行时分支接入，未发布。

## 目标

在不修改运行时课程、不发布新版本的前提下，生成一份可复跑的 Level 1–49 难度排序候选和逐卡变化清单。词长是主要难度信号，同时保留少量现有关卡先验，避免只按字符数把短而多义的功能词全部判为最简单。

## 候选规则

每张学习卡按以下结构化信号计算 `difficultyScore`：

- 55%：目标词或表达式的英文字母数；12 个及以上字母封顶。
- 25%：多词表达与 phrasal verb 负担。
- 10%：同一卡片包含多个词义题的多义负担。
- 10%：Version 9 现有关卡位置，作为已人工审阅内容和熟悉度的保守先验。

分数只用于本轮排序候选，不写入 `WORDS`，也不改变测评、皇冠、解锁或儿童进度。并列时依次按原关卡、原课程顺序和稳定 `gameCardId` 排序，以保证结果可重复。

## 机械验收

1. 输入仍为 1,727 个题目变体、1,722 张唯一学习卡。
2. 候选仍为 49 关，并严格保持既有每关容量。
3. 所有 `gameCardId`、`gameQuestionId` 和来源映射完整保留，不新增、不丢失、不重复。
4. 候选的关卡中位 `difficultyScore` 单调不下降，相邻关中位字母数回落次数必须少于现状，且单次回落不超过 1 个字母。
5. 五个大等级的中位字母数不下降；Level 31–40 不再成为全课程明显的词长低谷。
6. 在 Version 9 基线中，生成器重复运行结果一致，`--check` 可验证提交的 JSON、TSV 和审计报告没有漂移。

## 实施后的边界

本文件和候选 JSON/TSV 固定记录 Version 9 的排序比较，不能在已重排的运行时工作树中重新运行 `build_difficulty_candidate.py --check`。运行时实施的唯一漂移检查是 `pixi run npm run verify:difficulty-runtime`；实施与进度兼容性见 `docs/plans/2026-07-21-level-difficulty-runtime.md`。

## 本轮不做

- 不覆盖 `data/game/cambridge-a2-full-selection.json` 或 `lib/content/word-seeds/`。
- 不改变 Version 9 私有站点。
- 不迁移儿童档案、皇冠和已解锁关卡。
- 不把本候选直接宣布为最终教学顺序；高位移动、多义功能词和 placement representatives 仍需人工验收。

## 开源参考边界

参考 [`rspeer/wordfreq`](https://github.com/rspeer/wordfreq) 的多来源 Zipf 频率思路，但本轮不引入其数据或依赖。原因是当前候选首先验证仓库内可重跑的结构信号；儿童熟悉度与发音不规则度需要另行确定数据来源和许可证后再纳入最终模型。

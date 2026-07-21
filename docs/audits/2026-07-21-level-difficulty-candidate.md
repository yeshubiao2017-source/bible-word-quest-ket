# Level 1–49 难度排序候选审计

日期：2026-07-21

状态：仅供审阅，未接入运行时，未发布

基线：Sites Version 9 / `69c4006`

## 结论

- 当前关卡与字母数的相关性为 `0.211`；候选提高到 `0.871`。
- 共保留 1722 张卡和 1727 个题目变体；1644 张卡改变关卡，78 张保持原关卡。
- 1201 张卡移动至少 5 关，917 张移动至少 10 关。这说明候选适合人工审阅，不能直接覆盖稳定课程。
- 候选按 55% 字母数、25% 多词/phrasal verb、10% 多义负担和 10% 原关卡先验计算。词长是最大单项信号，结构长度合计占 80%。
- 相邻关中位字母数回落由 14 处降到 6 处；候选残留回落均不超过 1 个字母，用于容纳多词表达、多义词及少量稳定性先验。

## 五个大等级对照

| 关卡段 | 现中位字母 | 候选中位字母 | 现平均字母 | 候选平均字母 | 现多词数 | 候选多词数 |
|---|---|---|---|---|---|---|
| 1–10 | 5.0 | 3.0 | 5.112 | 3.164 | 1 | 0 |
| 11–20 | 6.0 | 4.0 | 6.3433 | 4.2133 | 19 | 0 |
| 21–30 | 5.0 | 5.0 | 6.1057 | 5.0371 | 29 | 2 |
| 31–40 | 4.0 | 7.0 | 4.4925 | 6.6075 | 5 | 0 |
| 41–49 | 7.0 | 9.0 | 7.4976 | 9.0474 | 83 | 135 |

## 机械检查

- PASS：`questionCountIs1727`
- PASS：`cardCountIs1722`
- PASS：`allCardIdsPreserved`
- PASS：`allQuestionIdsPreserved`
- PASS：`allSourceStableIdsPreserved`
- PASS：`candidateScoreMediansNondecreasing`
- PASS：`candidateBandLetterMediansNondecreasing`
- PASS：`candidateHasFewerAdjacentLetterDrops`
- PASS：`candidateAdjacentLetterDropsAtMostOne`
- PASS：`candidateCapacitiesMatch`

## 最大移动样本（前 30）

| 词/表达 | 原关 | 候选关 | 变化 | 字母数 | 词数 | 分数 |
|---|---|---|---|---|---|---|
| a | 47 | 1 | -46 | 1 | 1 | 9.5833 |
| OK | 47 | 4 | -43 | 2 | 1 | 14.5833 |
| look after | 9 | 47 | 38 | 9 | 2 | 61.6667 |
| information | 9 | 46 | 37 | 11 | 1 | 51.6667 |
| granddaughter | 11 | 47 | 36 | 13 | 1 | 57.0833 |
| different | 7 | 42 | 35 | 9 | 1 | 41.25 |
| difficult | 7 | 42 | 35 | 9 | 1 | 41.25 |
| grandfather | 11 | 46 | 35 | 11 | 1 | 52.0833 |
| grandmother | 11 | 46 | 35 | 11 | 1 | 52.0833 |
| grandparent | 11 | 46 | 35 | 11 | 1 | 52.0833 |
| important | 7 | 42 | 35 | 9 | 1 | 41.25 |
| sitting room | 13 | 48 | 35 | 11 | 2 | 67.5 |
| daughter | 3 | 37 | 34 | 8 | 1 | 35.4167 |
| dining room | 13 | 47 | 34 | 10 | 2 | 62.5 |
| DVD player | 13 | 47 | 34 | 9 | 2 | 57.5 |
| interested | 10 | 44 | 34 | 10 | 1 | 46.875 |
| living room | 13 | 47 | 34 | 10 | 2 | 62.5 |
| refrigerator | 13 | 47 | 34 | 12 | 1 | 57.5 |
| understand | 10 | 44 | 34 | 10 | 1 | 46.875 |
| grandchild | 11 | 44 | 33 | 10 | 1 | 47.0833 |
| instructions | 14 | 47 | 33 | 12 | 1 | 57.7083 |
| beautiful | 10 | 42 | 32 | 9 | 1 | 41.875 |
| dangerous | 10 | 42 | 32 | 9 | 1 | 41.875 |
| examination | 14 | 46 | 32 | 11 | 1 | 52.7083 |
| remember | 6 | 38 | 32 | 8 | 1 | 36.0417 |
| surprised | 10 | 42 | 32 | 9 | 1 | 41.875 |
| wonderful | 10 | 42 | 32 | 9 | 1 | 41.875 |
| brother | 1 | 32 | 31 | 7 | 1 | 30.0 |
| by | 33 | 2 | -31 | 2 | 1 | 11.6667 |
| do | 33 | 2 | -31 | 2 | 1 | 11.6667 |

## 产物与复跑

- 完整候选：`data/derived/level-difficulty-candidate.json`
- 全量变化清单：`data/derived/level-difficulty-changes.tsv`
- 复跑：`pixi run python tools/vocab/build_difficulty_candidate.py`
- 防漂移：`pixi run python tools/vocab/build_difficulty_candidate.py --check`

## 风险与后续人工验收

1. 本候选没有引入外部儿童词频或发音数据库；原关卡的 10% 先验只是保守代理，不是实测熟悉度。
2. 多义的短功能词可能仍需人工上调；常见但较长的儿童词可能需要人工下调。
3. 重新分关会改变皇冠和解锁状态的教学含义。正式实施前必须先确定进度迁移方案，并在新的版本中发布，不能覆盖 Version 9。
4. 50 题 placement representatives 需要基于最终排序重新抽取并单独验收；本候选保留题目 ID，但不修改当前测评集合。

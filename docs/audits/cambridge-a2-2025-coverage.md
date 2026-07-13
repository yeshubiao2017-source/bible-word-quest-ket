# Cambridge A2 Key 2025｜250词覆盖审计

更新时间：2026-07-13

## 结论

本项目当前教学集包含 250 个不重复游戏词，全部逐项映射到 Cambridge A2 Key and A2 Key for Schools Vocabulary List（August 2025）的稳定条目 ID。结构为 10 关 × 每关 25 个学习词；每关 5 个固定测评代表词，共 50 题。

这是一份经人工选择的教学集，不是 Cambridge 官方考试词表的完整覆盖，也不应据此推断考试范围或难度保证。

## 来源与可重跑审计

- 官方准备页：<https://www.cambridgeenglish.org/exams-and-tests/qualifications/key/preparation/>
- 官方 PDF：<https://www.cambridgeenglish.org/Images/506886-a2-key-2020-vocabulary-list.pdf>
- 文件版本：August 2025，32 页；下载文件 SHA-256：`2abe174d067cd17ffa061cfc4bbbc0e5a55185ac696a5ef8ba49372c753a3ad6`
- 提取器：`tools/vocab/extract_cambridge_a2.py`；来源 manifest：`data/sources/cambridge-a2-2025.json`
- 可提交的聚合审计：`data/derived/cambridge-a2-2025-audit.json`；完整抽取结果仅在本机忽略目录保存，不提交 PDF 或完整词表。

官方 PDF 的字母表部分审计到 1,727 条条目（1,722 个规范化 headword 字符串）。主题索引部分有 1,141 项，其中 1,105 项可精确关联、18 项未关联、2 项歧义、16 项多重关联；这些是 PDF 内部主题索引的解析质量数据，不是本项目 250 词的覆盖率。

## 本项目选择结果

| 项目 | 结果 |
| --- | ---: |
| 游戏词 | 250 / 250 已映射 |
| 未映射游戏词 | 0 |
| 歧义游戏词 | 0 |
| 关卡 | 10 × 25 词 |
| 固定测评代表词 | 10 × 5 = 50 题 |
| 映射复核状态 | 250 / 250 `reviewed` |

游戏词与官方条目的逐项对应保存在 `data/game/cambridge-a2-250-selection.json`。运行 `pixi run npm run test:selection-source` 会要求本机存在被忽略的完整索引，并验证选择清单的映射；普通测试不会读取或提交该私有文件。

## 内容与版权边界

- 游戏中的英文情境句为忠于圣经故事的简化原创转述，不逐字复制某个有版权的圣经译本。
- 官方 PDF 可公开下载不等于可在仓库中再分发，因此仅提交来源、哈希、聚合审计和本项目实际使用的 250 条映射。
- 词义、语境与中文选项仍需持续进行儿童可理解性和圣经表述复核。

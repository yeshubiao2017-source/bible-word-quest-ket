# 测评返回、断点续测与 250 词扩充设计

**状态：** 250词候选实现与自动化检查已完成；待候选 `3001` 和正式 `3000` 的真实浏览器验收及本地合并。

**日期：** 2026-07-12

**适用分支：** `codex/ket-50-word-fast-slice`

## 1. 目标与范围

本轮把已经通过浏览器验证的 50 词、10 关快速切片升级为可正式接收的第一阶段版本：

1. 新档案创建后先进入功能首页，不再强制立即开始 50 题测评。
2. 测评页面提供“返回功能首页”，并在当前浏览器保存已经提交的测评进度。
3. 建立 Cambridge A2 Key 2025 官方词表的可复现提取和覆盖审计流程。
4. 将第一阶段内容扩充到 250 个不重复 KET/A2 候选词，保持 10 关、每关 25 词。
5. 完成本地合并、自动检查和真实浏览器验收，再交给用户测试。

本轮继续只做词义理解：英文目标词、原创简化圣经英文情境和 4 个中文选项。PET、听音辨义、拼读、完整拼写、账号和云同步不进入本轮。

## 2. 档案与本地保存

档案和学习数据继续保存在当前浏览器 origin 的 `localStorage` 中，存储键保持为 `bible-vocabulary-state`。数据只存在用户当前 Mac 的当前浏览器中：

- 不上传服务器；
- 不写入 Git；
- 不和其他设备或浏览器自动同步；
- 清除该网站的浏览器数据会删除档案和进度；
- `localhost:3000` 与 `localhost:3001` 是不同 origin，二者的档案不共享。

存储结构从 version 2 升级为 version 3。每个 `ChildProfile` 新增 `placementSession: PlacementSession | null`。version 1 和 version 2 存档必须无损迁移到 version 3。

## 3. 功能首页与返回行为

采用用户批准的方案 1。

### 3.1 新档案

创建档案后进入功能首页。首页展示：

- 50 题分层测评；
- 10 关词义闯关；
- 本机独立档案与进度；
- “开始 50 题入门测评”主按钮；
- 尚未完成测评时只预览关卡，不允许直接进入关卡答题。

### 3.2 测评返回与恢复

- 测评题页顶部显示“← 返回功能首页”。
- 点击“继续”后才把该题计入测评，并保存新的 `index` 和 `levelScores`。
- 当前已选或已检查但尚未点击“继续”的答案不保存；恢复后仍是同一道题，不重复计分。
- 返回首页后显示“继续测评 · 已完成 N / 50 题”。
- 刷新、关闭标签或切换档案后仍可继续。
- 每个儿童的未完成测评彼此独立。
- 第 50 题完成时原子地写入 `PlacementSummary` 并清除 draft。
- 重新测评中途退出时保留旧的已完成结果；新测评完成后才替换旧结果。

### 3.3 不兼容的旧 draft

250 词扩充会改变测评抽题集合。如果旧 draft 的 50 个 `wordIds` 与当前题库不一致，只重置该档案的未完成测评，不删除其档案、已掌握词或皇冠。

## 4. Cambridge 官方主词库

### 4.1 来源事实

- 官方准备页：<https://www.cambridgeenglish.org/exams-and-tests/qualifications/key/preparation/>
- 官方 PDF：<https://www.cambridgeenglish.org/Images/506886-a2-key-2020-vocabulary-list.pdf>
- PDF 标题版本：`A2 Key and A2 Key for Schools Vocabulary List, August 2025`
- 页数：32 页；第 4–23 页为双栏 alphabetical list，第 24 页为 Word sets，第 25–32 页为 25 个 Topic Lists。
- 本轮下载文件 SHA-256：`2abe174d067cd17ffa061cfc4bbbc0e5a55185ac696a5ef8ba49372c753a3ad6`

官方说明该清单不是考试可能出现词汇的穷尽列表，因此产品只能说“基于 Cambridge A2 Key 2025 官方词表”，不得说“覆盖考试中的所有 KET 词汇”。

### 4.2 提取与版权边界

官方 PDF 只作为只读来源放在忽略提交的 `data/raw/`。仓库提交：

- 来源 manifest、URL、版本和 SHA-256；
- 可重跑的坐标提取脚本；
- 结构化审计摘要；
- 本项目实际使用的 250 个词条映射。

不把官方 PDF 本体提交到 Git，也不在 README 重印整份官方词表。

探索性坐标解析得到 1,727 个 alphabetical entry rows、1,722 个大小写归一后的 headword 字符串。`coat`、`it`、`may`、`miss`、`visit` 均存在不同词性或用法的重复条目，因此 stable ID 不能只使用 headword。

### 4.3 主词库字段

每个官方条目至少记录：

- `stableId`
- `headwordDisplay`
- `headwordNormalized`
- `posRaw`
- `posCodes`
- `entryType`
- `regionalVariant`
- `exampleTexts`
- `senseNote`
- `topics`
- `is2025Addition`
- `additionScope`
- `sourcePage`
- `sourceRowText`
- `sourceVersion`
- `sourceSha256`
- `reviewStatus`
- `gameWordId`

stable ID 由 normalized headword、词性和必要的 sense/variant index 组成，不依赖数组位置。

### 4.4 提取验收

- 双栏必须按页面坐标分别读取，例句 `•` 不得识别成词条。
- 固定回归项覆盖 `message (n, v)`、`metre/meter`、`mobile (phone)`、`yog(h)urt` 和 phrasal verbs。
- 报告 entry rows、normalized headwords、重复 headword、topic matched/unmatched/ambiguous/multi-mapped。
- 异常项全部进入人工复核清单。

## 5. 第一阶段 250 词

### 5.1 选择与分层

- 总计恰好 250 个不重复游戏词条。
- 10 关，每关 25 个词。
- 当前 50 个试点词中，44 个可直接匹配官方 alphabetical list，`listen` 映射到官方条目 `listen (to)`；保留这 45 个可审计词。
- `promise`、`protect`、`forgive`、`truth`、`calm` 未在 2025 官方 alphabetical list 中找到，本轮以 5 个同层官方词替换；它们不得继续计入“官方 250 词”。
- 在上述 45 个词基础上新增 205 个官方词，最终 250 个游戏词全部具有唯一官方来源映射。
- 按常用度、词形复杂度、抽象程度和儿童情境可表达性递增。
- 同一 surface form 的不同 sense 只有在中文意义和情境可清楚区分时才分别收录。
- PET/B1 词不计入 250 个 KET/A2 词。

### 5.2 游戏字段

每个游戏词条记录：

- `id`
- `word`
- `partOfSpeech`
- `sense`
- `meaningZh`
- `choicesZh`（1 个正确答案和 3 个同层级干扰项）
- `difficultyRank`
- `levelId`
- `contextSentence`
- `storyId`
- `reference`
- `storyGlosses`
- `sourceVersion`
- `sourceStableId`
- `coverageStatus`

内容校验保证 4 个选项互不重复、目标词出现在情境、官方映射唯一、关卡引用有效。

### 5.3 内容制作

新增 200 词按每批 50 词拆分。每批先通过结构校验，再人工抽查：

- 中文释义与指定词性/sense 一致；
- 干扰项属于相近难度但不会形成第二正确答案；
- 圣经情境是原创简化转述，不逐字复制受版权保护的现代译本；
- 情境忠于故事，并确实帮助理解目标词；
- 超纲但必要的词只在答题后提供中文 gloss。

## 6. 50 题测评与关卡规则

250 词版仍固定 50 题，每关选择 5 个代表词。代表词 ID 显式记录，不在运行时随机从 25 词中任意抽取，以保证可审计和可重复。

既有推荐规则、两次答对掌握、70% 挑战门槛、30% 挑战题数和 80% 通过规则保持不变。每关从 5 词扩充到 25 词后：

- 普通练习每轮最多 10 题；
- 所有词至少出现一次且掌握率达到 70% 才开放挑战；
- 最终挑战 `ceil(25 × 30%) = 8` 题；
- 至少答对 7 题才达到 80% 向上取整的通过要求。

## 7. 开源项目借鉴边界

| 项目 | 许可证 | 借鉴范围 | 不采用内容 |
|---|---|---|---|
| [HSK Cards](https://github.com/tnm/hsk) | MIT | 专注模式、本地掌握状态、触屏与键盘操作 | 不复制其中文词库 |
| [Spellie](https://github.com/canadianveggie/spellie) | PolyForm Noncommercial 1.0 | 儿童字体、难度切换、提示与奖励思路 | 不复制代码、名称、logo 或素材 |
| [WordPecker](https://github.com/baturyilmaz/wordpecker-app) | MIT | Know/Don't Know、渐进揭示、情境词汇详情 | 不引入 MongoDB、OpenAI、ElevenLabs 等重型后端 |
| [LibreLingo](https://github.com/kantord/LibreLingo) | AGPL-3.0 | 内容/程序分离和课程路径概念 | 不合并 AGPL 代码；仓库已归档 |

外部项目只在独立实验目录或官方 demo 中比较，不安装进本项目依赖树。本轮只实现与已批准范围直接相关的轻量交互。

## 8. Git 与交付路径

1. 所有实现继续在 `codex/ket-50-word-fast-slice` 完成并逐批提交。
2. 自动检查和 `localhost:3001` 浏览器验收通过后，本地合并到 `feature/ket-bible-mvp`。
3. 不推送远端，不删除 worktree。
4. 合并后重新构建并重启正式 `localhost:3000` 服务。
5. 在 `3000` 重新完成真实浏览器主流程和 iPad 验收；不能把 `3001` 历史结果代替正式验收。

## 9. 完成标准

- 新档案先看到功能首页。
- 测评可返回、继续，并在刷新后恢复正确题号与分数。
- v1/v2 存档迁移到 v3 后档案、掌握度和皇冠不丢失。
- 官方来源 manifest、提取脚本和覆盖报告可重跑。
- 10 关合计 250 个唯一 A2/KET 游戏词条，每关 25 个。
- 50 题测评仍为每关 5 题且无重复。
- 全量测试、lint、typecheck、build、依赖审计和 `git diff --check` 通过。
- `localhost:3000` 在真实浏览器完成档案、返回、断点续测、测评结果、普通练习、挑战、刷新恢复和 iPad 布局验证。
- README、STATUS、覆盖报告和开源参考比较与最终代码一致。

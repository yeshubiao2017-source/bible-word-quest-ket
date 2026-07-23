# 80 题分段词汇测评本地候选交接

日期：2026-07-23
状态：本地实现、机械验证和真实浏览器验收完成；未提交、未推送、未发布

## 1. Source of truth 与冻结边界

- 活跃源码：`/private/tmp/bible-ket-christian-context-pilot`
- 分支：`codex/christian-context-pilot`
- 本轮起点 HEAD：`b9e8c340aab982511b0a9b2a03a46fd7301f3bc2`
- 当前公开站点：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>
- 当前公开版本仍是 Sites Version 18，对应实际内容提交 `2aae44279cfd479b9fb720bd227c0674c1198cb8`。
- 本轮没有修改 D1 schema、访问策略或公开部署；Sites Version 10–18 均未覆盖、未删除。

## 2. 已实现范围

- 固定 80 题，拆为 4 组 × 20 题；五个难度带依次为 12、12、16、20、20 题，每组依次包含 3、3、4、5、5 题。
- 原有 50 个代表题全部保留；五带按当前课程难度顺序确定性补充 2、2、6、10、10 张不同学习卡。
- 同一难度带按课程顺序首尾配对并分散到四组；两组 12 题带和两组 20 题带反向分配中间项，使四组的带内难度位置总和一致。
- placement version 5 session 保存 80 个有序 question ID、当前题号、五段分数和四组分数；第 20、40、60 题后进入休息页。
- 五带分别以 `10/12`、`10/12`、`13/16`、`16/20`、`16/20` 为本次掌握线；结果同时显示总分、百分比、五段状态、四组成绩、连续掌握等级和推荐起始关。
- 后 40 题比前 40 题少 8 分或以上时标记“可能受疲劳影响”，并明确当前推荐关卡不是能力上限。
- 旧 50 题未完成 session 与当前加权集合不兼容时只清除 draft。未发布的五带等量 80 题 version 4 result／session 作为已替代候选清除；其中已转存的旧 50 题历史结果继续保留。档案、课程进度、皇冠和解锁状态不回退。
- 旧 50 题完成结果在新 80 题完成前继续有效；完成新测评后转存到 `priorPlacement`，不与 80 题分数合并。
- 测评答案只有点击“下一题”后才与 session 分数一起保存并进入云端事件队列。
- 云端同步沿用现有 endpoint 和 D1 表，客户端按每批最多 100 条事件顺序上传。
- 云端入口允许本地 Worker `env` 或 `DB` binding 缺失，并统一返回 `503 CLOUD_STORAGE_UNAVAILABLE`；不改变有 D1 时的同步、恢复、导出或排行榜行为。

## 3. 儿童完成时长与解释边界

- 设计估计：每组约 6–9 分钟，净作答约 24–36 分钟；含三次建议休息通常约 30–45 分钟。
- 该估计尚未用真实儿童样本计时校准。阅读速度、自动朗读使用和当天状态可能显著改变时长，因此产品允许跨时段暂停恢复。
- 本结果是“在课程英文情境和中文选项支持下的接受性词义表现”，不是标准化英语能力证书，也不代表口语、拼写或独立阅读能力。
- 当前难度来自课程排序，尚未用真实儿童样本校准；需要在积累足够匿名作答数据后另行分析题目正确率与区分度。

## 4. 已完成验证

以下命令均在活跃源码 checkout 中通过：

```bash
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
WRANGLER_LOG=none pixi run npm run build
pixi run npm run verify:difficulty-runtime
pixi run npm run audit:source-metadata
pixi run npm run test:selection-source
pixi run npm run test:full-source
pixi run python -m unittest tests_py/test_extract_cambridge_a2.py -v
git diff --check
```

结果：

- 应用测试：124 / 124
- UI 测试：10 / 10
- 云端测试：9 / 9
- selection source：6 / 6
- full source：13 / 13
- Python 来源测试：27 / 27
- lint、typecheck、production build、难度运行时核对和元数据审计均通过
- 来源元数据审计：1,727 个运行时题目、1,722 张学习卡、0 个机械问题
- 隔离的本地 production preview 已从新档案完整走完 80 题：未提交答案返回、恢复第 1 题、提交后刷新恢复、第 20／40／60 题休息页、休息页暂停恢复、最终五段／四组结果、刷新后的结果持久化和重新测评均通过。
- 375×667 与 768×1024 均检查题目页、休息页和结果页；没有横向溢出，浏览器控制台没有应用 error/warn。
- 旧 50 题历史结果的迁移、独立保留和 UI 提示由 storage／progress／UI 自动测试覆盖；本地浏览器没有现成旧档案，且无 D1 binding 时不能通过家长恢复入口安全构造旧云端档案，因此没有把这项机械证据误写成真实浏览器事实。

## 5. 验收结论与发布前边界

1. 80 题本机功能、交互和响应式布局通过开发验收，没有发现本次功能的阻断缺陷。
2. 本地 `vinext start` 不注入 Sites D1 binding。修复后，`GET /api/cloud/leaderboard` 稳定返回 `503 CLOUD_STORAGE_UNAVAILABLE`，首页仍返回 200，前端按设计显示离线提示并把记录保存在本机，服务日志不再出现 `env.DB` TypeError。发布后仍必须在真实 Sites 环境复验同步、恢复和排行榜。
3. 下一门禁仅是用户决定是否提交、推送、保存独立 Sites Version 并部署。若发布，必须使用精确推送提交保存新版本，并保留 Version 10–18。

## 6. 关键文件

- 设计与验收：`docs/plans/2026-07-23-80-question-placement.md`
- 抽题、session、评分：`lib/learning/placement.ts`
- 旧结果与本机迁移：`lib/learning/progress.ts`、`lib/storage.ts`
- 分段流程：`lib/learning/placement-flow.ts`、`components/quiz/bible-quiz.tsx`
- 休息页与结果页：`components/quiz/placement-break.tsx`、`components/quiz/placement-result.tsx`
- 云端分批同步：`lib/cloud/client.ts`、`lib/cloud/protocol.ts`、`lib/cloud/server.ts`
- 回归测试：`tests/placement.test.ts`、`tests/placement-flow.test.ts`、`tests/progress.test.ts`、`tests/storage.test.ts`、`tests/cloud.test.ts`、`tests/ui.test.tsx`

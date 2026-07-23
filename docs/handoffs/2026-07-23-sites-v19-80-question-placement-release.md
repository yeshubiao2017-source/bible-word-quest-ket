# Sites Version 19｜80 题分段词汇测评发布交接

日期：2026-07-23
状态：已公开发布并完成生产环境验收

## 1. 发布事实

- 活跃源码：`/private/tmp/bible-ket-christian-context-pilot`
- 分支：`codex/christian-context-pilot`
- 精确内容提交：`c4108a417027a36f2a5b2614e914b4d9146d03c9`
- Sites Version：19
- 公开地址：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>
- 部署状态：`succeeded`
- 访问模式继续为 `public`。
- 没有修改 D1 schema、D1 migration 或访问策略。
- Sites Version 10–18 均完整保留，未覆盖、未删除。

## 2. 发布内容

- 固定 80 题，拆为 4 组 × 20 题；五个难度带依次为 12、12、16、20、20 题，每组依次包含 3、3、4、5、5 题。
- 较难的第 4–5 带合计 40 题，占总题量 50%；原 50 个代表题全部保留。
- 第 20、40、60 题后进入休息页，可返回关卡地图并从保存边界恢复。
- 结果页显示总分、百分比、五段成绩、四组表现、连续掌握等级、推荐起始关和疲劳提示。
- 旧 50 题完成结果独立保留；旧 draft、档案、词卡进度、皇冠和解锁状态按实施计划兼容。
- 测评答案只有点击“下一题”后才与分数一起保存并进入云端事件队列；离线累计事件按每批最多 100 条同步。
- 本地 preview 缺少 D1 binding 时，云端路由稳定返回 `503 CLOUD_STORAGE_UNAVAILABLE`，前端继续离线保存，服务端不再出现 `env.DB` TypeError。

## 3. 发布前质量门

- 应用测试：124 / 124
- UI 测试：10 / 10
- 云端测试：9 / 9
- selection source：6 / 6
- full source：13 / 13
- Python 来源测试：27 / 27
- lint、typecheck、production build、难度运行时核对、全课程来源元数据审计和 `git diff --check` 均通过。
- 来源元数据审计：1,727 个运行时题目、1,722 张学习卡、0 个机械问题。
- 本地 production preview 已完整走完 80 题，并验证未提交答案、刷新恢复、三次休息页、暂停恢复、最终结果持久化和重新测评。
- 375×667 与 768×1024 的题目页、休息页和结果页均无横向溢出，浏览器控制台无应用 error/warn。

## 4. 生产环境验收

- 首页真实显示“可选 80 题分层测评”和 5 个大等级、49 关。
- 使用既有 `线上验收` 档案触发同步，家长工具显示“已保存到本机和云端”。
- 使用该档案自己的家长恢复码成功恢复同一档案；恢复码未写入 Git、发布文档或最终交接。
- 匿名排行榜显示预期空榜；公开 API 返回 `200`、`content-type: application/json` 和 `{"entries":[]}`。
- Worker 日志确认以下生产请求均为 `200`、`outcome: ok`：
  - `POST /api/cloud/sync`
  - `POST /api/cloud/recover`
  - `GET /api/cloud/leaderboard`
- 站点自身控制台 0 error/warn；浏览器扩展自身的非站点 warning 不计为应用错误。
- 验收结束后已把浏览器活动档案还原为发布前的 `du`。

## 5. 解释边界与后续

- 80 题预计每组约 6–9 分钟，净作答约 24–36 分钟；含三次建议休息通常约 30–45 分钟。该估计尚未用真实儿童样本计时校准。
- 结果只描述课程情境和中文选项支持下的接受性词义表现，不是标准化英语证书。
- 当前难度带来自课程排序，不是 IRT 校准。积累足够匿名作答数据后，再另立题目正确率、区分度和选项表现审计。
- 本版本不实现自适应测试，也不改变排行榜隐私 allowlist、恢复码隔离或答题导出规则。

## 6. 关键文件

- 实施与评分定义：`docs/plans/2026-07-23-80-question-placement.md`
- 本地候选历史交接：`docs/handoffs/2026-07-23-80-question-placement-local-candidate.md`
- 抽题、session、评分：`lib/learning/placement.ts`
- 迁移与进度：`lib/learning/progress.ts`、`lib/storage.ts`
- 分段流程与结果页：`lib/learning/placement-flow.ts`、`components/quiz/placement-break.tsx`、`components/quiz/placement-result.tsx`
- 云端同步与缺失 binding 降级：`lib/cloud/client.ts`、`lib/cloud/protocol.ts`、`lib/cloud/server.ts`

# Sites Version 20 与 Cloudflare Workers｜档案永久删除发布交接

日期：2026-07-23
状态：已双环境公开发布并完成生产验收

## 1. 发布事实

- 活跃源码：`/private/tmp/bible-ket-christian-context-pilot`
- 分支：`codex/christian-context-pilot`
- 精确内容提交：`225a8380b71d6f90a8051cfd45b94afc9bbc3e14`
- Sites Version：20
- Sites 地址：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>
- Cloudflare Worker：`bible-word-quest-ket`
- Cloudflare Workers 地址：<https://bible-word-quest-ket.yeshubiao2017.workers.dev>
- Cloudflare Worker Version ID：`54a95977-40bb-441e-ba90-552c8ba18d2a`
- 两个地址均已真实打开；Sites 与 Workers 均为公开访问。
- Sites Version 10–19 均完整保留，未覆盖、未删除。

## 2. 实现内容与安全边界

- “账号”在当前应用中实际是本机优先的儿童学习档案，不是邮箱登录账号。
- 家长工具允许永久删除当前档案；按钮只有在准确输入当前档案名后才启用。
- 客户端先阻止新同步并等待既有同步队列，再以精确 `profileId` 和该档案恢复码调用 `POST /api/cloud/delete`。
- 服务端验证恢复码摘要后，在同一 D1 batch 中删除该档案的 `answer_events` 与 `cloud_profiles`；错误恢复码返回 `403`，重复删除幂等成功。
- 云端成功后才删除本机档案、恢复码和待同步事件。云端不可用时提示重试，不会只删本机副本。
- UI 提醒：其他设备若仍保存同一档案，也要分别删除，避免再次同步上传。
- 没有 D1 schema 变化，也没有新增账户、公开档案列表、昵称查询、通用数据库接口或管理员批量删除能力。

## 3. 两个托管环境的关系

- Sites 继续使用 `.openai/hosting.json` 的逻辑 `DB` binding 和原有 Sites D1。
- 直接 Cloudflare 发布使用 `wrangler.cloudflare.jsonc`、Workers + Static Assets 和独立 D1 `bible-word-quest-ket-db`。
- 独立 D1 已应用 `0000_heavy_magneto.sql` 与 `0001_anonymous_leaderboard.sql`，最终显示无待应用 migration。
- 两个地址是不同浏览器 origin，`localStorage` 不互通；两个 D1 也不互通。本轮没有迁移或复制 Sites 档案。

## 4. 生产环境验收

### Sites Version 20

- 现有 `du` 档案显示云端状态为“已保存到本机和云端”。
- 准确输入 `du` 后删除按钮启用；执行后页面显示本机与云端永久删除成功，档案卡消失。
- 生产 Worker 日志确认 `POST /api/cloud/delete` 返回 `200`、`outcome: ok`。
- 既有 `线上验收` 档案继续存在并成为活动档案。

### Cloudflare Workers

- 新地址首次路由传播后可正常打开首页。
- 创建临时 `Cloud QA 0723` 档案后，家长工具显示“已保存到本机和云端”。
- 使用该临时档案自己的恢复码成功恢复；恢复码未写入 Git 或本交接。
- 匿名排行榜返回预期空榜。
- 永久删除临时档案后，再用原恢复码恢复会显示“没有找到这个云端档案”。
- 临时档案已清理；远端只读 SQL 最终确认 `cloud_profiles = 0`、`answer_events = 0`。
- 375×667：`scrollWidth = clientWidth = 367`，最小可见按钮高度 52px。
- 768×1024：`scrollWidth = clientWidth = 768`，最小可见按钮高度 52px。
- 页面自身 0 console error/warn；仅浏览器扩展产生与站点无关的 warning。

## 5. 发布前质量门

- 应用测试：128 / 128
- 云端测试：10 / 10
- UI 测试：11 / 11
- full source：13 / 13
- Python 来源测试：27 / 27
- lint、typecheck、Sites production build、Cloudflare production build、难度运行时核对、全课程来源元数据审计和 `git diff --check` 均通过。
- 来源元数据审计继续为 1,727 个运行时题目、1,722 张学习卡、0 个机械问题。

## 6. 已知非阻断项

- 当前 macOS 命令行代理对 `workers.dev` 的 `curl` 检查出现 LibreSSL TLS handshake failure；真实 Chrome 访问、完整 UI 流程、Wrangler 部署和远端 D1 检查均成功，因此该代理问题不影响公开站点。
- Vinext build 继续报告既有的大 chunk 与动态路由分类提示；没有新增 build error。
- 直接 Cloudflare D1 当前是空库。其他孩子访问新地址后会在该环境创建独立档案。

## 7. 关键文件

- 实施计划：`docs/plans/2026-07-23-cloudflare-workers-and-profile-deletion.md`
- 删除 UI：`components/quiz/parent-tools.tsx`
- 删除流程与同步互斥：`components/quiz/bible-quiz.tsx`
- 本机状态与云端缓存删除：`lib/learning/progress.ts`、`lib/cloud/protocol.ts`
- 云端客户端与受保护 API：`lib/cloud/client.ts`、`lib/cloud/server.ts`
- 直接 Cloudflare 配置：`wrangler.cloudflare.jsonc`、`vite.config.ts`

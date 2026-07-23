# Cloudflare Workers 并行发布与儿童档案删除计划

日期：2026-07-23
状态：已完成双环境发布、生产验收和测试档案清理

## 1. 目标与边界

- 把当前 Bible Word Quest 作为独立 Cloudflare Workers + Static Assets 应用发布，并绑定新的 Cloudflare D1，提供便于公开试用的 `workers.dev` 地址。
- 当前 Sites Version 19、公开 `chatgpt.site` 地址、Sites 管理的 D1 及 Version 10–18 历史版本全部保留；Cloudflare 直接部署是并行环境，不覆盖或迁移现有 Sites 资源。
- 新增由家长操作的“永久删除档案”能力；删除必须同时覆盖本机档案、本机恢复码／待同步事件、云端档案和云端答题事件。
- 用户已明确批准删除截图中显示名为 `du` 的测试档案。执行时必须由当前浏览器中的精确档案 ID 和该档案自己的恢复码鉴权，不得按昵称查询或批量删除。
- 不修改现有 D1 schema；不创建公开档案列表、昵称搜索、账号体系或管理员通用删除接口。
- 保留当前 worktree 中已批准但尚未提交的文档修订与两个错误日志删除，不清理其他 worktree 或临时文件。

## 2. 架构选择

- 当前应用需要 SSR、D1 同步、恢复、导出和排行榜，因此直接使用 Cloudflare Workers + Static Assets，而不是纯静态 Cloudflare Pages。
- Cloudflare 直接部署使用独立 Wrangler 配置和独立 D1；常规 Sites build 继续使用 `.openai/hosting.json` 的逻辑 `DB` binding，避免两个托管环境互相覆盖。
- 新 Cloudflare 域名是新的浏览器 origin，本机 `localStorage` 不会从 `chatgpt.site` 自动迁移。其他孩子应在新地址创建新档案；以后如需迁移既有正式档案，应使用恢复码并另行确认数据迁移方案。

## 3. 删除语义

1. 删除入口只放在“家长小工具”，并要求二次确认。
2. 客户端先等待该档案既有同步队列结束，再调用受恢复码保护的 `POST /api/cloud/delete`。
3. 服务端验证精确 `profileId` 和恢复码摘要；验证通过后删除该档案的 `answer_events` 与 `cloud_profiles`。不存在的档案按幂等成功处理。
4. 只有云端返回成功后，客户端才删除本机学习状态、恢复码和待同步事件，防止云端残留后被恢复。
5. 删除期间禁止新的同步任务重建该档案；失败时保留本机数据并显示可重试错误。

## 4. 可机械验证的验收标准

- 领域测试证明：只删除指定档案；其他档案保持不变；活动档案安全切换；空档案状态为 `null`。
- 云端协议测试证明：本机云端缓存只移除指定档案。
- API 测试证明：错误恢复码返回 `403`；正确恢复码删除档案与全部答题事件；重复删除为成功；缺少 D1 时继续返回 `503`。
- UI 测试证明：删除入口只出现在家长工具；危险说明明确包含本机和云端、无法恢复；必须二次确认。
- 完整 `npm test`、lint、typecheck、production build、来源审计和 `git diff --check` 通过。
- Cloudflare D1 migrations 在新远端库成功应用；Cloudflare Worker 发布成功。
- 新公开地址真实验证：首页、档案创建、同步、恢复、排行榜、删除和删除后无法恢复均符合预期；手机与 iPad 关键视口无阻断问题。
- 当前 Sites 新版本真实验证相同删除路径后，只删除 `du`；其他档案、排行榜隐私 allowlist 和 Version 10–19 历史均保持。

## 5. 实施批次

1. 先补齐删除领域、云端协议、API 和 UI 的失败测试。
2. 实现最小删除能力并通过本地质量门。
3. 保存独立 Sites 新版本，使用当前 `du` 档案完成线上删除和不可恢复复验。
4. 创建独立 Cloudflare D1、应用既有 migrations、构建并发布 Workers。
5. 完成新地址生产验收，更新 `README.md`、`docs/STATUS.md` 和发布交接。

## 6. 当前实施证据

- 删除领域、云端协议、API 与 UI 测试均已由 RED 转为 GREEN。
- 全量应用测试 128 / 128、云端测试 10 / 10、UI 测试 11 / 11。
- lint、typecheck、Sites production build、直接 Cloudflare production build、难度运行时核对、来源元数据审计、selection/full source 与 Python 来源测试均通过。
- 本地真实浏览器确认：只有准确输入当前档案名才可点击永久删除；D1 binding 缺失时返回明确错误并完整保留本机档案；手机和 iPad 关键视口无横向溢出。
- 已创建独立 Cloudflare D1 `bible-word-quest-ket-db` 并成功应用 `0000`、`0001` 两个既有 migration；没有从 Sites D1 复制档案。
- Sites 已从精确提交 `225a8380b71d6f90a8051cfd45b94afc9bbc3e14` 保存并公开发布为 Version 20；Version 10–19 均已复核并完整保留。
- `du` 已从当前 Sites 浏览器和 Sites D1 删除，生产 Worker 日志确认 `POST /api/cloud/delete` 返回 `200`、`outcome: ok`；其他既有档案保持。
- 独立 Cloudflare Worker 已发布到 <https://bible-word-quest-ket.yeshubiao2017.workers.dev>。临时验收档案依次通过创建、同步、恢复、排行榜读取、删除和删除后不可恢复复验，随后已清理；独立 D1 最终为 0 个档案、0 条答题事件。
- 新地址在 375×667 和 768×1024 下均无横向溢出，最小可见按钮高度为 52px；页面自身无 console error/warn。

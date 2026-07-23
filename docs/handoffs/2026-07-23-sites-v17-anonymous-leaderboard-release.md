# Sites Version 17｜匿名闯关排行榜发布交接

日期：2026-07-23  
状态：已完成并已公开发布  
真实源码 checkout：`/private/tmp/bible-ket-christian-context-pilot`  
源码分支：`codex/christian-context-pilot`  
V17 源码提交：`d7936fd6d88b5460fea64634fb78db5eb04c706c`  
Sites Version ID：`appgprj_6a54b61533788191960534da889b0166~appgver_4a8de86e2b348191b6bb1c5de07898bb`  
Deployment ID：`appgdep_6a619db2f5848191a9efe77af4d93c17`  
站点：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>

## 发布结果

- 已将精确源码提交推送到现有 Sites source repository，并保存为独立 Sites Version 17。
- 公开部署状态为 `succeeded`；访问模式保持 `public`。
- Version 10–16 均继续保留，没有覆盖或删除。
- 发布包上传在 60 秒处超时，且版本历史仍停留在 Version 16；随后以已推送的同一精确提交保存 Version 17，由 Sites 平台构建并成功部署。

## 排行榜行为

- 获得第 10 关皇冠后默认上榜；排名首先比较最高已通关关卡，其次比较已掌握词数，最后用匿名代号稳定排序。
- 服务端从已验证的档案快照计算资格、最高关卡和掌握词数；客户端不能在同步请求中直接提交排行榜分数。
- `GET /api/cloud/leaderboard` 固定最多返回 20 条，只允许 `rank`、`anonymousAlias`、`avatarId`、`highestLevel`、`masteredWords` 五个字段。
- 匿名代号由档案 ID 与恢复码摘要共同哈希后生成，不返回原始或可逆档案 ID。儿童档案名、恢复码、完整快照和答题事件均不在公开响应中。
- 当前线上榜单为 0 条，因为现有档案尚未获得第 10 关皇冠；这是符合资格规则的正常空榜。

## 数据与兼容性

- D1 migration 新增 `anonymous_alias`、`leaderboard_eligible`、`highest_level`、`mastered_words` 和固定排行榜索引。
- 既有档案在下一次正常云端同步时补齐匿名代号与排行统计；本机保存、云端备份、恢复码、每档案隔离和家长导出规则不变。
- 头像字段在返回排行榜前重新经过项目 allowlist；旧头像 ID 可继续解析，未知值安全回退为内置头像。

## 验证证据

- 应用测试：121 / 121。
- 云端测试：7 / 7；UI 测试：9 / 9。
- 强制完整来源核对：13 / 13；Python 来源测试：27 / 27。
- lint、typecheck、生产 build、难度运行时核对、全课程来源元数据审计、D1 migration 新库验证和 `git diff --check` 均通过。
- 线上 API 返回合法 JSON 与 `entries` allowlist；当前 `entries.length = 0`。
- 线上真实浏览器验证排行榜与隐私说明、正常空榜状态、关卡地图、12 个 384×384 头像及三类分组；375×667 下页面 `scrollWidth = 367`、`innerWidth = 375`，无横向溢出。公开页面没有管理员审阅入口。

## 独立跟踪

- `sharp`／`fast-uri` 上游依赖警告继续按原规则独立跟踪，不与本轮排行榜和 UI 发布混合处理。

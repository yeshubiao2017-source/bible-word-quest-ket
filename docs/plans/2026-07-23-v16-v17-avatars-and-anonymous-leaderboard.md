# Sites Version 16–17｜头像重组与匿名排行榜计划

日期：2026-07-23  
状态：执行中  
真实源码：`/private/tmp/bible-ket-christian-context-pilot`  
分支：`codex/christian-context-pilot`

## 已确认范围

- Version 16 只重组儿童头像：新建档案显示 4 个女孩、4 个男孩和 4 个圣经／动物学习伙伴；使用原创卡通图，不使用真实儿童照片。
- 小羊必须是有服装、表情和学习姿态的拟人化伙伴，不再以普通羊 emoji 代替。
- 旧头像 ID 继续可解析和显示，既有档案不得因选择列表缩减而损坏。
- Version 17 在 Version 16 基础上增加匿名排行榜。完成第 10 关后默认上榜。
- 排名首先比较最高已通关关卡，其次比较已掌握词数；只显示名次、系统匿名代号、头像、最高关卡和掌握词数。
- 排行榜不得返回或显示儿童档案名、恢复码、答题明细、原始／可逆档案 ID，也不增加搜索、消息或评论。
- 本机与 D1 双端保存、每档案隔离和家长导出规则保持不变。
- Version 16、Version 17 分别保存和公开部署；Version 10–15 不覆盖、不删除，访问模式继续为 `public`。

## 机械验收标准

### Version 16

- 选择列表固定为 12 个头像，分组数量为 `girl=4`、`boy=4`、`companion=4`。
- 每个可选头像均引用仓库内的原创 raster asset，并有可访问中文名称。
- `bible-lamb` 显示拟人化小羊图；所有 V13 旧 ID 仍能由 `avatarOptionFor` 解析。
- 档案页、学习主页和既有档案卡统一使用同一头像渲染组件。
- 相关 UI/头像测试、全量测试、lint、typecheck、build 和 `git diff --check` 通过。

### Version 17

- 同步时由服务端从已验证的档案快照计算 `highestLevel` 和 `masteredWords`；客户端不能直接提交排行榜分数。
- 只有已获得第 10 关皇冠的档案进入榜单；默认上榜。
- 服务端产生并保存不可读出档案名或 ID 的匿名代号；榜单固定最多 20 条。
- `GET /api/cloud/leaderboard` 是唯一公开学习数据端点，返回值由 allowlist 结构校验；响应无 `name`、`profileId`、`recoveryCode`、快照和答题事件。
- 排序为 `highestLevel DESC, masteredWords DESC, anonymousAlias ASC`，同分结果稳定。
- D1 migration 只增加排行榜所需列与索引；恢复、同步、导出端点继续通过原有隔离测试。
- 档案学习主页显示排行榜、资格说明和匿名隐私说明；云端不可用时不阻断学习。
- 全量测试、lint、typecheck、build、来源质量门和 `git diff --check` 通过；线上浏览器至少验证档案页、排行榜、答题页、刷新恢复及手机宽度无横向溢出。

## 参考与取舍

- 保持现有 module Worker、`env.DB` binding 和 prepared statement 形式，与 Cloudflare 官方示例的最小 D1 Worker 模式一致。
- 不引入排行榜第三方库、账号系统、公开档案查询或通用数据库 API。
- `sharp`／`fast-uri` 依赖警告继续独立记录，不与本次内容和 UI 变更混合。

## 任务状态

- Task 1/5：恢复 V15 基线并固定验收标准 — `completed`
- Task 2/5：实现并验证 Version 16 头像 — `completed`
- Task 3/5：保存并公开部署 Version 16 — `completed`
- Task 4/5：实现并验证 Version 17 排行榜 — `completed`
- Task 5/5：保存并公开部署 Version 17、线上验收和交接 — `in_progress`

# Sites Version 13｜公开儿童界面与双端学习记录发布交接

日期：2026-07-22
状态：已完成并已公开发布
真实源码 checkout：`/private/tmp/bible-ket-christian-context-pilot`
源码分支：`codex/christian-context-pilot`
V13 内容提交：`d708bdd8c0b47d4d46f06de8d40f962ad6df53f3`
站点：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>

## 发布事实

- Sites Version 13 已从上述精确提交保存并部署成功，访问模式为 `public`。
- Version 10（`de2571853f4f4fc932e03ccee5cc822da40bc634`）、Version 11（`6ae029fb3084980265d23089dc8ff1df1c3bf05a`）和 Version 12（`09f1c01732dec0a3ddad874fbdec7bf575da9250`）仍完整保留；本轮没有覆盖、删除或回写历史 Version。
- 发布包包含 `dist`、`.openai/hosting.json` 和 D1 migration；D1 binding 名称为 `DB`。

## 已交付功能

1. 档案页新增 12 个原创、非真人学习伙伴：8 个女孩角色，及小羊、和平鸽、彩虹、方舟四个圣经主题伙伴。
2. 本机和云端双端保存：既有 `bible-vocabulary-state` 继续即时保存；独立云端缓存保存恢复码和待同步事件。网络异常不会阻断答题，后续可继续同步。
3. D1 仅保存必要的档案快照和答题事件。Worker 只提供固定同步、恢复、导出端点，不提供通用 SQL、公开档案列表、排行榜或昵称搜索。
4. 每档案生成随机家长恢复码，云端仅保存 SHA-256 摘要。恢复、同步和导出均需该恢复码；昵称不能用来读取记录。
5. 每次普通学习或可选分层测评的答对/答错都会单独记录；管理员审阅不会写入儿童事件。
6. 家长可一键下载 ZIP（`全部答题记录.csv`、`答对记录.csv`、`错题记录.csv`、`错题汇总.csv`），也可单独下载正确、错误和错题汇总 CSV。

## 已完成验证

- 机械质量门：`pixi run npm test` 115 / 115、`lint`、`typecheck`、`build`、`verify:difficulty-runtime`、`test:full-source` 13 / 13、`test:vocab-source` 50 项和 `git diff --check` 全部通过。
- 本地生产预览：12 头像、两档案创建与切换、家长恢复码和导出入口、768×1024 无横向溢出、页面控制台无应用 error/warn。
- 线上 Version 13：创建两个独立测试档案并分别显示不同头像；一个档案分别记录一题答对与答错；家长工具显示“已保存到本机和云端”，并成功触发四文件 ZIP 下载。线上站点控制台无站点 error/warn。

## 已知独立事项

- `npm audit --audit-level=high` 当前显示 16 个 high，均来自现有 `fast-uri` 和 `sharp` 的上游依赖链，报告中无可用修复。本轮没有使用强制升级或把该依赖问题与 V13 功能变更混合处理。
- 公开只意味着可进入学习页面。任何云端档案读取、恢复、同步和导出仍需要该档案的家长恢复码；恢复码不可写入文档、截图或日志。

## 后续边界

- 继续内容或功能改动时必须从 V13 的真实源码 checkout 开始，并在每次发布时创建新的 Sites Version；不要覆盖或删除 Version 10–13。
- 需要更复杂的跨设备并发合并、家长账户、共享报告或数据保留策略时，先单独设计并征得用户确认；当前版本不引入账户和公开个人资料。

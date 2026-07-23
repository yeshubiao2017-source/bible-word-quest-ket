# Sites Version 15｜答题页 P0 视觉修复发布交接

日期：2026-07-23
状态：已完成并已公开发布
真实源码 checkout：`/private/tmp/bible-ket-christian-context-pilot`
源码分支：`codex/christian-context-pilot`
V15 源码提交：`cfd3015baff6816e581c498e6a3eb5f28356ea94`
站点：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>

## 发布结果

- 已将精确源码提交推送到现有 Sites source repository，并保存为新的 Sites Version 15。
- 公开部署状态为 `succeeded`；发布后 Sites 复核显示 `latest_version_number = 15`、`access_mode = public`、站点状态为 `active`。
- Version 10、11、12、13、14 均继续保留在版本历史中，没有覆盖或删除。
- 没有修改访问权限、D1 schema、恢复码、档案隔离、学习进度或答题导出规则。

## 变更与验证

- 未作答选项为中性灰；答错后红色所选项与绿色正确项同时显示，其余选项弱化。
- 顶部为紧凑 sticky header，包含返回地图、关卡标题、题号和可访问进度条。
- 目标单词与朗读按钮合并为同一视觉焦点；反馈和“下一题”固定在视口底部。
- 支持 `1`–`4` 数字键选择，以及 `Enter` / `Space` 继续；尊重 `prefers-reduced-motion`。
- 发布前通过应用测试 115 / 115、lint、typecheck、生产 build、难度运行时核对、强制来源核对 13 / 13 与 `git diff --check`。
- 线上真实浏览器使用既有“线上验收小羊”档案进入第 1 关：确认 1 / 25 进度条与四个中性选项；选择错误答案后，错误项为 `#FEE2E2 / #DC2626`，正确项为 `#DCFCE7 / #16A34A`，底部“下一题”可见；页面控制台 0 error/warn。

## 发布过程说明

- 发布包上传首次没有生成新版本；核对版本历史确认 Version 15 尚未创建后，使用已经推送的同一精确源码提交由 Sites 构建并保存成功。
- 该回退没有改变源码提交、公开访问模式、D1 数据或历史版本。

## 后续边界

- Version 16 再处理女孩、男孩及拟人化圣经/动物学习伙伴头像，并保留旧头像 ID 的兼容。
- Version 17 再实现默认上榜的匿名排行榜；完成第一个大等级后上榜，只公开系统匿名代号、头像、最高关卡和掌握词数。
- Version 17 不得公开儿童档案名、恢复码、答题明细或可反查的档案 ID。

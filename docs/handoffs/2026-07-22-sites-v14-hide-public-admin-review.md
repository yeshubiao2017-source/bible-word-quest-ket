# Sites Version 14｜关闭公开管理员审阅入口

日期：2026-07-22
状态：已完成并已公开发布
真实源码 checkout：`/private/tmp/bible-ket-christian-context-pilot`
源码分支：`codex/christian-context-pilot`
V14 内容提交：`5918a40685b411bad47e1b55b5a90b109a25a6e1`
站点：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>

## 变更

- 从 `ProfileScreen` 移除了公开的“管理员审阅”展开区和“打开管理员审阅”按钮。
- 移除了 `BibleQuiz` 向公开档案页传入的审阅打开回调，公开 UI 不再存在进入审阅模式的路径。
- 儿童档案、课程、家长恢复与导出功能均未修改。内部审阅实现暂时保留，若日后确有需要，应先明确新的访问边界再重新开放。

## 验证与发布

- 回归测试新增断言：公开档案页不含“管理员审阅”文字或按钮；应用测试共 115 / 115 通过。
- `lint`、`typecheck`、生产 build、`verify:difficulty-runtime`、强制来源核对 13 / 13、Python 来源测试 50 项和 `git diff --check` 均通过。
- Sites Version 14 已成功部署。线上真实浏览器核对：两个既有档案和家长小工具仍可见，管理员审阅入口不存在，页面控制台无站点 error/warn。
- V10、V11、V12、V13 均保留在 Sites 版本历史中；没有修改访问策略、D1 schema 或用户学习记录。

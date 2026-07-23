# Sites Version 16｜男女孩与拟人化伙伴头像发布交接

日期：2026-07-23  
状态：已完成并已公开发布  
真实源码 checkout：`/private/tmp/bible-ket-christian-context-pilot`  
源码分支：`codex/christian-context-pilot`  
V16 源码提交：`a4d22003d20f7c49e5d5db79efb848914b207799`  
站点：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>

## 发布结果

- 已将精确源码提交推送到现有 Sites source repository，并保存为新的 Sites Version 16。
- 公开部署状态为 `succeeded`；访问模式保持 `public`。
- Version 10–15 均继续保留，没有覆盖或删除。
- 发布包上传超时且未产生版本；核对版本历史后，改由已推送的同一精确源码提交保存并由 Sites 构建成功。

## 变更与验证

- 可选头像为 4 个女孩、4 个男孩和 4 个拟人化学习伙伴，全部为原创卡通 raster asset。
- `bible-lamb` 现在是穿背心、戴领巾并抱书的拟人化读书小羊。
- 旧 `girl-buns`、`girl-flower`、`girl-purple`、`girl-star`、`bible-rainbow`、`bible-ark` ID 继续可解析；既有档案仍显示原头像。
- 发布前通过应用测试 116 / 116、UI 测试 8 / 8、lint、typecheck、生产 build、全来源核对 13 / 13、Python 来源测试 27 / 27、难度运行时核对、全课程来源元数据审计与 `git diff --check`。

## 图像生成记录

- 使用内置 image generation 工作流分别生成 12 张项目头像，再压缩为 384×384 JPEG 并保存到 `public/avatars/v16/`。
- 统一 prompt 规范：6–8 岁儿童学习应用、原创 2D picture-book illustration、圆形 badge 构图、无文字、无 logo、无 watermark、非真人照片。

## 后续边界

- Version 17 在本版本基础上加入完成第 10 关后默认上榜的匿名排行榜。
- 排行榜只公开名次、系统匿名代号、头像、最高已通关关卡和掌握词数；不得公开儿童档案名、恢复码、答题明细或原始／可逆档案 ID。

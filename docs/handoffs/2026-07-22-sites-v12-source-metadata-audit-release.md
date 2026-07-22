# Sites Version 12｜全课程来源元数据审计与词义对齐发布交接

日期：2026-07-22

## 已发布事实

- 内容提交：`09f1c01732dec0a3ddad874fbdec7bf575da9250`（`feat: audit and align source metadata`）。
- Sites Version：12，私有部署状态 `succeeded`。
- 地址：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。
- 访问：`custom`，仅既有所有者、0 个允许群组；未创建账户、未修改访问权限。
- Version 10 和 Version 11 均保留，未覆盖或删除。

## 本批内容与来源边界

- 对全部 1,727 个题目变体完成 master ↔ selection ↔ runtime 的机械联结，1,722 张学习卡与所有稳定来源字段保持一致，机械不一致为 0。
- `a2-excuse` 的运行时情境改为“原谅某人”的正确直接宾语；`a2-secretary` 的中文义改为“教育部长；政府部门负责人”；`a2-thanks` 对齐为 `used to show appreciation / 谢谢；感谢`。
- `a2-unhappy` 保留 `sourceStableId` `unhappy::n`。官方 PDF 第 22 页字面为 `unhappy (n)`，已记录为来源字面 POS 例外；教学义继续按 adjective 解释。
- 未改变来源 master、selection、`sourceStableId`、`gameQuestionId`、`gameCardId`、关卡、测评或儿童本机进度。

## 可复跑证据

- `pixi run npm test`：111 / 111 通过。
- `pixi run npm run test:full-source`：13 / 13 通过。
- `pixi run npm run test:vocab-source`：50 项通过。
- `pixi run npm run audit:source-metadata -- --pdf /tmp/bible-ket-research/a2-key-vocabulary-2025.pdf`：1,727 / 1,727 / 1,727，0 个机械不一致；官方 PDF SHA-256 与 manifest 一致。
- lint、typecheck、vinext build、`verify:difficulty-runtime` 与 `git diff --check` 均通过。
- 发布包上传超时后，已推送的同一内容提交由 Sites 直接保存、构建并部署成功；不影响 Version 12 的源码对应关系。

## 后续边界

- 新内容候选仍应先审计、确认、小批修订并重跑完整质量门；后续发布必须继续创建新的私有 Sites Version。
- `npm audit --audit-level=high` 目前为 6 个 high：`fast-uri` 有常规修复建议，`sharp` 需 breaking 强制路径。该依赖升级继续独立规划，不混入内容修订。

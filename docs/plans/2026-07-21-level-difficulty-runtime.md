# Level 1–49 词长优先课程实施计划

日期：2026-07-21
分支：`codex/difficulty-order-runtime`
输入候选：`c18005f` / `data/derived/level-difficulty-candidate.json`
状态：本地实施、验收与私有发布完成。

## 已批准范围

将已验收的词长优先候选接入运行时课程：更新 1,727 个题目变体的 `levelId`/`bandId`，重排 49 个静态词卡模块，并重新选取五段各 10 个固定测评代表题。

## 进度兼容性

- `gameCardId`、`gameQuestionId` 与 `sourceStableId` 不变；儿童已学词的掌握度和复习记录继续跟随同一卡片。
- 皇冠和 `unlockedThrough` 保留，避免已完成的孩子被重新锁关。
- 旧的 placement 结果与未完成 session 对应旧代表词，因此新课程加载时会安全清除它们；孩子仍可直接从第 1 关开始，或按新版 50 题获得新建议。

## 机械验收

1. 运行时的每张卡与候选 JSON 的 `candidateLevel` 一致。
2. 49 关容量、1,722 张卡、1,727 个题目、来源 ID 与内容字段完整保留。
3. 五段各保留 10 个不重复的测评代表题；旧 session/summary 不可继续使用。
4. 候选应用脚本可重复运行，`--check` 无漂移。
5. 完整测试、来源核对、lint、typecheck、生产构建、依赖审计和 `git diff --check` 通过。

## 本地验收结果

- `pixi run npm test`：102 pass（本机完整私有来源 fixture 已就绪）。
- `pixi run python -m unittest discover -s tests_py -v`：44 pass、6 个官方 PDF fixture skip。
- `pixi run npm run test:full-source`：13 / 13 pass；完整来源仅作为本地只读 fixture 使用。
- `pixi run npm run verify:difficulty-runtime`、lint、typecheck、vinext production build、`npm audit --audit-level=high` 与 `git diff --check` 均通过。
- 本地生产浏览器：管理员审阅显示全部 49 关；第 1 关 `son` 与第 49 关 `all sorts of` 均可打开，页面无应用 error/warn。

## 发布边界（实施前）

本轮不发布 Sites，不改变私有访问策略；Version 9 继续作为可验收冻结基线。运行时实现完成后，先做本地管理员审阅和迁移验收，再由用户决定是否保存为新的私有 Version。

用户已批准发布后，精确源码提交 `de25718` 已保存为仅所有者可访问的 Sites Version 10；Version 9 仍保留为回退基线。

# Level 31–49 圣经导向情境扩展｜交接

日期：2026-07-21
源码分支：`codex/christian-context-pilot`
基线：Sites Version 10 / `6a9ce51`
状态：本地内容、测试、管理员浏览器抽查和记录已完成；未发布。

## 交付内容

- 已将用户确认的三层规范固化为运行时数据：`bible-story`、`christian-life`、`faith-life`。
- Level 31–49 的 822 题中，267 条为具体圣经事件、500 条为现代基督徒生活、55 条保留普通生活；合计 767 条（93.3%）为明确的圣经导向内容。
- 所有新故事句是原创简化英文，不复制受版权保护的圣经译文；只有故事类显示经文范围。
- 修正 32 条已发现的 English sense / 中文义对齐问题，并为它们和三个拒绝强行故事化的项目添加回归测试。
- 私有 Sites Version 10、现有线上内容、账户和访问策略均未改动。

详细范围、计数、质量门和风险见 `docs/audits/2026-07-21-level-31-49-christian-directed-context-expansion.md`。

## 继续工作时的规则

1. 词义准确性优先于圣经覆盖比例；不可因单词拼写相同而替换当前义项。
2. 新故事改写必须同时更新句子、`contextKind`、`storyId`、`reference` 和人工审阅依据（如适用）。
3. 基督徒生活内容不得附经文引用或声称是圣经原句。
4. 不得覆盖或发布 Sites Version 10。只有用户明确要求时，才新建私有 Version。

## 后续待办

- 在含私有 Cambridge 主文件的工作环境复跑 `pixi run npm run test:selection-source`。
- 将 `unhappy::n` 的来源 POS 元数据和后续发现的来源义项候选作为独立来源审计任务，不混入本批内容提交。
- 等上游依赖有修复版后，单独处理 `npm audit` 的 high 风险并全量回归。
- 只有用户明确要求时，才创建新的私有 Sites Version 并在管理员入口线上验收；否则 Sites Version 10 继续冻结。

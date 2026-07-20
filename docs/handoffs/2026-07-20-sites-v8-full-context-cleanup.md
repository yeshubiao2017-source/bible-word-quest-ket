# Sites Version 8｜全课程情境清理交接

日期：2026-07-20
状态：源码质量门已通过，等待私有发布和用户验收

## 本轮范围

- 完成 Level 31–40 的 389 条和 Level 41–49 的 404 条机械释义替换。
- 所有新句均为原创、儿童可理解的生活或信仰情境，直接包含当前教学的目标词或目标短语。
- 不改变词表来源、中文释义、关卡分配、测评题目集合、儿童档案、解锁规则或管理员审阅的本机隔离语义。

## 机械验收

- `tests/content.test.ts` 现在覆盖四个连续关卡批次，并断言课程级机械释义模板总数为 0。
- 已通过：`pixi run npm test`（97 项）、`pixi run npm run lint`、`pixi run npm run typecheck`、`pixi run python -m unittest discover -s tests_py -v`（44 项）、`pixi run npm run test:full-source`（13 项）、`pixi run npm run build` 与 `pixi run npm audit --audit-level=high`（0 vulnerabilities）。
- 生产构建只保留既有的代理环境、vinext 路由分类和大静态内容 chunk 提示；没有新的构建失败。

## 用户验收建议

1. 登录私有站点后，进入首页的“管理员审阅”。
2. 依次展开 Level 31–40 与 Level 41–49，随机进入多关检查中文词义、情境标签、英文情境句、四个中文选项和“继续”流程。
3. 确认生活内容显示“生活情境”，带经文来源的内容显示“圣经情境”；审阅作答后返回审阅地图，儿童档案学习进度不应变化。

## 发布边界

- 本站只允许所有者访问；不创建账户、不修改访问策略、不共享给群组。
- 发布必须引用已推送的精确 Git commit，并在私有部署成功后记录 Version 与 commit SHA。

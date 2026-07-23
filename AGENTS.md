# 项目地图

## 目标

本项目基于 `kiku-jw/bible-quiz-kids`，改造成面向 6–8 岁儿童的 KET/PET 单词学习网站。核心是中文词义识别、英式听力、拼读与完整拼词；圣经故事只作为英语情境和听力材料。

## 关键文档

- 迁移计划与验收标准：`docs/plans/2026-07-11-ket-bible-migration.md`
- 当前进度与验证证据：`docs/STATUS.md`
- 上游许可证：`LICENSE`，不得删除或改写原版权声明。

## 目录职责

- `app/`：Next.js/Vinext 页面入口与全局布局。
- `components/quiz/`：故事、题目、反馈和完成页面。
- `lib/`：学习内容、档案、测评、进度、存储和朗读等纯逻辑。
- `public/`：插图与音频；新增单个文件不得超过 50MB。
- `worker/`：Cloudflare Worker 入口；V13 起仅可通过固定 D1 API 保存最小化的儿童学习数据。V17 允许唯一公开端点 `GET /api/cloud/leaderboard`，但只可返回固定匿名榜单字段；不得加入账户、公开档案列表、通用数据库接口或第三方追踪。
- `.openai/hosting.json`：Sites 项目元数据；只允许 `project_id`、逻辑 D1/R2 binding，禁止写入 token。
- `docs/`：计划、决策和验证记录，默认使用中文。

## 环境与命令

统一使用 pixi 提供 Node.js 环境：

```bash
pixi run npm ci
pixi run npm run lint
pixi run npm run build
```

`npm run build` 使用 vinext 生成 Sites 可部署的 `dist/server/index.js`；本机预览使用 `pixi run npm run start -- --port <port>`。

新增测试后统一通过 `pixi run npm test` 运行。不要使用 conda 或 pip。

## 修改边界

- 保留上游 MIT 许可证和来源记录。
- 不加入账号、支付、广告、LLM 或第三方付费语音服务。
- V13 起儿童档案和学习进度同时保存在本机与 D1 云端；公开站点必须以每档案的随机恢复码在服务端保护同步、恢复与导出，昵称不能作为认证条件。
- V17 匿名排行榜只允许在服务端从档案快照计算资格和分数；完成第 10 关后默认上榜，只公开名次、系统匿名代号、头像、最高已通关关卡和掌握词数，不得公开档案名、恢复码、答题明细或原始／可逆档案 ID。
- 不照抄受版权保护的圣经译本文本；采用忠于故事、难度接近 KET 的简化英文表述。
- 原型 `/Users/yebill/Desktop/AI_data_analysis/english games ester/bible-vocabulary-mvp` 只作为已验证业务逻辑参考，不直接覆盖。

## 完成前验证

每个功能切片至少运行相关测试、完整 lint、TypeScript/build 检查和 `git diff --check`。最终必须在真实浏览器中验证首页、档案、两段测评、词义题、拼读题、故事听力、刷新恢复及 iPad 尺寸。

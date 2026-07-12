# KET/PET 圣经单词网站迁移计划

日期：2026-07-11  
状态：阶段 B 已完成，正在进行阶段 C React 接线

## 1. 决策

正式项目使用 [kiku-jw/bible-quiz-kids](https://github.com/kiku-jw/bible-quiz-kids) 作为界面与游戏流程底座，而不是继续从零搭建页面。

- 上游固定起点：`ccf4580`（浅克隆时的 `main` HEAD）
- 许可证：MIT，保留仓库根目录 `LICENSE`
- 采用部分：Next.js/React 外壳、儿童答题卡、故事过场、进度条、反馈动画、移动端布局
- 替换部分：原约西亚/耶利米题库、乌克兰语/俄语主流程、固定图片路径和单一测验状态
- 新增部分：KET/PET 词库、中文词义、英式朗读、儿童档案、双轨测评、独立掌握度和本地复习进度

现有原型 `/Users/yebill/Desktop/AI_data_analysis/english games ester/bible-vocabulary-mvp` 保留，作为已经过单元测试的内容、测评、档案、存储和朗读规则参考。

## 2. GitHub 调研记录

| 项目 | 可借鉴内容 | 结论 |
| --- | --- | --- |
| [bible-quiz-kids](https://github.com/kiku-jw/bible-quiz-kids) | 儿童圣经故事、答题卡、插图、动画、声音、多语言、GitHub Pages | 选为正式底座，MIT |
| [tnm/hsk](https://github.com/tnm/hsk) | 触屏单词卡、专注模式、localStorage 进度 | 只参考交互，MIT |
| [wordpecker-app](https://github.com/baturyilmaz/wordpecker-app) | 多种单词题型、情境学习、语音 | 后端与 AI 依赖过重，不作为底座，MIT |

## 3. 产品边界

第一版仅面向家庭在一台设备上使用：

- 最多 3 个本地儿童档案，无登录、无云同步。
- 词义学习优先；圣经故事是辅助英语情境和听力材料。
- 初始词库为 12 个 A2/KET 词和 3 个 B1/PET 挑战词。
- 测评分开进行：词义 6 题，拼读 4 题，分别判定 `support`、`standard`、`challenge`。
- 词义题：上方是简化英文圣经情境句，下方选择中文意思。
- 拼读题：先做元音/字母组合填空，再做 sound blocks 完整拼词。
- 英式英语优先；朗读优先 `en-GB`，没有时退回其他英语声音。
- 超出 KET 的故事词只在答题后显示中文解释。
- 故事听力以英文为主，不显示整段中文翻译。

明确不做：账号系统、排行榜、付费、广告、后台数据库、语音识别评分、完整 KET/PET 词库、自动生成题目。

## 4. 可机械验证的验收标准

1. `pixi run npm run lint`、TypeScript 检查和 `pixi run npm run build` 全部退出 0。
2. `npm audit` 不保留 high 或 critical 漏洞。
3. 内容校验确认恰好 12 个 A2 和 3 个 B1 词；`boat` 提供 `b _ t` 和 `oa`。
4. 每个新档案必须依次完成 6 道词义测评和 4 道拼读测评，两个分数独立保存。
5. support 档案不出现 B1 词；challenge 档案完成 A2 后可以出现 B1 词。
6. 词义、listening、phonics、spelling 四条掌握度互不覆盖，并按 1/3/7 天安排复习。
7. 刷新页面后档案、测评和学习进度保持；损坏存档安全恢复并显示提示。
8. 单词、情境句和故事均可朗读；有 `en-GB` 时必须优先选择。
9. 经文/圣经情境始终位于答题控件上方；超纲词解释只在答题反馈后出现。
10. 真实浏览器完成档案创建、两段测评、词义题、拼读题、拼词题、故事听力和重载恢复。
11. 768×1024 与 1024×1366 两种 iPad 视口无横向溢出，主要按钮可触控。
12. README 使用中文说明运行方式、功能边界、上游来源和 MIT 归属。

## 5. 执行顺序

### 阶段 A：修复底座

- 固定 pixi Node.js 环境。
- 补齐 ESLint flat config 和缺失依赖。
- 升级存在安全公告的 Next.js/PostCSS。
- 移除 `ignoreBuildErrors`，让 TypeScript 错误真正阻断构建。
- 记录基线 lint、build 和 audit 结果。

### 阶段 B：内容与纯逻辑

- 把已批准的 15 个词迁移为 TypeScript 内容模型。
- 加入内容校验、两段测评题号、题目构造和难度选择。
- 加入儿童档案、四轨掌握度、1/3/7 天复习和版本化 localStorage。
- 加入英式优先 Web Speech 封装。

### 阶段 C：复用 React 游戏外壳

- 保留故事过场、进度条、动画和儿童友好反馈。
- 新增档案选择和学习主页。
- 将 `QuestionCard` 拆成词义、拼读填空、sound blocks 拼词三种显示。
- 经文卡置顶；故事听力独立入口；反馈后显示 story glosses。

### 阶段 D：验收与交付

- 单元测试覆盖纯逻辑和关键组件。
- 运行 lint、TypeScript、build、audit 与 `git diff --check`。
- 启动本地服务并用真实浏览器完成全流程和 iPad 视口验证。
- 更新中文 README 和 `docs/STATUS.md`。

## 6. 内容与版权边界

- 上游代码和现有资源继续受根目录 MIT 许可证约束，保留版权声明。
- 新增圣经句子采用简化转述并标注故事出处，不宣称逐字引用某一受版权保护译本。
- 上游插图仅在故事内容匹配时复用；与 KET 词汇情境不匹配的图片不强行使用。
- 所有新增资源记录来源和许可证；单个文件不得超过 50MB。

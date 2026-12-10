# Bible Word Quest｜A2 Key 圣经单词闯关

这是一个面向 6–8 岁儿童的英语单词学习网站。第一版只练词义理解：圣经故事提供孩子熟悉的简化英文情境，孩子从 4 个中文选项中选择目标词的含义。

项目基于开源项目 [kiku-jw/bible-quiz-kids](https://github.com/kiku-jw/bible-quiz-kids) 改造，保留其 MIT `LICENSE` 和来源说明。

## 本地源码位置

- 当前唯一活跃 Git 仓库：`/Users/yebill/Desktop/AI 项目/Ester_English_study`
- 当前开发分支：`codex/christian-context-pilot`
- 迁移前的 `/private/tmp/bible-ket-christian-context-pilot` linked worktree 和 `/Users/yebill/Desktop/AI_data_analysis/english games ester/bible-ket-kids` 主仓库暂时只作为可恢复备份保留，不再作为编辑或发布入口。
- `/Users/yebill/Documents/ester 学习英语 bible web` 只保留项目入口说明，不是可编辑源码。

## 当前功能

以下清单以当前源码和公开 Sites Version 21 为准。独立 Cloudflare Workers 正式线没有随 V21 更新，三条公开运行线的差异见“当前公开运行线”。

- 最多 3 个儿童档案；每个孩子的测评、进度、皇冠、答题记录和导出均相互独立。
- 学习进度先即时保存在当前设备，同时备份到当前访问环境对应的 D1 云端；离线时不阻断答题，待联网后自动同步。
- 每个档案有随机生成的家长恢复码。手机转到 iPad 等单向换设备时，先在旧设备等待“已保存到本机和云端”并停止作答，再在新设备输入恢复码；昵称不能用于读取云端记录。
- 家长工具可永久删除当前档案；必须输入准确档案名确认，并在云端删除成功后才清除本机档案、恢复码和待同步记录。其他仍保存同一档案的设备也需分别删除，以免再次同步上传。
- 家长可以一键下载 ZIP（全部答题记录、答对记录、错题记录、错题汇总），也可分别下载答对、错题或错题汇总 CSV。
- 新建档案可在 4 个女孩、4 个男孩和读书小羊、和平鸽、小狮子、小驴 4 个拟人化学习伙伴之间选择原创卡通头像；不使用真实儿童照片，旧头像 ID 继续兼容。
- 头像选择器视觉上只显示头像卡片；分组和头像名称继续通过无障碍名称提供给屏幕阅读器，点击选择、选中状态和档案兼容性不变。
- 完成第 10 关后默认进入匿名排行榜；排名按最高已通关关卡、掌握词数和匿名代号稳定排序，只显示系统匿名代号、头像、最高关卡和掌握词数。
- 创建档案后先进入功能首页；可先查看功能，再自行开始 80 题分层测评。
- 测评中可随时通过“返回关卡地图”离开；已完成题数会保存，返回或刷新后可从下一题继续。
- 80 题固定测评拆为 4 组 × 20 题；第 20、40、60 题后显示休息页，可暂停后继续。
- 5 个难度带依次为 12、12、16、20、20 题；每组依次包含 3、3、4、5、5 题，较难的第 4–5 带合计占 50%。
- 保留原 50 个代表题，再从当前课程难度顺序确定性补充 30 题；同一难度带内按首尾配对分散到四组，避免后组机械地更难。
- 完成后显示总分、百分比、五段成绩、四组表现、掌握等级和推荐起始关；后半段明显下降时会提示结果可能受疲劳影响。
- 完整课程的 1,727 个已审阅题目来源合并为 1,722 张学习卡，分布于 5 个大等级、49 关，均可追溯到 Cambridge A2 Key 2025 官方词表条目。
- 每题先显示简化圣经英文情境，再显示目标词和 4 个中文选项。
- 点击任一中文选项会立即检查答案并显示反馈，不再另设“检查答案”按钮。
- 情境句只作阅读提示；保留单词的英式优先朗读按钮。
- 同一词答对两次后标记为已掌握；答错词优先复习。
- 本关全部词第一次完成时，正确率达到 92% 即直接开放最终挑战；25 题对应至少答对 23 题。
- 首次未达到 92% 时，改为全部词都已练过且至少 80% 的词达到既有完全掌握状态后开放；25 个词对应至少 20 个完全掌握词。
- 最终挑战优先抽取首轮错词和当前表现较弱的词。
- 最终挑战为 8 题；答对至少 7 题即获得皇冠并解锁下一关。
- 测评结果、掌握度、皇冠、关卡解锁和未完成测评保存在当前浏览器；旧版本机存档会继续被读取并在首次 V13 同步时建立云端备份。

## 本机运行

项目统一使用 pixi 提供 Node.js 22 环境。

请从当前 Git checkout/worktree 根目录启动开发服务：

```bash
pixi run npm ci
pixi run npm run dev -- --port 3000
```

生产构建与本机生产预览：

```bash
pixi run npm run build
pixi run npm run start -- --port 3000
```

构建会生成 Sites 所需的 Cloudflare Worker 入口 `dist/server/index.js` 和托管元数据。发布到新的 Sites 域名后，浏览器会把它视作新的本机存档位置；`localhost` 的进度不会自动迁移。

独立 Cloudflare Workers 构建、迁移与发布使用单独配置和单独 D1：

```bash
pixi run npm run build:cloudflare
pixi run npm run migrate:cloudflare
pixi run npm run deploy:cloudflare
```

直接 Cloudflare 地址与 Sites 地址是两个不同浏览器 origin，本机 `localStorage` 不会自动互通；两个托管环境的 D1 也保持独立。

### 当前公开运行线（2026-07-28）

| 运行线 | 当前内容基线 | 地址与用途 |
|---|---|---|
| Sites 公开网站 | Version 21，提交 `c1d0682` | <https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>；包含首轮挑战规则、就近“下一题”和依赖安全补丁 |
| Cloudflare Workers 正式线 | 2026-07-23 的 Version 20 内容提交 `225a838`；本次未重新部署 | <https://bible-word-quest-ket.yeshubiao2017.workers.dev>；海外版正式运行环境，使用独立 D1 |
| 挑战规则 Preview | 提交 `c853393`；不接管正式流量 | <https://challenge-test-bible-word-quest-ket.yeshubiao2017.workers.dev>；与正式 Workers 共用独立 D1，但浏览器 `localStorage` 不互通 |

当前可供其他孩子直接访问的正式 Cloudflare Workers 地址：

<https://bible-word-quest-ket.yeshubiao2017.workers.dev>

### 海外版部署决策（2026-07-26）

- 海外版继续以 Cloudflare Workers + 独立 D1 作为正式运行环境。
- 保留当前稳定版本和全部历史 Sites Version，不覆盖、不删除。
- 当前不迁移到中国大陆托管环境，也不办理中国大陆 ICP 备案；中国大陆网络不能保证直接访问，部分网络或设备可能需要代理。

当前挑战规则与答题按钮布局的公开测试 Preview：

<https://challenge-test-bible-word-quest-ket.yeshubiao2017.workers.dev>

Preview 不接管正式 Workers 流量，但与正式 Workers 共用同一个 D1。测试页创建的档案属于真实云端记录；测试完成后可在家长工具中永久删除。Preview 与正式地址仍是不同浏览器 origin，本机 `localStorage` 不会自动互通。

## 测试与质量门

```bash
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
pixi run python -m unittest tests_py/test_extract_cambridge_a2.py -v
pixi run npm run test:selection-source
pixi run npm audit --audit-level=high
git diff --check
```

还可以按切片运行：

```bash
pixi run npm run test:content
pixi run npm run test:domain
pixi run npm run test:platform
pixi run npm run test:session
pixi run npm run test:ui
pixi run npm run test:cloud
```

## 数据与隐私

- 本机 `localStorage` 保留即时学习状态（键名 `bible-vocabulary-state`）；另有本机云端缓存保存恢复码和待上传事件。
- D1 保存昵称、头像代号、学习进度快照、答题事件（词卡/题目 ID、模式、正误、时间），以及服务端生成的排行榜匿名代号和派生分数。不保存真实姓名、邮箱、照片、位置或设备标识。
- 同步、恢复、导出与永久删除端点要求对应档案的家长恢复码；恢复码只在设备端显示，云端只保存其 SHA-256 摘要。唯一公开学习数据端点是固定匿名排行榜，不提供公开档案列表或按昵称查询。
- 排行榜资格与分数由服务端从已验证档案快照计算；公开响应不含儿童档案名、恢复码、答题明细、完整快照或原始／可逆档案 ID。
- 清除浏览器网站数据会清除本机副本，但家长可使用恢复码从云端恢复；`localhost` 与 Sites 地址依旧是不同本机存储位置。
- 损坏存档会安全恢复为初始状态，并在页面显示提示。

## 内容与版权边界

- 新增圣经句子是忠于故事、接近 KET 难度的简化英文转述，不宣称逐字引用某个受版权保护的译本。
- 第一段故事听力取材于 Mark 4:35–41，采用简化英文。
- 上游代码和保留资源继续受根目录 MIT `LICENSE` 约束。
- 详细迁移决策见 `docs/plans/2026-07-11-ket-bible-migration.md`。

## 产品路线参考

- 海外 Bible Word Quest 定位与国内 KET/PET 独立实验线的调研快照见 `docs/references/2026-07-28-bible-word-quest-market-positioning-summary.md`。该文档用于产品决策，不代表已实施、已迁移或已改变当前稳定课程。

## 项目结构

- `app/`：Next.js/Vinext 页面入口与中文元数据。
- `components/quiz/`：档案、49 关路径、测评结果、题目卡和客户端状态容器。
- `lib/content/`：1,722 张课程词卡、49 关映射、圣经/基督徒生活情境与内容校验。
- `lib/learning/`：80 题分段测评、推荐算法、掌握度、挑战规则和页面会话逻辑。
- `lib/storage.ts`：版本化本地存储与损坏恢复。
- `lib/speech.ts`：英式优先 Web Speech 封装。
- `lib/cloud/`：恢复码、本机同步队列、云端 API 客户端和 CSV/ZIP 导出逻辑。
- `db/` 与 `drizzle/`：D1 schema 和生成的迁移记录。
- `worker/`：Sites 与独立 Cloudflare Workers 共用的 Worker 入口；提供固定的受恢复码保护的同步、恢复、导出和删除 API，以及唯一公开、字段受限的匿名排行榜 API。
- `.openai/hosting.json`：Sites 项目 ID 与逻辑资源声明；不包含密钥。
- `wrangler.cloudflare.jsonc`：直接部署到 Cloudflare Workers 的独立 D1 binding；不包含 token。
- `tests/`：内容、领域、平台、会话、UI 和本地根路径测试。
- `docs/STATUS.md`：实施进度、RED/GREEN 与浏览器验收记录。

## 当前限制

- 不提供账号、公开档案列表、昵称搜索、消息、评论、广告或付费功能；家长须自行安全保存每个档案的恢复码。
- 当前云端同步保存完整档案快照，不会合并两台设备分别产生的学习进度。支持先停用手机、再用恢复码转到 iPad 的单向交接；不支持两台设备同时答题或安全地频繁来回切换，较旧设备可能把旧快照重新上传。
- 当前课程覆盖 Cambridge A2 Key 2025 官方 alphabetical list 的 1,727 个已审阅来源行，并合并为 1,722 张学习卡；官方词表本身不是考试全部可能词汇的穷尽清单。来源和审计见 `docs/audits/cambridge-a2-2025-full-coverage.md`。
- PET、拼读、发音与完整拼写暂不在第一阶段范围。
- 页面切换后的键盘焦点和 `prefers-reduced-motion` 仍可在后续可访问性迭代中增强。

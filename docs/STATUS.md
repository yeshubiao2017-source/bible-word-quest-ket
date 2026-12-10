# 当前状态

更新时间：2026-07-28

## 2026-07-28｜挑战规则、就近“下一题”与依赖补丁已发布为 Sites Version 21

- 已从精确源码提交 `c1d06825655ba4923f97b2d8681c01309bb522a0` 保存并公开部署 Sites Version 21：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。站点保持 `public`；Version 1–20 全部保留，没有覆盖或删除历史版本。
- Version 21 把此前只在 Cloudflare Preview 验证的首轮挑战开放规则和就近“下一题”布局纳入 Sites：`640px` 起按钮位于绿色正确选项右侧，手机宽度位于该选项下方；四个中文选项文字继续保持真正居中。
- 同一版本包含已验证的依赖安全补丁：Next.js／`eslint-config-next` `16.2.12`、React 三件套 `19.2.8`、PostCSS `8.5.23`、`@cloudflare/vite-plugin` `1.47.0`、Wrangler `4.114.0` 和 `fast-uri` `3.1.4`。
- 发布构建完整成功；线上主地址返回 HTTP 200，加载的哈希资源包含 `quiz-option-row--with-next` 与 `quiz-next-button--inline`。真实浏览器在 375×667 和 768×1024 下均无横向溢出，页面控制台没有应用 error。
- 本次只更新 Sites，没有重新部署独立 Cloudflare Workers、切换其正式流量或修改任何 D1 schema。正式 Workers、挑战 Preview 与 Sites 仍是三条独立运行线；完整边界见 `docs/handoffs/2026-07-28-sites-v21-challenge-inline-next-dependency-release.md`。

## 2026-07-28｜依赖安全补丁完成验证（随后随 Sites V21 发布）

- 已按独立安全切片升级 `next`／`eslint-config-next` 至 `16.2.12`，React 三件套至 `19.2.8`，PostCSS 至 `8.5.23`，`@cloudflare/vite-plugin` 至 `1.47.0`，Wrangler 至 `4.114.0`，并在父依赖允许范围内更新 `fast-uri` 至 `3.1.4`。`package.json` 与 lockfile 审查未发现批准范围外的直接依赖变化、异常删除或 peer dependency 冲突。
- 完整 `npm audit` 从迁移时的 17 个 high package nodes 降至 11 个，critical 为 0；`--omit=dev` 只剩 `next` 与其 optional `sharp@0.34.5` 形成的同一条 high 链，`--omit=dev --omit=optional` 为 0。ESLint／brace 工具链仍需等待兼容的非 major 修复；未运行 `npm audit fix --force`，也未接受 audit 建议的异常 Next 降级。
- Cloudflare 工具链的 Miniflare 已使用嵌套 `sharp@0.35.2`；Next 的 optional 范围 `^0.34.5` 不接受 `0.35.x`，因此保留 `sharp@0.34.5`，没有进行越界 override。Sites bundle 中的 `react-server-dom-webpack` 为 `19.2.8`，且未打入 `sharp`、`fast-uri`、`.node` 或 `.wasm` 文件。
- 机械质量门通过：应用测试 129 项（126 pass、3 个按设计 skip）、lint、typecheck、Sites build、Cloudflare build 和 `git diff --check`。构建只有既有的大 chunk／动态路由分类提示，以及沙箱阻止 Wrangler 把 debug log 写到工作区外的提示；两个构建均完整产出并以 0 退出。
- 补充来源门中，Python 测试为 21 pass、6 个 official PDF fixture skip；`test:full-source` 的 2 项和 `test:selection-source` 的 1 项只因当前活跃仓库未提供私有文件 `data/derived/private/cambridge-a2-2025-entries.json` 而未通过，其余断言全部通过。未从旧备份复制或改写私有来源文件。
- 本地生产构建在 375×667 与 768×1024 下均无横向溢出；真实完成档案创建，并进入 80 题测评第 1 题和第 1 关词义题，页面控制台 0 error/warn。本机预览未连接 D1，云端不可用提示按设计出现，学习流程保持可用。
- 该安全切片完成时没有修改业务代码、D1 schema、Cloudflare 流量、公开地址或历史 Sites Version，也没有保存、上传或部署新版本。随后在用户单独确认发布后，精确提交 `c1d0682` 被保存并公开部署为 Sites Version 21；独立 Cloudflare Workers 和 D1 仍未改变。实施与原始验收边界见 `docs/plans/2026-07-28-dependency-security-slice.md`。

## 2026-07-28｜核心仓库迁移到长期项目路径

- 当前唯一活跃 Git 仓库已迁移为独立 checkout：`/Users/yebill/Desktop/AI 项目/Ester_English_study`。
- 当前分支保持 `codex/christian-context-pilot`，迁移基线 HEAD 保持 `a25401b89c602520578b7e83b472a8f28b9e19df`；`origin` 继续指向 `git@github.com:yeshubiao2017-source/bible-word-quest-ket.git`，`upstream` 继续指向 `https://github.com/kiku-jw/bible-quiz-kids.git`。
- 新仓库从旧 Git common repository 完整复制对象、11 个本地分支和 `sites-v8-stable` tag，再检出当前开发分支；迁移后是普通独立仓库，不再依赖旧 linked worktree 的绝对路径。
- 迁移审计发现 `/private/tmp/bible-ket-christian-context-pilot` 再次缺少 52 个 tracked 文件，同时保留 1 个已批准的 `README.md` 修改。新仓库按精确 HEAD 恢复全部 300 个 tracked 文件，只保留并补充已批准的文档修改；没有把意外缺失误记为产品删除。
- 迁移前的 linked worktree、旧 Git common repository 和项目入口仓库暂不删除、不清理，作为可恢复备份与路径指针保留；后续开发和发布只能从新路径进行。
- 本次只迁移本地 Git 仓库和路径记录，没有修改代码、D1 schema、Cloudflare 流量、公开地址或任何历史 Sites Version。
- Git 机械核验：新仓库 `git fsck --full` 通过；分支、tag、HEAD、remotes、300 个 tracked 文件和关键 Cloudflare／应用文件均已核对。
- 新路径质量门通过：应用测试 129 项（126 pass、3 个按设计 skip）、lint、typecheck、production build 和 `git diff --check`。
- `npm ci` 成功，但当前 registry 审计报告 17 个 high severity 依赖项，与 2026-07-23 的 0 vulnerabilities 历史基线不同。本次迁移未自动升级或强制修复依赖，需在独立依赖安全任务中评估锁文件变化和回归风险。

## 2026-07-26｜首轮挑战开放与就近“下一题”Cloudflare Preview

- 一关全部词第一次完成时，正确率达到 92% 即直接开放最终挑战；第 1 关的 25 题对应至少答对 23 题。
- 如果第一次低于 23 / 25，以后不再要求某一整轮必须答对 23 题；改为本关至少 80% 的词达到既有完全掌握状态。第 1 关对应至少 20 / 25 个完全掌握词，达到后可从关卡地图或练习结果页进入最终挑战。
- 既有完全掌握字段和排行榜计算保持兼容，但它只作为首次未达线后的补救条件。本轮没有修改 D1 schema、儿童档案、80 题测评或历史 Sites Version。
- 最终挑战按当前词语进度从弱到强抽题：本关首轮错词优先，其后优先选择同等进度下练习次数更多、较容易出错的词。23 / 25 达线时，两道错词都会进入 8 题最终挑战。
- 词义题作答后，“下一题”只保留一处：`640px` 起显示在绿色正确选项右侧，手机宽度显示在该选项正下方；底部反馈栏只显示正确／错误结果。排序题作答后仍保留可访问的继续按钮，Enter／Space 快捷键逻辑未改变。
- 四个中文选项文字已改为水平居中；左侧数字和右侧正确／错误状态图标使用等宽网格位置，未作答时也保留透明占位，因此文字不会因状态图标出现而左右跳动。
- 自动验证通过：应用测试 129 / 129、lint、typecheck、Sites build 和 `git diff --check`。本地生产页面在 375×667 与 768×1024 下均无横向溢出；iPad 布局中正确选项与按钮同高并列，手机布局中按钮紧贴正确选项下方；页面控制台 0 error/warn。
- 精确内容提交 `c8533931d00b28b8f4f541180a1a24796a5aecbc` 已推送到 GitHub `origin/codex/christian-context-pilot`，并用 `wrangler versions upload` 上传为不接管正式流量的 Cloudflare Worker Preview：<https://challenge-test-bible-word-quest-ket.yeshubiao2017.workers.dev>。正式 Workers 地址和 Sites Version 10–20 均未替换、覆盖或删除。
- Preview Worker Version ID 为 `02dc069d-7ca0-458b-98d2-4879550c5235`。Preview 线上首页可正常加载；`GET /api/cloud/leaderboard` 返回 `200`；375×667 下无横向溢出，页面自身没有 console error/warn。
- Preview 与正式 Workers 共用独立 Cloudflare D1 `bible-word-quest-ket-db`，并非隔离测试数据库；在 Preview 创建的测试档案属于真实云端记录。Preview 与正式地址是不同浏览器 origin，本机 `localStorage` 不会自动互通。
- 当前跨设备能力只支持单向交接：旧设备先等待“已保存到本机和云端”并停止作答，新设备再使用恢复码读取完整快照。客户端启动时会自动上传本机快照，服务端不合并并发快照，因此暂不支持两台设备同时答题或安全地频繁来回切换。
- 2026-07-26 收尾审计发现当前 checkout 的 `.git` 链接和 204 个 tracked 文件已从磁盘消失，但分支提交、Git worktree 登记和 `origin/codex/christian-context-pilot` 跟踪引用仍指向 `ca1df296b97e628cf44eb86f1ecffd9887df9f7b`。已从该精确提交恢复 Git 链接与全部缺失 tracked 文件；没有删除依赖、构建产物、历史 worktree 或临时文件。实施与验收定义见 `docs/plans/2026-07-26-first-pass-challenge-and-inline-next.md`。

## 2026-07-23｜档案永久删除与独立 Cloudflare Workers 已公开发布

- 家长工具新增当前档案的永久删除入口：必须输入准确档案名确认，并使用该档案自己的恢复码在服务端鉴权。服务端批量删除该档案的答题事件和云端档案；只有云端成功后才清除本机档案、恢复码与待同步事件，云端不可用时完整保留本机数据。
- UI 明确提示删除后无法恢复；如果其他设备仍保存同一档案，也必须分别删除，避免再次同步上传。没有增加账号、公开档案列表、昵称查询、管理员通用删除接口或 D1 schema。
- 已从精确内容提交 `225a8380b71d6f90a8051cfd45b94afc9bbc3e14` 保存并公开部署 Sites Version 20：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。访问模式继续为 `public`；Version 10–19 均完整保留。
- 截图中的 `du` 测试档案已从当前浏览器和 Sites 云端删除；页面显示本机与云端删除成功，生产 Worker 日志确认 `POST /api/cloud/delete` 为 `200`、`outcome: ok`。既有 `线上验收` 档案继续保留。
- 同一提交另以 Cloudflare Workers + Static Assets 和独立 D1 并行发布：<https://bible-word-quest-ket.yeshubiao2017.workers.dev>。两个既有 migration 均已应用，无待应用 migration；没有复制 Sites D1 或浏览器 `localStorage`。
- 新 Workers 地址真实完成临时档案创建、云端同步、恢复、空排行榜读取、永久删除和删除后恢复失败复验；临时档案随后已清理，远端 D1 最终为 0 个档案、0 条答题事件。
- 新地址在 375×667 与 768×1024 下均无横向溢出，最小可见按钮高度为 52px。页面自身没有 console error/warn；记录到的 warning 均来自浏览器扩展。
- 自动质量门：应用测试 128 / 128、云端测试 10 / 10、UI 测试 11 / 11、full source 13 / 13、Python 来源测试 27 / 27、lint、typecheck、Sites build、Cloudflare build、难度运行时核对、全课程来源元数据审计和 `git diff --check` 全部通过。
- 本机命令行通过当前代理访问 `workers.dev` 时出现 LibreSSL TLS handshake failure，因此未把该 `curl` 结果用作上线证据；真实 Chrome 页面、Wrangler 成功发布和远端 D1 只读检查均通过。完整交接见 `docs/handoffs/2026-07-23-sites-v20-cloudflare-workers-profile-deletion-release.md`。

## 2026-07-23｜80 题分段词汇测评已公开发布为 Sites Version 19

- 已把固定 50 题测评升级为 80 题课程内词义测评：4 组 × 20 题，五个难度带依次为 12、12、16、20、20 题；每组依次包含 3、3、4、5、5 题，较难的第 4–5 带合计占 50%。
- 原 50 个代表题全部保留；同一难度带内按课程顺序首尾配对并分散到四组，避免后组机械地更难，保证四组可用于疲劳比较。
- 第 20、40、60 题后显示休息页，可回到关卡地图并从保存边界恢复。预计每组约 6–9 分钟，净作答约 24–36 分钟；含建议休息通常约 30–45 分钟，不要求孩子一次连续完成。
- 结果页提供总分、百分比、五段成绩、四组表现、连续掌握等级、推荐起始关和疲劳提示；五带掌握线分别为 10／12、10／12、13／16、16／20、16／20。结果只代表课程情境支持下的接受性词义表现，不是标准化英语证书。
- 旧 50 题未完成 session 会安全清除；旧完成结果在新 80 题完成前继续使用，完成新测评后转为独立历史记录。档案、词卡进度、皇冠和已解锁关卡不回退。
- 没有修改 D1 schema。离线累计答题事件改为每批最多 100 条同步，且测评答案只有在点击“下一题”后才与分数一起进入保存和上传队列。
- 自动验证通过：应用测试 124 / 124、UI 测试 10 / 10、云端测试 9 / 9、selection source 6 / 6、full source 13 / 13、Python 来源测试 27 / 27、lint、typecheck、production build、难度运行时核对、全课程来源元数据审计和 `git diff --check`。
- 加权蓝图使用 placement version 5；未发布的五带等量 version 4 result／draft 会安全清除，已转存的旧 50 题历史结果继续保留。本地 production preview 已真实完成 80 题：未点击“下一题”的答案不计分、刷新恢复、第 20／40／60 题休息页、暂停后恢复、完整结果持久化和重新测评均通过；375×667 与 768×1024 的题目页、休息页、结果页均无横向溢出，浏览器控制台无应用 error/warn。旧 50 题历史兼容继续以存储迁移和 UI 自动测试为证据。
- 已从精确源码提交 `c4108a417027a36f2a5b2614e914b4d9146d03c9` 保存并公开部署独立 Sites Version 19：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。访问模式继续为 `public`，没有修改 D1 schema 或访问策略；Version 10–18 均完整保留。
- 线上真实浏览器使用既有验收档案确认状态为“已保存到本机和云端”，并以该档案的家长恢复码成功恢复；匿名排行榜显示预期空榜。Worker 日志确认 `POST /api/cloud/sync`、`POST /api/cloud/recover` 与 `GET /api/cloud/leaderboard` 均为 `200`、`outcome: ok`，站点自身控制台 0 error/warn。实施定义见 `docs/plans/2026-07-23-80-question-placement.md`，发布交接见 `docs/handoffs/2026-07-23-sites-v19-80-question-placement-release.md`。

## 2026-07-23｜无文字头像选择器已公开发布为 Sites Version 18

- 新建档案的头像选择区现在视觉上只显示可选头像卡片：不再显示“选择学习伙伴”、女孩／男孩／伙伴分组标题、说明文字或头像名称。
- 12 张头像资源、三类选择顺序、点击选中、`aria-pressed`、屏幕阅读器的头像与分组名称，以及既有／旧版头像 ID 兼容性均保持不变；没有修改儿童档案、D1 同步、答题导出或匿名排行榜。
- 发布前通过 UI 测试 9 / 9、应用测试 121 / 121、全来源核对 13 / 13、Python 来源测试 27 / 27、lint、typecheck、生产 build、难度运行时核对、全课程来源元数据审计与 `git diff --check`。本机生产浏览器在 375×667 下确认 12 张头像卡片无可见文字、可正常选择且无横向溢出，控制台无 error/warn。
- 已从精确源码提交 `2aae44279cfd479b9fb720bd227c0674c1198cb8` 保存并公开部署独立 Sites Version 18：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。Version 10–17 均完整保留，访问模式继续为 `public`。
- 首次附带发布包的版本保存未完成且版本历史仍停留在 V17；随后用已推送的同一精确源码提交由 Sites 构建保存成功，再部署为 V18。发布交接见 `docs/handoffs/2026-07-23-sites-v18-avatar-picker-label-free-release.md`。

## 2026-07-23｜匿名闯关排行榜已公开发布为 Sites Version 17

- 完成第 10 关并获得该关皇冠的档案会在下一次云端同步后默认进入匿名排行榜；排序依次为最高已通关关卡、掌握词数和匿名代号，固定最多显示 20 名。
- 排行榜公开响应只包含名次、系统生成的匿名代号、头像、最高关卡和掌握词数。儿童档案名、恢复码、原始／可逆档案 ID、完整快照和答题明细不会返回；同步、恢复和导出端点继续使用每档案恢复码隔离。
- D1 migration 只增加匿名代号、资格、最高关卡、掌握词数及固定排序索引；分数由服务端从已验证档案快照计算，客户端没有可直接提交排行榜分数的字段。旧档案在下一次正常同步时补齐匿名榜字段。
- 发布前通过应用测试 121 / 121、UI 测试 9 / 9、云端测试 7 / 7、全来源核对 13 / 13、Python 来源测试 27 / 27、lint、typecheck、生产 build、难度运行时核对、全课程来源元数据审计、D1 migration 新库验证和 `git diff --check`。
- 已从精确源码提交 `d7936fd6d88b5460fea64634fb78db5eb04c706c` 保存并公开部署独立 Sites Version 17：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。Version 10–16 均完整保留，访问模式继续为 `public`。
- 线上 API 返回有效 allowlist 结构；当前没有已完成第 10 关的档案，因此空榜为预期。真实浏览器在 375×667 验证排行榜、空榜提示、关卡地图、12 个 384×384 头像资源、三类头像分组和无横向溢出；公开页面继续不显示管理员审阅入口。
- 发布包上传超时且未产生版本；核对版本历史后，改由已推送的同一精确源码提交保存并由 Sites 构建成功。发布交接见 `docs/handoffs/2026-07-23-sites-v17-anonymous-leaderboard-release.md`。

## 2026-07-23｜男女孩与拟人化伙伴头像已公开发布为 Sites Version 16

- 新建档案头像重组为 4 个女孩、4 个男孩和读书小羊、和平鸽、小狮子、小驴 4 个拟人化学习伙伴；12 张原创卡通图均为项目内 384×384 优化资源，不使用真实儿童照片或外部图片链接。
- 档案选择页按三组展示头像；档案卡和学习主页统一显示同一图像。V13 的 6 个不再可选头像 ID 继续兼容，既有档案不会因选择列表缩减而损坏。
- 头像数量、分组、资源存在性和旧 ID 兼容测试已加入；发布前通过应用测试 116 / 116、UI 测试 8 / 8、lint、typecheck、生产 build、全来源核对 13 / 13、Python 来源测试 27 / 27、难度运行时核对、全课程来源元数据审计和 `git diff --check`。
- 已从精确源码提交 `a4d22003d20f7c49e5d5db79efb848914b207799` 保存并公开部署独立 Sites Version 16：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。Version 10–15 均完整保留，访问模式继续为 `public`；没有修改 D1 schema、恢复码、档案隔离或答题导出规则。
- Version 16 不单独等待人工验收；按用户要求继续在其上开发 Version 17 匿名排行榜。发布交接见 `docs/handoffs/2026-07-23-sites-v16-balanced-avatar-release.md`。

## 2026-07-23｜答题页 P0 视觉修复已公开发布为 Sites Version 15

- 已按 UI 改造 brief 修复答题选项颜色语义：未作答四项统一为中性灰；答错时所选项显示红色，正确答案同时显示绿色，其余选项弱化。
- 答题页现使用紧凑 sticky header、题目计数与可访问进度条；“返回功能首页”已改为弱化的“返回关卡地图”图标按钮。目标单词与朗读按钮成为同一视觉焦点。
- 作答后反馈与“下一题”固定在视口底部；支持数字键 `1`–`4` 选答案，以及 `Enter` / `Space` 进入下一题。`prefers-reduced-motion` 会关闭非必要动画。
- 自动验证通过：应用测试 115 / 115、lint、typecheck、生产 build、难度运行时核对、强制来源核对 13 / 13 与 `git diff --check`。
- 本地生产浏览器在 375×667 复核：未作答边框为灰色；红色错误项与绿色正确项完整同屏；底部反馈和下一题无需滚动即可看到；数字键作答及 Enter 前进到 2 / 25 正常；页面无横向溢出，控制台 0 error/warn。
- 已从精确源码提交 `cfd3015baff6816e581c498e6a3eb5f28356ea94` 保存并部署公开 Sites Version 15：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。Version 10–14 均完整保留，未覆盖或删除；访问模式继续为 `public`，没有修改 D1 schema 或学习记录规则。
- 线上真实浏览器复核确认新 sticky header、1 / 25 进度条、中性未作答选项、红色错误项、绿色正确项与固定“下一题”反馈均已生效；页面控制台 0 error/warn。头像重组和匿名排行榜分别留待后续 Version 16、Version 17。
- 计划与验收定义见 `docs/plans/2026-07-23-v15-quiz-ui-p0.md`；发布交接见 `docs/handoffs/2026-07-23-sites-v15-quiz-ui-p0-release.md`。

## 2026-07-22｜管理员审阅入口已从公开页面关闭，发布为 Sites Version 14

- 已从精确源码提交 `5918a40685b411bad47e1b55b5a90b109a25a6e1` 保存并部署新的公开 Sites Version 14：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。Version 10–13 均完整保留，未覆盖或删除。
- 档案选择页不再显示“管理员审阅”说明、展开区或打开按钮；儿童档案、课程学习、家长恢复码与导出工具保持不变。内部审阅实现暂时保留，但公开用户没有入口进入。
- 发布前通过：应用测试 115 / 115、lint、typecheck、生产 build、难度运行时核对、强制来源核对 13 / 13、Python 来源测试 50 项和 `git diff --check`。线上复核确认两个既有档案与家长工具仍显示，管理员审阅文本不存在，页面控制台没有站点 error/warn。
- 交接见 `docs/handoffs/2026-07-22-sites-v14-hide-public-admin-review.md`。

## 2026-07-22｜儿童头像、双端学习记录和答题导出已公开发布为 Sites Version 13

- 已从精确源码提交 `d708bdd8c0b47d4d46f06de8d40f962ad6df53f3` 保存并部署新的公开 Sites Version 13：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。Version 10、11、12 均完整保留在版本历史中，未被覆盖或删除。
- 档案页现有 12 个原创、非真人学习伙伴：8 个不同外观的女孩角色，以及小羊、和平鸽、彩虹、方舟 4 个圣经主题伙伴。单个设备仍最多三个档案，每个档案的测评、进度、皇冠、掌握度和答题事件均独立。
- 学习记录采用“双端保存”：本机即时保存继续支持离线学习，D1 云端保存最小化的档案快照和答题事件。每档案使用随机家长恢复码；云端只保存其 SHA-256 摘要，不提供公开档案列表、排行榜、昵称搜索或通用数据查询。
- 家长工具可导出一个包含“全部答题记录、答对记录、错题记录、错题汇总”的 ZIP，也可分别下载答对、错题和错题汇总。管理员审阅不写入儿童答题记录。
- 线上真实浏览器已创建两个独立档案，完成答对/答错记录，确认状态为“已保存到本机和云端”，并成功触发 ZIP 下载；线上页面控制台没有站点 error/warn。此前本地生产预览还验证了 12 头像、双档案切换及 768×1024 无横向溢出。
- 发布前完整质量门通过：应用测试 115 / 115、强制私有来源核对 13 / 13、Python 来源测试 50 项、难度运行时核对、lint、typecheck、生产 build 与 `git diff --check`。构建仅保留既有 chunk 体积和动态路由分类提示。
- `npm audit --audit-level=high` 当前仍报告来自 `fast-uri` 与 `sharp` 上游链的 16 个 high，且报告中无可用修复；该依赖问题继续独立跟踪，未与本轮儿童记录/界面功能混合处理。
- 完整交接见 `docs/handoffs/2026-07-22-sites-v13-public-cloud-records-release.md`；实施和验收定义见 `docs/plans/2026-07-22-v13-public-cloud-records-and-child-ui.md`。

## 2026-07-22｜全课程来源元数据审计与词义对齐已私有发布为 Sites Version 12

- 已从精确内容提交 `09f1c01732dec0a3ddad874fbdec7bf575da9250` 保存并部署新的私有 Sites Version 12：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。Version 10 与 Version 11 均完整保留在版本历史中。
- 全课程 1,727 个题目变体的来源 master、selection 与运行时逐题联结均通过；1,722 张学习卡、source stable ID、question/card ID、关卡、测评与儿童本机进度语义均未改变。
- 已按确认修订 `a2-excuse` 的“原谅某人”句法、`a2-secretary` 的政府部门负责人中文义，以及 `a2-thanks` 的感叹语词义/中文义。`unhappy::n` 保留为官方 PDF 第 22 页来源字面 POS 例外，教学上按 adjective 解释。
- 发布前通过：应用测试 111 / 111、强制私有来源核对 13 / 13、Python 来源测试 50 项、全课程来源元数据审计（0 个机械不一致）、难度运行时核对、lint、typecheck、生产 build 与 `git diff --check`。构建仅保留既有 chunk 体积和动态路由分类提示。
- Sites 部署状态为 `succeeded`；访问模式继续为 `custom`，仅既有所有者、0 个允许群组。没有创建账户、修改访问权限或覆盖旧版本。
- 发布包上传曾超时；最终由已推送的同一精确源码提交直接保存并由 Sites 构建成功。当前 `npm audit --audit-level=high` 的 6 个 high（`fast-uri` 可常规修复、`sharp` 需 breaking 强制路径）继续独立跟踪，不将其表述为依赖审计通过。
- 完整审计证据见 `docs/audits/2026-07-22-full-course-source-metadata-audit.md`，交接见 `docs/handoffs/2026-07-22-sites-v12-source-metadata-audit-release.md`。

## 2026-07-21｜Level 31–49 圣经导向情境已私有发布为 Sites Version 11

- 已从精确源码提交 `6ae029fb3084980265d23089dc8ff1df1c3bf05a` 保存并部署私有 Sites Version 11：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。Version 10 仍完整保留在版本历史中。
- 发布前完整质量门通过：应用测试 109 / 109、强制私有来源核对 13 / 13、Python 来源测试 50 项（44 pass、6 个官方 PDF fixture skip）、难度运行时核对、lint、typecheck、生产 build 与 `git diff --check`。
- Level 31–49 的 822 题保持 267 条 `bible-story`、500 条 `christian-life`、55 条 `faith-life`；767 条（93.3%）具有明确圣经导向。没有改变 Cambridge 稳定 ID、关卡排序、测评、儿童本机存档、皇冠/解锁或管理员审阅隔离语义。
- Sites 部署状态为 `succeeded`；发布后复核线上最新版本为 11，访问模式仍为 `custom`，仅 1 名既有允许用户、0 个允许群组。没有创建账户或修改访问权限。
- `npm audit --audit-level=high` 仍报告当前上游依赖树中无可用修复版的 high advisories；Sites 发布包只包含 `dist` 与 hosting 配置，未包含对应的 `node_modules`、`sharp`、`fast-uri` 或 `libvips` 运行文件。本次将其记录为私有发布的已知依赖例外，不表述为审计通过。

## 2026-07-21｜Level 31–49 圣经导向情境扩展已完成，Version 10 继续冻结

- 已将已确认的三层情境写入运行时：具体且准确的圣经事件显示“圣经情境”；现代基督徒家庭、教会、主日学、服事与 Bible-history learning 显示“基督徒生活情境”；关联会失真的项目保留“生活情境”。同形异义以当前 `sense`/`meaningZh` 为准。
- Level 31–49 的 822 题现在为 267 条 `bible-story`、500 条 `christian-life`、55 条 `faith-life`；767 条（93.3%）具有明确圣经导向。`cloudy`、`curtain`、`neighbour` 因故事关联会失真，已明确保留为基督徒生活而非伪造故事事实。
- 新增集中式 Christian-life 覆盖、Bible/Christian 冲突拒绝、32 条词义对齐回归和分类数量快照；没有改变 Cambridge 选词稳定 ID、关卡、测评、儿童本机存档、皇冠/解锁或管理员审阅的隔离语义。
- 发布前已补齐忽略提交的私有来源夹具并复跑：应用测试 109 / 109、强制私有来源核对 13 / 13、Python 来源测试 50 项（44 pass、6 个官方 PDF fixture skip）；lint、typecheck、生产构建、难度运行时核对和 `git diff --check` 均通过。当前上游依赖的 `npm audit` 仍报告无修复版 high 风险，未被掩盖。详细记录见 `docs/audits/2026-07-21-level-31-49-christian-directed-context-expansion.md`。
- 本地生产管理员抽查已确认 Level 31 的两种标签和答题继续、Level 45 的故事来源、Level 49 的基督徒生活来源、刷新稳定与 768×1024 无横向溢出；浏览器没有应用 error/warn。用户随后明确授权发布，内容现已形成私有 Sites Version 11；Version 10 和原仅所有者访问策略均保留。

## 2026-07-21｜Level 37 基督徒生活情境试点已确认，后续开发开始

- 用户已确认三类内容风格可以继续：具体且准确的圣经事件显示“圣经情境”；现代教会、基督徒家庭、主日学、服事与圣经历史学习显示“基督徒生活情境”；不自然的关联保留“生活情境”。
- 已保存独立试点：Level 37 的 40 题为 12 条圣经故事、28 条基督徒生活、0 条普通生活；`follow=关注` 保留社交媒体词义，`quarter` 与 `collect` 的英文释义错配已修正。
- 试点通过 103 项应用测试、50 项 Python 构建器测试、lint、typecheck、生产构建及本地管理员页面抽查；详细证据见 `docs/audits/2026-07-21-level-37-christian-context-pilot.md` 与 `docs/handoffs/2026-07-21-level-37-christian-context-pilot-confirmed.md`。
- Sites Version 10 继续冻结且未修改；下一步按当前运行时 question ID 审计并分批处理 Level 31–49，完整质量门后再由用户决定私有发布。

## 2026-07-21｜Level 1–49 词长优先课程已私有发布为 Sites Version 10

- 冻结的 Sites Version 9 未改动，仍保留在版本历史中；新运行时在独立分支 `codex/difficulty-order-runtime` 实施，并从精确源码提交 `de25718` 保存为私有 Sites Version 10：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。
- 候选分数使用 55% 字母数、25% 多词/phrasal verb、10% 多义负担和 10% 原关卡稳定性先验；词形结构合计占 80%。Version 9 基线与候选的关卡-字母数相关性从 0.211 提高到 0.871；相邻关中位字母数下降从 14 处降至 6 处，五个大等级的中位字母数为 3/4/5/7/9，消除了原 Level 31–40 的词长低谷。
- 1,727 个题目变体、1,722 张卡及全部 `gameCardId`、`gameQuestionId`、`sourceStableId` 均完整保留；49 关容量仍为 25×10、30×10、35×10、40×10、50×8、22。运行时逐卡映射由 `verify:difficulty-runtime` 锁定到已批准候选。
- 五段测评代表词已随新排序重选为各 10 题、共 50 个不重复卡片。因为旧测评使用旧代表词，课程会安全清除旧版 placement result 和未完成 session；儿童的词卡掌握度、复习记录、皇冠和已解锁关卡则继续保留。
- 历史候选产物保留在 `data/derived/level-difficulty-candidate.json`、`data/derived/level-difficulty-changes.tsv` 与 `docs/audits/2026-07-21-level-difficulty-candidate.md`，对应 Version 9 基线；已应用的运行时使用 `pixi run npm run verify:difficulty-runtime` 防止映射漂移。
- 质量门通过：前端/领域测试 102 pass（本机完整私有来源 fixture 已就绪）；Python 50 项完成（44 pass、6 个官方 PDF fixture skip）；强制完整来源核对 13/13；lint、typecheck、生产 build、依赖审计 0 vulnerabilities 与 `git diff --check`。本地生产浏览器已确认管理员审阅显示 49 关，能进入新第 1 关 `son` 与第 49 关 `all sorts of`，且无应用 error/warn。
- 发布使用已有的仅所有者访问策略；没有新增用户、群组或公开访问。平台部署状态为 succeeded。

## 2026-07-21｜A 类圣经故事情境改写已私有发布，等待线上验收

- 在冻结基线 `sites-v8-stable` 外的独立分支 `codex/bible-story-context-rewrite` 完成首批故事情境改写；原 Version 8 保持可追溯，新的内容已独立保存为 Version 9。
- 经审计的 427 条 A 类候选中，325 条已逐条对齐目标词义、故事事实、原创儿童英语句与具体经文；102 条因同形异义、现代义、词典对齐问题或低辨识度功能词而保留生活/信仰情境。
- 运行时 `bible-story` 题目从 250/1,727（14.5%）提升到 575/1,727（33.3%）；原有 Level 1–10 内容及所有词表、中文释义、关卡、测评和儿童档案规则保持不变。
- 新增统一运行时覆盖层，使每条审核通过的改写同时更新英文情境、`contextKind`、`storyId` 和 `reference`；题目卡将正确显示“圣经情境”。
- 新增故事情境防回归测试，禁止非 A 类条目进入本批、要求目标词出现在句中、经文和故事 ID 完整，并锁定至少 300 条审核覆盖。
- 完整质量门已通过：`npm test` 99 / 99、lint、typecheck、生产 build、Python 44 项（6 项因官方 PDF fixture 不可用跳过）、强制完整来源核对 13/13、依赖审计（0 vulnerabilities）和 `git diff --check`。
- 本地管理员审阅已确认全部 49 关可打开；Level 21 的 `grow`、`plant` 与 Level 41 的 `broken` 均显示“圣经情境”、原创英文句与 `· simplified` 经文，答题后可继续，浏览器没有应用 error/warn。
- 已从精确源码提交 `c23c8d4` 保存并部署私有 Sites Version 9：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>。访问策略未修改，仍只有所有者、没有群组；线上管理员入口已打开并确认 49 关可审阅。
- 详细范围、排除原则、覆盖率和可复跑命令见 `docs/audits/2026-07-21-bible-story-context-rewrite.md`。

## 2026-07-20｜Level 31–49 情境清理完成，等待私有验收

- Level 31–40 的 389 条、Level 41–49 的 404 条运行时机械释义模板均已替换为原创、儿童可理解的生活/信仰情境；全课程剩余模板由 793 条降至 0。
- 运行时卡片覆盖检查为：Level 11–20 共 301 张、Level 21–30 共 351 张、Level 31–40 共 402 张、Level 41–49 共 422 张，四组均不再使用定义式模板。
- 内容质量门额外验证每张改写卡的目标词或目标短语自然出现在情境句中，并防止全课程重新引入 `In a family story ...` 或 `Mia used ...` 两类机械模板。
- 不改变 Cambridge A2 来源映射、中文词义、关卡归属、50 题可选测评、儿童档案本机存储、皇冠解锁或“管理员审阅”的隔离行为；管理员入口仍可展开并审阅全部 49 关。
- 完整质量门与私有 Sites 发布记录将在本轮最终发布后补入交接记录。

## 2026-07-20｜Level 21–30 情境清理与管理员审阅入口

- Level 21–30 的 338 条运行时机械释义模板已替换为原创生活/信仰情境；这 10 关共 351 张卡现在均不再显示定义模板。
- 全课程运行时机械释义模板由 1,131 条降至 793 条；后续只剩 Level 31–40（389 条）与 Level 41–49（404 条）。
- 档案选择页新增“管理员审阅”入口：它展开全部 49 关，可进入任一关逐题检查词义、情境、朗读和选项。
- 管理员审阅不是云端账号或儿童档案，不读取、修改或写入儿童的本机学习进度；审阅答题只在当前页面流程中生效。
- 本地真实浏览器验收已确认管理员入口、五个大等级全展开、第 21 关原创情境和返回审阅地图；页面没有应用 error/warn。

## 2026-07-20｜关卡返回与整关题数修正

- 入门测评和普通关卡的每一道题现在都显示“返回功能首页”，普通关卡不再遗漏返回上一级入口。
- 普通关卡从旧的“每轮最多 10 题”改为一次覆盖该关全部单词：第 1–10 关每关 25 题、第 11–20 关每关 30 题、第 21–30 关每关 35 题、第 31–40 关每关 40 题、第 41–48 关每关 50 题、第 49 关 22 题。
- 入门测评仍为 50 题；最终挑战仍按该关词数的 30% 抽题。本次不改变分级测试词、内容情境或挑战门槛。
- 已新增整关真实容量和返回按钮回归测试；相关前端测试、全量测试、lint、typecheck、生产构建与 `git diff --check` 均通过。

## 2026-07-20｜分级测评改为可选并清理测评情境

- 新档案不再被 50 题分级测评阻挡：首页同时提供“直接开始第 1 关”和“参加可选分级测评”，未测评档案可按皇冠规则逐关学习。
- 分级测评题目集合仍是固定 50 题，不重新分配 49 关内容；测评只提供起始关卡建议，不作为课程门槛。
- 测评中原有的 38 条机械释义模板已替换为真实儿童生活或信仰情境，并新增质量门禁止测评再次使用释义模板。
- 题目卡根据内容数据分别显示“圣经情境”或“生活情境”，不再把普通情境统一误标为圣经情境。
- 第一阶段完成时，全课程运行时机械释义模板由 1,457 条降至 1,419 条；后续批次的当前进度见 `docs/plans/2026-07-20-optional-placement-and-context-cleanup.md`。

## 2026-07-16｜Sites Version 3 完整 Cambridge A2 课程已发布

- `codex/sites-private-test` 已在冻结记录 `1a0532c` 与 Sites Version 1 功能提交 `439304d` 之后继续开发；正式本地服务所在 `feature/ket-bible-mvp`、其源码和 `3000` 端口均未改动。
- 已接入 Cambridge A2 Key 2025 词表选择清单的全部 1,727 个词义题来源，合并为 1,722 张学习卡；5 个大等级共 49 关，容量依次为每关 25、30、35、40、50 个词，最后一关 22 个词。完整来源、稳定 ID、重复词头与版权边界见 `docs/audits/cambridge-a2-2025-full-coverage.md`。
- 50 题分级测试改为每个大等级固定 10 题，显示五段成绩并推荐对应大等级和起始关；关卡地图按 5 个大等级折叠展示，第 1–49 关继续保留锁定、学习、挑战和皇冠状态。
- 本机存档升级到 version 4。旧版词汇进度与皇冠保留；旧 10 关分级结果保留为历史记录，但不会错误解锁新课程，用户需重新完成 5 段分级测试。仍只有浏览器 `localStorage`，未加入服务器存档、D1 或 R2。
- 同词异义使用共享学习卡和独立题目 ID，按该卡既往作答次数轮换题目；`boat` 的“情境句 → 单词”自动朗读、`disciples：门徒` 数据提示、4 个中文选项、点击即判题、手动“朗读单词”和简化英文版权边界均保留。
- 发布前质量门全部通过：前端/领域测试 91 / 91、Python 生成与来源测试 44 / 44、强制完整来源反向核对 13 / 13、lint、typecheck、vinext production build、`npm audit --audit-level=high`（0 vulnerabilities）和 `git diff --check`。构建仅保留既有 vinext 路由分类提示与大静态内容 chunk 提示。
- 隔离本地生产预览使用 `3005`：完整跑完 50 题并验证刷新续答、五段结果、5 个大等级边界、第 11–20 与第 41–49 关折叠区、`boat` 提示、快速切题及语音不可用降级；768×1024、1024×1366 均无横向溢出，页面无应用 error/warn。
- 精确源码提交 `73d2da628fd52609a490ccd28fd946ac127c75b5` 已推送到 Sites 独立 source branch，保存为 Sites Version 3 并以仅所有者模式部署成功：https://bible-word-quest-ket.yeshubiao2017.chatgpt.site 。访问策略复核为 1 名所有者、0 个群组。
- 私有 Sites Chrome 复验完整跑完新版 50 题，确认刷新续答、五段成绩、49 关容量、`boat` 的情境提示与 4 个中文选项；手动朗读后快速切到下一题没有串题，站点自身 error/warn 为 0。自动朗读的可听顺序继续以可注入测试作为机械证据。
- 44 MB 发布包上传通道连续两次出现网络发送失败；随后使用已经推送的同一精确源码提交保存 Version 3，由 Sites 平台成功构建并发布。该事实不影响源码一致性、私有访问范围或部署结果。
- Chrome 中既有“线上验收”档案已按 version 4 迁移并用于本轮复验；新版分级结果和第 1 关测试进度只存在该浏览器的该域名 `localStorage`。

## 2026-07-15｜Sites Version 2 自动朗读与情境词提示已发布

- 候选分支 `codex/sites-private-test` 已从冻结记录 `1a0532c`（Sites Version 1 功能发布提交为 `439304d`）继续实现；正式本地服务所在 `feature/ket-bible-mvp` 与其 `3000` 端口均未改动。
- 词义题出现时，自动朗读控制器会按“当前简化英文情境句 → 目标单词”顺序调用英式优先 Web Speech。题目呈现 key 由学习 scope、题型、索引与词 ID 组成；同一标签页内返回或刷新恢复同题不会再次自动尝试。手动“朗读单词”仍保留，并会取消当前自动序列。
- `storyGlosses` 仍是唯一的情境词提示数据来源。`boat` 题在经文卡片内、答案前显示 `disciples：门徒`；内容校验同时拒绝不在情境句中的 gloss 和与目标词重复的 gloss。
- 自动语音的注入式测试已覆盖情境句后接目标词、英式声音优先、重复 `onend`、快速切题后旧句迟到结束、API/构造器/`speak()` 不可用、存储失败和单题仅一次降级提示。浏览器自动播放的实际声音受策略影响，未把不可观察的播放结果写为成功。
- 全量机械质量门：`pixi run npm test` 71 passed / 1 source-required audit skipped，`lint`、`typecheck`、`vinext build`、`npm audit --audit-level=high`（0 vulnerabilities）与 `git diff --check` 均通过。构建仍生成 `dist/server/index.js`；仅保留既有 vinext 路由分类提示与代理环境提示。
- 在隔离的 `3004` 本地生产预览中完成档案创建、`boat` 的提示与即时答题、切至 `lake`、返回、刷新恢复和 iPad 尺寸无横向溢出检查；该浏览器不支持自动语音时显示一次非阻断提示，页面及答题流程正常，站点控制台无应用 error/warn。
- 已将精确源码提交 `8b096d1` 推送到私有 Sites 源并保存为 Sites Version 2，私有部署状态为 `succeeded`：https://bible-word-quest-ket.yeshubiao2017.chatgpt.site 。私有访问策略仍为仅所有者、无群组；线上 Chrome 复验确认 `boat` 的提示、四个中文选项、点击“船”即时正确反馈、继续到 `lake`、返回/刷新/恢复和本地存储均正常，站点控制台无自身 error/warn。
- 打包文件上传通道在本次发布时发生网络失败；随后以同一已推送源码提交保存 Version 2，由 Sites 平台成功构建并发布。该事实不影响 Version 2 的源码提交、私有访问范围或部署成功状态。
- 线上浏览器为验收创建了本机档案“线上验收”；其进度仅存在该浏览器的该私有域名 `localStorage`，不会影响 `localhost` 或正式服务。

## 2026-07-13｜Sites 私有测试版已发布并通过用户测试

- 候选分支 `codex/sites-private-test` 已将运行时从普通 Next server 构建适配为 vinext/Cloudflare Worker 构建；学习题、题库、儿童档案和 `localStorage` key `bible-vocabulary-state` 均未改变，未加入账号、D1/R2 或服务器端进度。
- 新增 `.openai/hosting.json`、`vite.config.ts`、`config/sites-vite-plugin.ts` 与 `worker/index.ts`；`pixi run npm run build` 已生成 `dist/server/index.js` 和 `dist/.openai/hosting.json`。
- 本地生产运行时 `http://localhost:3004/` 已完成真实浏览器验证：创建临时档案“站点验证”，第 1 题 `boat` 选择“船”即显示正确反馈；点击“继续”并刷新后首页显示“继续测评 · 已完成 1 / 50 题”，控制台无 error/warn。
- 已将源码提交 `439304d` 保存为私有 Sites Version 1 并成功发布；用户已完成当前线上版本的实际测试，作为下一轮改动前的冻结基线。
- 私有站点只允许创建者访问；新 Sites 域名与 `localhost` 是不同 origin，因此首次上线不会继承本机已有进度；同一线上域名内的学习进度仍只保存在该浏览器本机。
- 下一项需求已单独移交：题目出现时自动依次朗读简化经文与目标单词，并为超出 KET 核心范围的情境词显示中文提示；详见 `docs/handoffs/2026-07-13-sites-v1-before-autoread.md`。本轮冻结版本不直接改动该行为。

## 2026-07-13｜250词版本已本地合并，正式地址完成最小浏览器验收

- 已完成 250 个游戏词、10 关 × 每关 25 词，以及每关固定 5 个代表词组成的 50 题测评；所有游戏词均有 Cambridge A2 Key 2025 官方词表 stable ID 映射。
- 已完成 version 3 本地存档：新档案先进入功能首页；测评可返回、刷新后续做；未点击“继续”的答案不会保存或重复计分。
- 已完成官方 PDF 的可重跑提取器、来源 manifest、聚合审计、250词选择清单和 250 条圣经情境内容。PDF 与完整索引不提交 Git。
- 已完成 250 词运行时接入、25词关卡规则与内容验证。本轮新鲜源码门禁：`npm test` 62/62、lint、typecheck、build、27 项 Python 词表审计测试、选择来源审计、`npm audit --audit-level=high` 与 `git diff --check` 均通过。
- 覆盖与版权边界见 `docs/audits/cambridge-a2-2025-coverage.md`；开源产品参考与许可证边界见 `docs/references/open-source-vocabulary-apps.md`。
- 已将 `codex/ket-50-word-fast-slice` 非破坏性本地合并到 `feature/ket-bible-mvp`（merge commit `900e7ce`），重新构建并重启正式 `3000` 服务；HTTP 请求成功返回新版 A2 Key 词义学习元数据。
- 已在真实浏览器打开 `http://localhost:3000/`：10 个关卡均显示“25 个词”；进入第 1 题 `boat`、选择“船”、得到“回答正确”；点击“返回功能首页”后回到首页并显示“继续测评 · 已完成 0 / 50 题”。这确认未点击“继续”的本题不会被保存或计分。
- 浏览器应用自身未记录 error/warn；浏览器控制工具另有一条与页面无关的 Statsig 网络失败诊断。未推送远端，未清理 worktree。
- 候选分支 `codex/instant-answer-ui` 已完成词义题即时判题：选择即显示反馈并锁定选项；移除了“检查答案”和“朗读情境句”，保留“朗读单词”。在 `http://localhost:3003/` 的真实浏览器中，选择 `boat` 的“船”后立即得到正确反馈，页面无横向溢出且控制台无 error/warn；随后已合并并在正式 `3000` 完成复验。
- 已将 `codex/instant-answer-ui` 合并至正式分支（merge commit `a6e8c89`），并在 `http://localhost:3000/` 重新验证：进入测评第 1 题 `boat` 后，页面仅保留“朗读单词”；选择“船”即显示“回答正确”、锁定四个选项并显示“继续”。浏览器控制台无 error/warn；正式服务 HTTP 请求返回 `200`。

## 已完成

- 从 `kiku-jw/bible-quiz-kids` 的 `ccf4580` 创建正式底座。
- 保留上游 MIT `LICENSE`。
- 创建 `feature/ket-bible-mvp` 分支。
- 使用 pixi 固定 Node.js 22 环境并完成 `npm ci`。
- 当前依赖安全基线为 Next.js 16.2.12 与 React 19.2.8。
- 使用 Next.js 16 官方 flat config 接入 `core-web-vitals` 与 TypeScript ESLint 规则。
- 将直接和传递 PostCSS 统一到 8.5.23；当前完整审计的剩余项另见顶部 2026-07-28 依赖安全记录。
- 上游生产构建可以生成静态页面，并会真实执行 TypeScript 检查。
- 使用 pixi 查询并固定兼容 Node.js 22 的 `tsx` 4.23.0，新增统一 TypeScript 测试入口。
- 从已验证原型逐字段迁移 12 个 A2/KET 词、3 个 B1/PET 挑战词和一段故事听力；内容对象及嵌套数组/对象均已冻结。
- 新增防御性内容校验，畸形词库、拼读数据和听力引用均返回稳定错误数组，不抛出 `TypeError`。
- 新增 4 个内容模型测试，覆盖批准词表、`boat` 拼读题、故事听力复用和畸形输入。
- 根据质量复核强化内容校验：稀疏数组不再跳过 holes，hostile getter 安全降级，中文选项保持唯一，目标词索引与重复错误保持稳定，并改用 ASCII 英文整词匹配。
- 修复多个不同 target ID 映射同一缺失单词时的重复听力关联错误，同时保留 unknown ID 各自的原始索引错误。
- 从最终审查原型逐行为准迁移儿童档案、词义/拼读双轨测评、四轨掌握度与自适应选词纯逻辑；档案最多 3 个，四轨按 1/3/7 个 UTC 日复习。
- 新增 prototype-key 安全保护：档案和单词 ID 只认 own property，`toString`、`constructor`、`__proto__` 不会误命中或污染 `Object.prototype`。
- 新增 6 个领域逻辑测试，覆盖档案隔离与不可变更新、四轨掌握度、双轨测评阈值、三类题目、自适应难度限制、到期优先和无候选错误；完整测试累计 10 个。
- 根据质量复核强化领域输入边界：diagnostic score 与 supportLevel 必须语义一致，答题时间必须是严格合法的 ISO timestamp，Fisher–Yates RNG 必须为 `[0, 1)` 内有限数。
- 新增版本化本地存储封装，完整校验 `LearningState` v1 的档案、双轨测评、四轨进度和严格日期；读取或存档损坏时返回全新初始状态，写入与清除错误留给后续 UI 提示。
- 新增英式优先 Web Speech 封装：精确 `en-GB`、`en-GB-*`、其他英语声音依次回退；语音列表、构造器和浏览器 API 异常均稳定降级，不阻断学习流程。
- 新增 5 个平台逻辑测试，覆盖存储快照/恢复、完整 runtime schema、hostile speech API、英式声音优先级和注入式朗读；完整测试累计 15 个。
- 根据 Task 6 质量复核对齐领域、存储与浏览器契约：avatar 会 trim 且不得为空，`createdAt` 与 `answeredAt` 复用严格 ISO timestamp 校验，attempts 只接受 safe integer 并显式阻止计数溢出。
- Web Speech 公共类型现在可直接接收原生 `SpeechSynthesis` 与 `SpeechSynthesisUtterance`，同时保留可推断 fake 和 hostile runtime 防御；选中 voice 的 `lang` 只读取一次并使用同一快照完成朗读。
- 根据 Task 6 规格复审继续收紧持久化 avatar：存档只接受 `addProfile` 可产生的 canonical 非空值，纯空白或带前后空白的 avatar 均作为损坏存档恢复。
- 根据 Task 6 代码质量复审统一持久化 canonical string：profile key/id/name/avatar、activeProfileId 和 progress wordId 均拒绝纯空白及前后空白，同时保留 `Mary Jane` 这类内部空格。
- 复习日期生成会拒绝超出四位 UTC year 的结果并抛 `REVIEW_DATE_OUT_OF_RANGE`；`9999-12-30` 正确答题仍可生成并持久化 `9999-12-31`，最终日错误答题也保持可用。
- 新增纯 TypeScript 学习会话状态机，将新档案依次引导到 6 题词义测评、4 题拼读测评和学习主页；测评题按 ID 查找，不依赖词库顺序，并复用现有题目构造器与分级阈值。
- 新增四种练习模式到独立掌握轨道的映射，以及听力题 ASCII 整词遮词；畸形会话、缺失测评词和非法练习模式均返回稳定错误且不修改输入。
- 新增 3 个会话流程测试，使用真实 `WORDS`、档案和测评结果完成双轨测评，并覆盖四种题型、完整拼词 accepted spellings、遮词和 runtime 边界；完整测试累计 18 个。
- 新增 4 个无浏览器平台副作用、可静态渲染的受控触屏组件：学习题卡、档案选择、学习主页和圣经故事听力。
- 学习题卡固定将英文圣经情境置于答案控件上方；听力题作答前遮蔽目标词，拼词题按 tile index 精确禁用，超纲词中文解释只在作答后显示。
- 词义、拼读填空、完整拼词和作答后的听力题均提供不暴露答案文本的“朗读单词”按钮；听力题作答前保留“播放单词”标签并继续遮蔽目标词。
- 档案组件支持最多 3 个儿童、三种 emoji 头像及受控错误提示；学习主页按固定顺序提供四种单词练习和故事听力，并显示双轨测评等级。
- 新增 3 个服务端静态渲染 UI 测试，使用真实 `boat` 题目、`ChildProfile` 和 `LISTENING_PASSAGE`；主 `npm test` 显式收集 `.test.ts` 与 `.test.tsx`，全量门禁共 21 个顶层测试。
- 新增 React 客户端学习状态容器：首页首次渲染只显示稳定读取提示，挂载后才读取 `localStorage`；档案、词义 6 题测评、拼读 4 题测评、四种练习和故事听力现在共用一个可恢复的页面流程。
- 所有学习状态更新先保留在内存再尝试写入本机；损坏存档、存储不可用和朗读不可用均显示中文非阻断提示，不会让页面白屏或回滚孩子刚完成的答题。
- 练习题进入屏幕后保持稳定；完整拼词按 tile index 防重复和越界，听音辨词答题前遮蔽英文目标词，答题后恢复完整情境并显示超纲词解释。
- 首页元数据、中文语言标记和全局视觉已改为明亮绿色、暖白背景、粗圆角和触屏厚底反馈；保留 Nunito 并增加 macOS/Windows 中文系统字体回退。
- 已删除上游乌克兰语/俄语旧题库及其 4 个旧流程组件，移除不再使用的 `canvas-confetti` 与类型包；上游 GitHub attribution 和 MIT `LICENSE` 继续保留。
- 新增第 4 个 UI 顶层测试，锁定 hydration 前只渲染读取壳且不泄漏旧题库文本；完整测试累计 22 个。
- 根据 Task 7C 质量复核修正练习难度来源：词义与听力共用词义测评等级，拼读与完整拼词共用拼读测评等级，但四种练习的掌握度和复习日期仍分别记录到原轨道。
- 四个学习屏幕组件不再各自声明 `<main>`；页面只保留 `app/page.tsx` 的唯一主内容 landmark。存储读取 API 抛错现在显示“无法保存”类提示，只有成功读取到损坏 JSON/schema 才显示“存档格式异常”。
- 移除上游 GitHub Pages 专用的 `basePath` 和静态导出模式，开发与生产服务均可直接从 `http://localhost:端口/` 打开；新增根路径配置回归测试。
- 将不再兼容服务器构建的 GitHub Pages 发布流程改为普通 CI，自动执行测试、lint、typecheck、build 和高危依赖审计。
- 本地正式服务改由 macOS 用户级任务 `com.yebill.bible-ket-kids` 托管，避免聊天任务结束时网站进程被一并回收；运行日志写入忽略提交的 `logs/`。
- 真实浏览器已完成档案创建、6 道词义测评、4 道拼读测评、四种单词练习、反馈后 gloss、英文故事朗读和刷新恢复。
- 768×1024 与 1024×1366 两种 iPad 视口均无横向溢出，可见按钮最小高度为 52px；题目页同样无横向溢出，浏览器控制台无 error/warn。

## 已修复的上游问题

- lint：已安装兼容的 ESLint 9.39.5，以及与 Next.js 同版的 `eslint-config-next` 16.2.12；`eslint . --max-warnings=0` 为 0 errors、0 warnings。ESLint 10 与当前配置内的插件仍存在兼容边界，因此没有为消除 audit 工具链提示而进行 major 升级。
- TypeScript：已删除 `typescript.ignoreBuildErrors`，新增 `typecheck: tsc --noEmit`；`next build` 输出确认执行 `Running TypeScript`。
- 安全审计：Next.js 当前为 16.2.12，PostCSS 固定并覆盖为 8.5.23；完整审计剩余 ESLint／brace 工具链和 Next optional `sharp` 链，生产必需依赖在排除 optional 后为 0 个 high／critical。

## 2026-07-12｜当时的本地正式分支与后续验收项（历史记录）

以下内容是 2026-07-12 的阶段记录，不代表当前源码、测评题量或公开部署终态。

当时 `feature/ket-bible-mvp` 的正式本地服务为 `http://localhost:3000/`，并已完成该阶段的 HTTP 与真实浏览器最小交互验收；候选 worktree 与 `http://localhost:3001/` 仅作为开发对照，不是稳定交付地址。

当时已实施 250 词内容、官方词表映射和覆盖审计，但仍不得表述为完整 Cambridge 官方词表覆盖。完整 50 题端到端浏览器长流程、测评完成后练习／挑战路径和 iPad 视口复验在该阶段仍属于后续验收项。

## 验证记录

修复前 RED：

```text
pixi run npm ci          PASS
pixi run npm run build   PASS（但上游跳过类型检查）
pixi run npm run lint    FAIL（eslint: command not found）
pixi run npm audit       FAIL（high 1、moderate 1）
```

接入质量门后的源码 RED：

```text
pixi run npm run lint        FAIL（6 errors、4 warnings）
pixi run npm run typecheck   PASS
```

最终 GREEN：

```text
pixi run npm ci                          PASS（0 vulnerabilities）
pixi run npm run lint                    PASS（0 errors、0 warnings）
pixi run npm run typecheck               PASS
pixi run npm run build                   PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=moderate PASS（0 vulnerabilities）
git diff --check                         PASS
```

Task 4 内容模型 RED：

```text
pixi run npm run test:content FAIL（4 个测试均因生产模块尚不存在而返回 ERR_MODULE_NOT_FOUND）
```

Task 4 内容模型 GREEN：

```text
原型与 TypeScript 内容 JSON 逐字段比对       PASS（15 个词、1 段 listening passage 完全一致）
pixi run npm run test:content             PASS（4/4）
pixi run npm test                         PASS（4/4）
pixi run npm run lint                     PASS（0 errors、0 warnings）
pixi run npm run typecheck                PASS
pixi run npm run build                    PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=moderate PASS（0 vulnerabilities）
git diff --check                          PASS
```

Task 4 听力关联去重 RED/GREEN：

```text
pixi run npm run test:content FAIL（两个不同 ID 指向 boat 时，相同 missing-word 错误计数为 2）
pixi run npm run test:content PASS（4/4，相同 missing-word 错误计数为 1）
```

Task 4 质量复核 RED：

```text
pixi run npm run test:content FAIL（第 4 个顶层测试汇总 18 项边界失败：holes、重复 choices、throwing getter、target 索引/去重及 calmer 整词误判）
```

Task 4 质量复核 GREEN：

```text
pixi run npm run test:content             PASS（4/4）
pixi run npm test                         PASS（4/4）
pixi run npm run lint                     PASS（0 errors、0 warnings）
pixi run npm run typecheck                PASS
pixi run npm run build                    PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=moderate PASS（0 vulnerabilities）
git diff --check                          PASS
```

Task 5 领域逻辑 RED：

```text
pixi run npm run test:domain FAIL（6 个顶层测试均已登记，因 progress/learning 生产模块尚不存在而返回 ERR_MODULE_NOT_FOUND）
```

Task 5 领域逻辑 GREEN：

```text
pixi run npm run test:domain             PASS（6/6）
pixi run npm test                        PASS（10/10）
pixi run npm run lint                    PASS（0 errors、0 warnings）
pixi run npm run typecheck               PASS
pixi run npm run build                   PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=moderate PASS（0 vulnerabilities）
git diff --check                         PASS
```

Task 5 输入校验质量复核 RED：

```text
pixi run npm run test:domain FAIL（3/6：非法 diagnostic、answeredAt 与 RNG 均未按稳定错误拒绝）
```

Task 5 输入校验质量复核 GREEN：

```text
pixi run npm run test:domain             PASS（6/6）
pixi run npm test                        PASS（10/10）
pixi run npm run lint                    PASS（0 errors、0 warnings）
pixi run npm run typecheck               PASS
pixi run npm run build                   PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=moderate PASS（0 vulnerabilities）
git diff --check                         PASS
```

Task 6 本地存储与朗读 RED：

```text
pixi run npm run test:platform FAIL（5 个顶层测试均已登记，因 storage/speech 生产模块尚不存在而返回 ERR_MODULE_NOT_FOUND；0/5）
```

Task 6 本地存储与朗读 GREEN：

```text
pixi run npm run test:platform           PASS（5/5）
pixi run npm test                        PASS（15/15）
pixi run npm run lint                    PASS（0 errors、0 warnings）
pixi run npm run typecheck               PASS
pixi run npm run build                   PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=moderate PASS（0 vulnerabilities）
git diff --check                         PASS
```

Task 6 平台契约质量复核 RED：

```text
pixi run npm run test:domain   FAIL（5/6：空 avatar 未抛 INVALID_PROFILE）
pixi run npm run test:domain   FAIL（5/6：非法 createdAt 未抛 INVALID_CREATED_AT）
pixi run npm run test:platform FAIL（4/5：非空非法 createdAt 被当作有效存档）
pixi run npm run typecheck     FAIL（缺少 SpeechOptions，SynthesisLike/UtteranceConstructor 不支持原生类型泛型）
pixi run npm run test:platform FAIL（4/5：同一 voice.lang 二次读取后从 en-GB 漂移为 fr-FR）
pixi run npm run test:domain   FAIL（5/6：MAX_SAFE_INTEGER attempts 继续 +1）
pixi run npm run test:platform FAIL（4/5：2 ** 53 attempts 被当作有效存档）
```

Task 6 平台契约质量复核 GREEN：

```text
pixi run npm run test:domain              PASS（6/6）
pixi run npm run test:platform            PASS（5/5）
pixi run npm test                         PASS（15/15）
pixi run npm run lint                     PASS（0 errors、0 warnings）
pixi run npm run typecheck                PASS（原生 Web Speech compile-time probe）
pixi run npm run build                    PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=high     PASS（0 vulnerabilities）
git diff --check                          PASS
```

Task 6 存档头像规格复审 RED/GREEN：

```text
pixi run npm run test:platform FAIL（4/5：纯空白 avatar 被旧 schema 接受）
pixi run npm run test:platform PASS（5/5；纯空白及前后空白 avatar 均恢复）
pixi run npm run test:domain   PASS（6/6）
pixi run npm test              PASS（15/15）
pixi run npm run lint          PASS（0 errors、0 warnings）
pixi run npm run typecheck     PASS
pixi run npm run build         PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=high PASS（0 vulnerabilities）
git diff --check               PASS
```

Task 6 持久化规范边界复审 RED：

```text
pixi run npm run test:platform FAIL（4/5：纯空白 profile name 被旧 schema 接受）
pixi run npm run test:domain   FAIL（5/6：正确答题跨到 UTC year 10000 时未抛 REVIEW_DATE_OUT_OF_RANGE）
```

Task 6 持久化规范边界复审 GREEN：

```text
canonical string fixtures      PASS（6 个损坏存档恢复；Mary Jane 有效 roundtrip）
review date boundary fixtures  PASS（9999-12-31 可用；year 10000 显式拒绝且输入 state 不变）
pixi run npm run test:platform PASS（5/5）
pixi run npm run test:domain   PASS（6/6）
pixi run npm test              PASS（15/15）
pixi run npm run lint          PASS（0 errors、0 warnings）
pixi run npm run typecheck     PASS
pixi run npm run build         PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=high PASS（0 vulnerabilities）
git diff --check               PASS
```

Task 7C React 首页接线 RED：

```text
pixi run npm run test:ui FAIL（3/4；第 4 项因 RECOVERY_NOTICE 尚未导出而失败，actual undefined）
```

Task 7C React 首页接线 GREEN：

```text
pixi run npm run test:ui               PASS（4/4）
pixi run npm run test:session          PASS（3/3）
pixi run npm run test:domain           PASS（6/6）
pixi run npm run test:platform         PASS（5/5）
pixi run npm test                      PASS（22/22）
pixi run npm run lint                  PASS（0 errors、0 warnings）
pixi run npm run typecheck             PASS
pixi run npm run build                 PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=high  PASS（0 vulnerabilities）
git diff --check                       PASS
```

Task 8 本地根路径修复 RED/GREEN：

```text
真实浏览器 RED：http://localhost:3000/ 返回 404；/bible-quiz-kids 可打开
config test RED：basePath actual /bible-quiz-kids，expected undefined
config test GREEN：根路径与 next start 配置通过（1/1）
真实浏览器 GREEN：http://localhost:3000/ 直接进入“选择学习档案”
CI workflow RED：仍上传静态导出目录 ./out，但服务器构建不再生成该目录
CI workflow GREEN：改为服务器构建质量门，不再引用 Pages/out
```

Task 8 真实浏览器验收：

```text
儿童档案                  PASS（Ester QA，本机档案）
词义测评                  PASS（6/6，结果 challenge）
拼读测评                  PASS（4/4，结果 challenge）
词义/听力/拼读/完整拼词   PASS（四轨均完成一次正确答题）
反馈后超纲词解释          PASS（disciples：门徒）
故事听力与朗读按钮        PASS（Jesus Calms the Storm）
刷新恢复                  PASS（档案与两个测评结果保持）
768×1024                 PASS（scrollWidth 768，无横向溢出，最小按钮 52px）
1024×1366                PASS（scrollWidth 1024，无横向溢出，最小按钮 52px）
浏览器控制台              PASS（0 error/warn）
```

Task 8 最终质量门与生产根地址：

```text
pixi run npm test                    PASS（24/24）
pixi run npm run lint                PASS（0 warnings）
pixi run npm run typecheck           PASS
pixi run npm run build               PASS（生产路由 /）
pixi run npm audit --audit-level=high PASS（0 vulnerabilities）
git diff --check                     PASS
curl -I http://127.0.0.1:3000/       PASS（HTTP 200，next start）
```

正式服务切换后，应用内浏览器曾短暂落入自身的 `ERR_CONNECTION_REFUSED` 错误页，随后浏览器安全策略禁止从该内部错误页重试。这里没有绕过浏览器策略；生产根地址改由独立 HTTP 请求确认，完整交互仍以前述真实浏览器开发服务验收为准。

Task 7A 学习会话状态机 RED：

```text
pixi run npm run test:session FAIL（3 个顶层测试均因 session 生产模块尚不存在而返回 ERR_MODULE_NOT_FOUND；0/3）
```

Task 7A 学习会话状态机 GREEN：

```text
pixi run npm run test:session          PASS（3/3）
pixi run npm run test:domain           PASS（6/6）
pixi run npm test                      PASS（18/18）
pixi run npm run lint                  PASS（0 errors、0 warnings）
pixi run npm run typecheck             PASS
pixi run npm run build                 PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=high  PASS（0 vulnerabilities）
git diff --check                       PASS
```

Task 7B 受控触屏组件 RED：

```text
pixi run npm run test:ui FAIL（3 个顶层测试均因新组件尚不存在而返回 ERR_MODULE_NOT_FOUND；0/3）
```

Task 7B 受控触屏组件 GREEN：

```text
pixi run npm run test:ui              PASS（3/3）
pixi run npm run test:session         PASS（3/3）
pixi run npm test                     PASS（全量 21/21，包含 3 个 UI 测试）
pixi run npm run lint                 PASS（0 errors、0 warnings）
pixi run npm run typecheck            PASS
pixi run npm run build                PASS（Next.js 16.2.10，执行 TypeScript，静态页面生成成功）
pixi run npm audit --audit-level=high PASS（0 vulnerabilities）
git diff --check                      PASS
```

Task 7B 全量测试收集门禁 RED/GREEN：

```text
pixi run npm test RED（命令退出 0 但只收集 18/18；tests/ui.test.tsx 未进入全量门禁）
pixi run npm test GREEN（显式使用两个 glob 后收集并通过 21/21）
```

Task 7B 单词朗读规格复审 RED/GREEN：

```text
pixi run npm run test:ui RED（2/3；词义题缺少 aria-label="朗读单词" 按钮）
pixi run npm run test:ui GREEN（3/3；词义、拼读填空、完整拼词均朗读 targetWord，听力未答题仍不泄露目标词）
```

Task 7C 代码质量复审 RED：

```text
pixi run npm run test:domain FAIL（5/6；meaning support + phonics challenge 档案的 listening 错选 b1-challenge，期望 a2-easy）
pixi run npm run test:ui     FAIL（1/4；前三个顶层测试分别发现学习组件嵌套 main，第 4 个 hydration 测试通过）
```

Task 7C 代码质量复审 GREEN：

```text
pixi run npm run test:domain            PASS（6/6；并锁定 phonics/spelling 继续跟随 phonics diagnostic）
pixi run npm run test:ui                PASS（4/4；四个学习组件均无嵌套 main）
pixi run npm run test:session           PASS（3/3）
pixi run npm run test:platform          PASS（5/5）
pixi run npm test                       PASS（22/22）
pixi run npm run lint                   PASS（0 errors、0 warnings）
pixi run npm run typecheck              PASS
pixi run npm run build                  PASS（Next.js 16.2.10，执行 TypeScript）
pixi run npm audit --audit-level=high   PASS（0 vulnerabilities）
git diff --check                        PASS
```

存储读取异常与损坏存档提示的分流目前经过静态代码复核；真实 `localStorage` 异常注入和浏览器提示显示留到 Task 8 探针验收。

## 2026-07-12｜50词10关快速切片

已完成：

- 50 个不重复 KET 候选 pilot 词，分为 10 关，每关 5 词。
- 词义题由 3 个中文选项扩展为 4 个，圣经英文情境保持在选项上方。
- 50 题分层测评、逐关计分、连续两层薄弱推荐算法。
- 普通练习轮次、两次答对掌握、70%挑战门槛、30%挑战抽题和80%通过规则。
- version 2 本地进度：测评结果、推荐关卡、皇冠和解锁状态；version 1 档案与单词进度可迁移。
- 第一阶段首页只显示词义关卡；PET、听力、拼读、拼写和故事课程入口暂时隐藏。

自动验证：

```text
pixi run npm test                      PASS（35/35）
pixi run npm run lint                  PASS（0 errors、0 warnings）
pixi run npm run typecheck             PASS
pixi run npm run build                 PASS（Next.js 16.2.10，生产路由 /）
pixi run npm audit --audit-level=high  PASS（0 vulnerabilities）
git diff --check                       PASS
```

历史真实浏览器验收（当时的 production-mode 临时验收进程 `http://localhost:3001/`）：

```text
创建儿童档案                         PASS
完成 50 题并显示逐关成绩与推荐关卡   PASS（实测 9/50，推荐第 1 关）
推荐关卡普通练习                     PASS（两轮各 5/5）
70%掌握后开放最终挑战                PASS
最终挑战题数                         PASS（ceil(5 × 30%) = 2）
挑战 2/2 后获得皇冠并解锁第 2 关     PASS
刷新后保留 5 个掌握词、1 皇冠和解锁  PASS
```

历史 iPad `768 × 1024` 验收：

```text
关卡地图 10 个按钮                   PASS
关卡地图无横向溢出                   PASS（scrollWidth 760 ≤ innerWidth 768）
题目页无横向溢出                     PASS（scrollWidth 768 = innerWidth 768）
圣经情境位于选项上方                 PASS（top 120 < 409.25）
中文选项数量                         PASS（4）
```

边界：当前只完成 50 词快速切片，不是 250 词第一阶段完成版，也不宣称覆盖完整 Cambridge A2 Key 官方词表。

## 2026-07-12｜3001 临时验收进程恢复（历史记录）

故障根因：50 词快速切片此前只在 `3001` 启动了临时验收进程；对话结束后进程被回收。`3000` 的旧版由独立的 macOS 用户级任务托管，因此未受影响。

当时恢复：

- 保留 `3000` 旧版，不覆盖、不合并分支。
- 当时在 `codex/ket-50-word-fast-slice` worktree 以独立任务 `com.yebill.bible-ket-kids-fast-slice` 运行 production-mode 临时验收进程，端口为 `3001`。
- 日志写入已忽略提交的 `logs/server-3001.stdout.log` 与 `logs/server-3001.stderr.log`。

当时恢复后的历史验证：

```text
pixi run npm test                     PASS（35/35）
pixi run npm run lint                 PASS（0 errors、0 warnings）
pixi run npm run typecheck            PASS
git diff --check                      PASS
curl http://127.0.0.1:3001/           PASS（当时返回 HTTP 200，页面标题正确）
launchctl service state               PASS（当时状态为 running，端口 3001 正在监听）
```

以上均为当时的历史结果，不表示该服务当前仍在运行，也不表示 `3001` 当前可访问。

本轮 in-app browser 重测受浏览器本机 URL 安全策略阻止，未将其误记为通过；交付测试链接前仍需完成一次新的真实浏览器最小流程。

## 2026-07-12｜交接与交付状态

- `http://localhost:3000/` 仍是 `feature/ket-bible-mvp` 的正式分支旧版；50 词、10 关快速切片尚未合并到该分支。
- `http://localhost:3001/` 是历史隔离 worktree 的临时验收服务；用户已报告当前无法打开。
- 历史 `3001` 浏览器验收仅能证明当时开发分支的流程，不能等同于当前服务可访问性。
- 下次发送测试链接前，必须依次确认服务进程、HTTP 200、真实浏览器页面和最小交互。
- 未经用户确认，不得合并、推送或清理 `codex/ket-50-word-fast-slice` 开发分支。
# 2026-07-20：Level 11–20 情境清理完成

- 已将 Level 11–20 的 288 条机械释义替换为原创生活/信仰情境，保留已有的 13 条自然句。
- 运行时机械释义模板从 1,419 条降至 1,131 条；新增内容质量门，确保这 10 关的 301 张卡不再回退为定义模板。
- 后续批次：Level 21–30（338 条）、31–40（389 条）、41–49（404 条）。

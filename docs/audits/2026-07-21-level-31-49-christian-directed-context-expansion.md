# Level 31–49 圣经导向情境扩展审计

日期：2026-07-21
源码分支：`codex/christian-context-pilot`
冻结基线：Sites Version 10 / `6a9ce51`
发布状态：已从精确源码提交 `6ae029fb3084980265d23089dc8ff1df1c3bf05a` 发布为私有 Sites Version 11；Version 10 保留。

## 已确认的内容边界

本轮不要求每一个 A2 词都出自圣经原文。儿童应能从题面分辨下列三类内容：

1. **圣经情境（`bible-story`）**：只有目标词义可自然、准确地落入具体圣经人物、地点、事件或教导时使用。句子是原创、儿童可理解的 A1–A2 英文，带 `storyId` 和 `· simplified` 经文范围。
2. **基督徒生活情境（`christian-life`）**：现代基督徒家庭、教会日程、主日学、服事、公益行动或 Bible-history learning。它显示“基督徒生活情境”和 `Christian-life context · original`，不假装成经文原句。
3. **生活情境（`faith-life`）**：若前两类会使当前义项失真、强行关联或发生时代错置，则保留普通生活情境。

同形异义始终以当前运行时的 `sense`、`meaningZh` 和 `sourceStableId` 为准。例如，社交媒体义 `follow=关注` 不能改写成门徒“跟随耶稣”。

## 本轮结果

本轮按当前运行时 question ID 处理 Level 31–49 的 822 题，不依赖难度重排前的静态文件位置。

| 分类 | 题数 | 占 Level 31–49 |
| --- | ---: | ---: |
| `bible-story` | 267 | 32.5% |
| `christian-life` | 500 | 60.8% |
| `faith-life` | 55 | 6.7% |
| 圣经导向合计 | 767 | 93.3% |

- 增加集中式 `christian-life` 覆盖层，并在运行时拒绝与 `bible-story` 重叠的 question ID。
- 新增可逐模块审阅的 Level 31–49 故事与基督徒生活内容；人工接受的 B 类故事词留下可读审阅依据，避免日后把宽泛关联误记为直接经文事实。
- 新增第三类 UI 数据标签所需的运行时元数据：`christian-life` 会显示“基督徒生活情境”，而不是“圣经情境”。
- 未改 Cambridge 选词稳定 ID、关卡容量、50 题测评集合、儿童本机存档、皇冠/解锁规则或管理员审阅隔离语义。

## 词义与事实复核

- 对 32 个已发现的运行时义项/中文义差异建立了 JSON 与 runtime seed 双向回归断言；其中包括 `weekly`、`online`、`address`、`record`、`medicine`、`competition`、`anyway`、`perhaps`、`design` 与 `unhappy`。另对 `secretary` 和 `thanks` 的词类用法作了情境级纠正。
- 为避免强行圣经化，`cloudy`、`curtain`、`neighbour` 由故事分类改为 `christian-life`。
- 后段故事审阅修正了 `directions`、`attractive`、`accommodation` 与 `grow up` 的事实表达；`instrument`、`invitation`、`get off`、`write down` 等句子也作了更自然的儿童英语微调。
- `unhappy` 的英文义和中文义已对齐为形容词义；但冻结的 Cambridge 私有选择记录仍把该条 `sourceStableId` 标成 `unhappy::n`。直接修改 POS 会破坏来源一致性测试，因此本轮保留该来源键，并将其列为后续来源元数据清理项，而不伪称 POS 已修正。

## 防回归机制

- 中央合并器拒绝同类覆盖重复 ID；运行时拒绝 Bible story 与 Christian-life 覆盖冲突。
- 新增 Level 31–49 分类数量快照，锁定 267 / 500 / 55 的已审阅比例。
- 新增来源义项同步测试：32 条修正均要求 JSON、运行时 `sense`、中文义、稳定 ID 和分类一致，并对整份 JSON 检查没有重复 stable key。
- 为防止数量不变但内容被替换，锁定 Christian-life 集合和人工审阅故事集合的稳定内容摘要；冻结的 Bible-story registry 也锁定为 416 条 override。
- 继续要求故事句同时具备有效覆盖、目标词形和可追溯来源；人工 review basis 必须指向真实的 Bible-story override。

## 质量门与已知限制

| 检查 | 结果 |
| --- | --- |
| `pixi run npm test` | PASS：109 / 109（发布前已补齐忽略提交的私有 Cambridge 主文件） |
| `pixi run npm run lint` | PASS |
| `pixi run npm run typecheck` | PASS |
| `pixi run npm run build` | PASS；仅既有大 chunk 与 vinext route 分类提示 |
| `pixi run npm run test:vocab-source` | 50 项：44 pass，6 skip（官方 PDF fixture 不在此 worktree） |
| `pixi run npm run test:full-source` | PASS：13 / 13；私有来源夹具 SHA-256 为 `e05ded6666f28903bb1b537783edabc7a2c3555f2530122bd54373f4a7679bf7`，文件继续由 Git 忽略 |
| `pixi run npm run verify:difficulty-runtime` | PASS |
| `pixi run npm audit --audit-level=high` | 未通过：当前依赖树报告 16 个无修复版本的 high；`--omit=dev` 仍有 Next.js 可选 `sharp` 的 2 个 high。Sites 发布包只包含 `dist` 与 hosting 配置，未包含对应 `node_modules`、`sharp`、`fast-uri` 或 `libvips` 运行文件；本次作为私有发布已知例外记录，未使用忽略或强制升级掩盖风险。 |
| 本地生产管理员浏览器抽查 | PASS：Level 31 同时确认 `cinema` 的“基督徒生活情境”和 `island` 的“圣经情境”/Acts 28:1；答题后可继续。Level 45 `put on` 显示 Genesis 27:15–27，Level 49 `traffic light` 显示基督徒生活原创来源；刷新稳定回到档案页，768×1024 无横向溢出，console error/warn 为 0。 |
| `git diff --check` | PASS |

## 私有发布记录

- Sites Version 11：`appgprj_6a54b61533788191960534da889b0166~appgver_5c1bdb83e9e48191a72e718345e375f3`
- 源码提交：`6ae029fb3084980265d23089dc8ff1df1c3bf05a`
- 部署：`succeeded`，<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>
- 发布后访问复核：`custom`，1 名既有允许用户、0 个允许群组；未创建账户，未修改访问权限。
- Version 10：仍保留在版本历史中，版本 ID 为 `appgprj_6a54b61533788191960534da889b0166~appgver_68cf5c86e61881919e15a0b5740daf95`。

## 下一步

1. 用户使用现有管理员入口完成 Version 11 的线上内容验收，重点可抽查 Level 31、37、45、49。
2. 等上游为 `sharp` / `fast-uri` 提供可兼容修复版本后，单独规划依赖升级与全量回归；不要把该依赖升级混入内容改写提交。
3. 将 `unhappy::n` 的来源 POS 元数据作为独立来源审计任务处理，不混入已发布内容版本。

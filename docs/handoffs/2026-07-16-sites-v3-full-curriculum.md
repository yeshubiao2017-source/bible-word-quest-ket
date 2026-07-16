# Sites Version 3 完整 Cambridge A2 课程完成移交

更新时间：2026-07-16

## 发布结果

- 工作分支：`codex/sites-private-test`。
- 冻结记录基线：`1a0532c`；Sites Version 1 功能发布提交：`439304d`。
- Sites Version 2 自动朗读发布提交：`8b096d1dfa224780f4b5ab3749a38ef29ce1aa6d`。
- Sites Version 3 完整课程提交：`73d2da628fd52609a490ccd28fd946ac127c75b5`（`feat: 完成全部 Cambridge A2 课程`）。
- 私有站点：`https://bible-word-quest-ket.yeshubiao2017.chatgpt.site`。
- Version 3 已保存并部署为 `succeeded`；访问策略复核为仅 1 名所有者、0 个群组，未改为共享或公开。
- 精确源码已推送到 Sites 独立 source branch。发布包上传连续两次发生网络发送失败，因此保存版本时使用同一已推送源码提交；Sites 平台随后成功构建和发布。

## 完整课程范围

- `data/game/cambridge-a2-full-selection.json` 映射 Cambridge A2 Key 2025 词表中的 1,727 个题目来源，合并为 1,722 张学习卡；5 个重复词头为 `coat`、`it`、`may`、`miss`、`visit`。
- 49 关容量为：第 1–10 关每关 25 词，第 11–20 关每关 30 词，第 21–30 关每关 35 词，第 31–40 关每关 40 词，第 41–48 关每关 50 词，第 49 关 22 词。
- 5 个大等级分别覆盖第 1–10、11–20、21–30、31–40、41–49 关；分级测试每个大等级固定 10 个代表题，共 50 题。
- 完整来源版本、PDF SHA256、stable ID 反向核对、容量与内容审计见 `docs/audits/cambridge-a2-2025-full-coverage.md`。
- 第 11–49 关的静态内容模块由 `tools/vocab/build_word_seed_levels.py` 可重建；含糊词义或不适合儿童的机械释义通过 stable ID 数据覆盖文件修订，页面中没有硬编码词义提示。

## 本轮产品行为

- 关卡地图按 5 个大等级折叠；默认展开当前解锁关所在大等级。所有 49 关继续保留锁定、学习、最终挑战和皇冠状态。
- 分级结果显示五段成绩，并按第一个未达到 8 / 10 的大等级推荐起始关；每段 0–3、4–6、7 分分别推荐该段第 1、4、7 关，五段均达到 8 分时推荐第 41 关。
- 同词异义题共享学习卡，但使用独立题目 ID；学习进度仍按卡累计，题目变体按该卡既往作答次数轮换。
- 本机存档升级到 version 4：旧词汇进度和皇冠保留；旧分级测试结果保留为 `legacyPlacement`，旧草稿清除，新课程要求重新完成 5 段分级测试。旧推荐关不会在没有皇冠时错误保留解锁范围。
- 仍只使用浏览器 `localStorage`；没有用户账号进度、服务器存档、D1 或 R2。
- Version 2 的自动朗读与提示行为完整保留：词义题首次出现时依次尝试朗读简化英文情境句和目标单词；英式声音优先；同一题一次；快速切题、返回、刷新、手动朗读和组件卸载均取消旧序列。
- `storyGlosses` 继续是情境词中文提示的唯一来源。`boat` 在经文卡片内、答案上方显示 `disciples：门徒`；4 个中文选项、点击即判题和手动“朗读单词”均保留。

## 验证证据

- `pixi run npm test`：91 / 91，0 skipped。
- `pixi run python -m unittest discover -s tests_py -v`：44 / 44，0 skipped。
- `pixi run npm run test:full-source`：13 / 13，强制读取私有 Cambridge master 并逐条反向核对。
- `pixi run npm run lint`、`pixi run npm run typecheck`、`pixi run npm run build`、`pixi run npm audit --audit-level=high` 与 `git diff --check` 均通过；依赖漏洞为 0。
- 自动测试覆盖可注入语音顺序、英式声音、单题去重、快速切题取消、语音 API 不可用、`disciples` 提示、同词异义轮换、50 题五段计分、存档迁移和 49 关边界。
- 隔离本地生产预览使用 `3005`，未触及正式 `3000`：完成全部 50 题、刷新续答、五段推荐、第 11–20 与第 41–49 关边界、`boat`、快速切题和语音不可用降级；768×1024 与 1024×1366 均无横向溢出，控制台无应用 error/warn。
- 私有 Sites Chrome 复验再次完成全部 50 题，确认 Version 3 首页显示“5 个大等级 · 49 关”、每关容量、五段结果、`boat` 经文与 `disciples：门徒`。手动朗读后立即作答并切到下一题未出现串题；站点自身 error/warn 为 0。
- 浏览器自动化不能断言用户实际听到的音频内容；精确“情境句 → 单词”顺序由可注入测试证明。Chrome 线上页面未显示语音不可用提示，隔离本地浏览器则验证了不可用时的非阻断降级。

## 保留边界与后续建议

- 不要改动 `feature/ket-bible-mvp`、正式本地服务或 `3000` 端口；继续 Sites 功能时只在本 worktree/分支工作。
- 不要删除 `.openai/hosting.json`、`vite.config.ts`、`config/sites-vite-plugin.ts`、`worker/index.ts` 或 vinext/Sites 配置。
- 不要把 Cambridge 官方 PDF、私有完整 master、ECDICT 原始 CSV 或其他来源原件提交到 Git；只提交稳定选择、生成后的课程数据、审计和可重跑工具。
- 当前静态课程使主客户端 chunk 超过 500 kB，构建会给出非阻断提示。若后续需要性能优化，应单独设计按大等级或关卡懒加载，不能在未冻结前直接重排 stable ID、关卡或存档语义。
- Chrome 中“线上验收”档案已完成 Version 3 分级测试并产生第 1 关复验进度；这些数据只在该私有域名的 Chrome `localStorage` 中。如需清理，先取得明确授权。
- 若后续发布时 archive 上传仍失败，保持精确通过质量门的源码提交并先推送 Sites source branch；已验证 Sites 可从该提交保存、构建并部署私有版本。不要把 archive 上传失败误记为部署失败。

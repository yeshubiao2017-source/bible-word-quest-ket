# Sites Version 2 自动朗读与情境词提示完成移交

更新时间：2026-07-15

## 发布结果

- 工作分支：`codex/sites-private-test`。
- 冻结记录基线：`1a0532c`；Sites Version 1 功能发布提交：`439304d`。
- Sites Version 2 源码提交：`8b096d1dfa224780f4b5ab3749a38ef29ce1aa6d`（`test: 补全自动朗读降级验证`）。
- 私有站点：`https://bible-word-quest-ket.yeshubiao2017.chatgpt.site`。
- Sites Version 2 已保存并部署成功；访问策略继续为仅所有者、无群组。未发布到公开站点。
- 精确源码已推送到 Sites 的独立 source branch。打包文件上传通道本次网络失败，因此保存版本时使用同一精确源码提交；Sites 平台随后成功构建和发布。不要把该上传失败误记为部署失败。

## 本轮完成的行为

- 每道词义题首次出现时，自动按“简化英文圣经情境句 → 目标单词”顺序尝试朗读；英式 `en-GB` 声音优先。
- `storyGlosses` 驱动经文卡片中的答题前提示。`boat` 显示 `disciples：门徒`，且内容校验禁止提示词不在情境句内或与目标词相同。
- `sessionStorage` 保存测评 scope 与题目尝试标记；同一标签页内返回或刷新恢复同一逻辑题不会重新自动朗读。重新开始测评会生成新 scope。
- 快速切题、返回、手动“朗读单词”、组件卸载或旧语句迟到的事件都会使旧自动序列失效；第二句不会串到新题。重复的首句结束事件也只会朗读一次目标词。
- Web Speech API 缺失、构造器失败、属性写入失败、`speak()` 抛错和语音事件错误均非阻断；当前题只显示一次中文不可用提示，静默拦截不做误导性提示或自动重试。
- 现有 4 个中文选项、点击即判题、手动“朗读单词”、`localStorage` 进度、简化英文版权边界及 vinext/Sites 配置均保留。

## 验证证据

- TDD 已记录 RED/Green：内容提示、顺序语音、控制器去重与 `BibleQuiz` 接线均有对应测试。
- 自动语音注入式测试覆盖精确顺序、英式声音、取消、重复 `onend`、旧题迟到结束、新题继续、同步不可用、storage 不可用和同题不重试。
- 全量质量门（`8b096d1`）：`pixi run npm test` 为 71 passed / 1 source-required audit skipped；`pixi run npm run lint`、`pixi run npm run typecheck`、`pixi run npm run build`、`pixi run npm audit --audit-level=high` 和 `git diff --check` 均成功。
- 隔离本地生产预览使用 `3004`，未触及正式 `3000`：`boat` 的提示位于答案前，选择“船”即时正确，继续到 `lake`，返回/刷新恢复正常；不支持语音的浏览器显示一次非阻断提示；iPad 尺寸无横向溢出，站点控制台无应用 error/warn。
- 私有 Sites Chrome 复验：`boat` 显示 `disciples：门徒` 与 4 个选项，选择“船”即时反馈，继续到 `lake`，返回、刷新并“继续测评”后恢复 `lake`；站点控制台没有自身 error/warn。自动播放的可听结果未由浏览器自动化断言，顺序由注入式测试作为机械证据。

## 保留边界与后续建议

- 不要改动 `feature/ket-bible-mvp` 的正式本地服务或 `3000` 端口；继续 Sites 功能时只在本 worktree/分支工作。
- 不要删除 `.openai/hosting.json`、`vite.config.ts`、`config/sites-vite-plugin.ts`、`worker/index.ts` 或 vinext 构建配置。
- 线上验收档案“线上验收”是该私有域名 Chrome `localStorage` 中的临时本地数据；如需清除，应由用户在浏览器中自行切换/删除，或先明确授权清理。
- 若后续发布时 Sites archive 上传再失败，先保留精确通过质量门的源码提交，并记录失败；本次已验证由已推送 source commit 保存并构建私有版本可成功。不要把本地 `localhost` 的存档当作线上进度。

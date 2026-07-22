# Level 37 基督徒生活情境试点｜已确认交接

日期：2026-07-21  
基线：Sites Version 10 / `6a9ce51`  
试点分支：`codex/christian-context-pilot`  
状态：用户已确认内容风格；保存本试点后继续开发，不发布。

## 用户确认的内容规则

1. `bible-story`：只有目标词义可自然、准确地落入一个具体圣经事件时使用；句子必须是原创、儿童可理解的 A1–A2 英文，并同时填写 `storyId` 和 `· simplified` 经文范围。
2. `christian-life`：现代基督徒家庭、教会日程、主日学、服事、圣经历史或 Bible learning 场景；显示“基督徒生活情境”和 `Christian-life context · original`，不得伪装为经文。
3. `faith-life`：若上述两种框架会让目标词义生硬、失真或出现时代错置，则保留普通生活情境。
4. 同形异义以当前题目的 `sense`、`meaningZh` 为准。社交媒体义 `follow=关注` 不改成门徒“跟随耶稣”。

## 已保存的 Level 37 试点

- 40 题中：12 条 `bible-story`、28 条 `christian-life`、0 条 `faith-life`。
- 新增 UI 第三标签“基督徒生活情境”，与“圣经情境”“生活情境”明确区分。
- 修正 `quarter::n` 与 `collect::v` 的旧英文释义错配。
- 机械测试锁定完整 ID 集、分类数量、经文／原创来源、`follow` 词义，以及两处释义修正。
- 本地管理员审阅已抽查 `collect` 和 `follow`，答题继续流程正常，浏览器控制台无应用 error。

完整细节见 `docs/audits/2026-07-21-level-37-christian-context-pilot.md`。

## 后续开发范围

- 先对当前运行时 Level 31–49 的非 `bible-story` 题按 question ID 和精确词义审计。
- 每批同时写入句子、分类、故事来源（如适用）与防回归测试；不依赖难度重排前的旧文件分组。
- 不改 Cambridge 选词来源、中文答案、关卡容量、测评题集、儿童档案、解锁规则或管理员审阅隔离语义。

## 发布边界

- Sites Version 10 继续是线上可验收冻结版本。
- 本轮只保存源码和记录；不发布、不创建账户、不修改访问权限。
- 全部后续关卡通过质量门并完成本地管理员验收后，再由用户明确决定是否保存为新的私有 Sites Version。

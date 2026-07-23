# V18｜头像选择器去除可见文字

日期：2026-07-23
状态：已完成并已公开发布
真实源码 checkout：`/private/tmp/bible-ket-christian-context-pilot`

## 目标与边界

用户要求头像选择区不再显示“选择学习伙伴”、三类分组标题、说明文字和每张头像下方名称。保留头像图像、选中状态、点击创建档案的行为，以及屏幕阅读器可用的头像和分组名称。

不修改头像资源、儿童档案字段、云端同步、导出、排行榜或既有 Sites Version 10–17。

## 验收标准

1. 新建档案的头像区域视觉上只显示可选择的头像卡片；没有分组标题、说明或头像名称。
2. 每张头像继续具有稳定的 `aria-label`、`aria-pressed` 和至少 48px 的点击区域；三类分组继续有无障碍名称。
3. UI 测试、全量测试、lint、typecheck、生产 build 和 `git diff --check` 通过；375px 宽度下没有横向溢出。
4. 若发布，必须保存为新的公开 Sites Version 18，且不覆盖或删除 Version 10–17。

## 执行状态

- Task 1/3：调整头像选择器的可见文案与布局 — completed
- Task 2/3：补充回归测试并完成本机/浏览器验证 — completed
- Task 3/3：记录并发布独立 Sites Version 18 — completed

## 已完成验证

- `pixi run npm run test:ui`：9 / 9 通过；新增检查确认 12 个头像名称及三类分组仅保留为无障碍名称，视觉文案已移除。
- `pixi run npm test`：121 / 121 通过；`pixi run npm run test:full-source`：13 / 13 通过；Python 来源测试：27 / 27 通过。
- `lint`、`typecheck`、生产 `build`、难度运行时核对、全课程来源元数据审计与 `git diff --check` 均通过。
- 本机生产浏览器：375 × 667 下 `scrollWidth = 367 ≤ innerWidth = 375`；12 张头像卡片的可见文本均为空，选择读书小羊后其 `aria-pressed = true`，浏览器控制台无 error/warn。

## 发布结果

- Sites Version 18 已从提交 `2aae44279cfd479b9fb720bd227c0674c1198cb8` 保存并公开部署成功。
- 访问模式保持 `public`；Version 10–17 均继续保留，未覆盖、删除或改变访问设置。
- 交接记录：`docs/handoffs/2026-07-23-sites-v18-avatar-picker-label-free-release.md`。

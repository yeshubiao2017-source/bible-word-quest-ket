# Sites Version 18｜无文字头像选择器发布交接

日期：2026-07-23
状态：已完成并已公开发布
真实源码 checkout：`/private/tmp/bible-ket-christian-context-pilot`
源码分支：`codex/christian-context-pilot`
V18 源码提交：`2aae44279cfd479b9fb720bd227c0674c1198cb8`
Sites Version ID：`appgprj_6a54b61533788191960534da889b0166~appgver_60f0b8a9b6a481918e61a231c9326a3a`
Deployment ID：`appgdep_6a61bc7a909881918210d6753f7dbc3a`
站点：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>

## 发布结果

- 已将精确源码提交推送至现有 Sites source repository，并保存为独立 Sites Version 18。
- 公开部署状态为 `succeeded`；访问模式保持 `public`。
- Version 10–17 均继续保留，没有覆盖或删除。
- 首次随发布包保存时未产生版本；核对版本历史后，以已推送的同一精确源码提交由 Sites 构建并保存 V18，随后成功部署。

## 界面行为

- 新建档案的头像选择器不再视觉显示选择器标题、说明文字、分组标题和头像名称，只保留 12 张可选头像卡片。
- 每张卡片继续使用稳定的 `aria-label` 与 `aria-pressed`；三类头像分组继续拥有无障碍名称。卡片仍保留至少 48px 的点击范围。
- 头像资源、4 女孩／4 男孩／4 拟人化伙伴的选择顺序、旧头像 ID 兼容性，以及儿童档案、云端同步、导出和匿名排行榜均不变。

## 验证证据

- UI 测试：9 / 9；应用测试：121 / 121。
- 全来源核对：13 / 13；Python 来源测试：27 / 27。
- lint、typecheck、生产 build、难度运行时核对、全课程来源元数据审计和 `git diff --check` 均通过。
- 本机生产浏览器在 375×667 验证：12 张头像卡片的可见文字均为空，选择读书小羊后 `aria-pressed = true`；`scrollWidth = 367 ≤ innerWidth = 375`，无横向溢出，控制台无 error/warn。

## 独立跟踪

- `sharp`／`fast-uri` 上游依赖警告继续按原规则独立跟踪，不与本轮界面发布混合处理。

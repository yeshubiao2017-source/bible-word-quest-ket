# Sites Version 21｜挑战规则、就近“下一题”与依赖补丁发布交接

日期：2026-07-28
状态：Sites 已公开发布并完成线上验收；独立 Cloudflare Workers 未更新

## 1. 现役源码与发布身份

- 唯一活跃源码仓库：`/Users/yebill/Desktop/AI 项目/Ester_English_study`
- 分支：`codex/christian-context-pilot`
- 精确提交：`c1d06825655ba4923f97b2d8681c01309bb522a0`
- GitHub 跟踪分支：`origin/codex/christian-context-pilot`，发布时与本地 HEAD 对齐
- Sites Version：21
- Sites 地址：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>
- Sites 访问模式：`public`
- Sites Version ID：`appgprj_6a54b61533788191960534da889b0166~appgver_c982aeb68c488191b514eafaec40f3fa`
- Deployment ID：`appgdep_6a68b327fe548191b465ceaee4397d50`

旧 `/private/tmp` linked worktree、旧 Git common repository 和项目入口仓库继续只作为备份或路径说明保留，不是编辑或发布入口。

## 2. Version 20 之后进入 Sites 的内容

- 一关全部词首轮正确率达到 92% 时直接开放最终挑战；25 题对应至少 23 题正确。
- 首轮未达线后，全部词都练过且至少 80% 的词达到既有完全掌握状态即可开放挑战；25 个词对应至少 20 个完全掌握词。
- 最终挑战优先抽取首轮错词和当前较弱词。
- 词义题作答后只保留一个“下一题”按钮：`640px` 起位于绿色正确选项右侧，手机宽度位于该选项下方；排序题继续保留可访问的继续按钮。
- 四个中文选项文字保持水平居中，左右数字和状态图标使用等宽位置。
- 依赖安全基线更新为 Next.js／`eslint-config-next` `16.2.12`、React 三件套 `19.2.8`、PostCSS `8.5.23`、`@cloudflare/vite-plugin` `1.47.0`、Wrangler `4.114.0` 和 `fast-uri` `3.1.4`。

## 3. 三条公开运行线

| 运行线 | 当前边界 |
|---|---|
| Sites | 已更新为 Version 21，包含本交接列出的挑战、UI 和依赖变化 |
| Cloudflare Workers 正式线 | 本次未重新部署、未切换流量；继续使用 2026-07-23 发布记录中的独立 D1 与正式地址 |
| 挑战规则 Preview | 继续作为不接管正式流量的测试地址；与正式 Workers 共用其独立 D1，但与正式地址和 Sites 的浏览器 `localStorage` 均不互通 |

本次没有修改 D1 schema、迁移数据、复制档案、重新发布独立 Worker 或改变 Cloudflare 正式流量。

## 4. 发布与验收证据

- `pixi run npm run build` 完整成功，生成 `dist/server/index.js`、Sites 元数据和客户端资源。
- 部署包由 Sites 官方打包脚本生成，并绑定精确提交 `c1d0682` 保存为 Version 21。
- Sites deployment 状态最终为 `succeeded`；主地址返回 HTTP 200。
- 线上 HTML 加载与本地部署包相同的哈希资源 `index-2w3wSdP2.css` 和 `bible-quiz-iDWNEXVT.js`。
- 线上 CSS 同时包含 `quiz-option-row--with-next` 与 `quiz-next-button--inline`。
- 真实浏览器复核：
  - 375×667：无横向溢出，控制台无 error。
  - 768×1024：无横向溢出，控制台无 error。
- Version 1–20 均完整保留，没有覆盖或删除。

依赖提交此前已通过应用测试 129 项（126 pass、3 个按设计 skip）、lint、typecheck、Sites build、Cloudflare build 和 `git diff --check`。完整 audit 仍有 11 high、0 critical；不得运行 `npm audit fix --force`。

## 5. 已知边界与警告

- 独立 Cloudflare Workers 正式线没有获得 Sites V21 的内容；不能把两条运行线笼统称为同一版本。
- 两台设备并发或频繁切换仍可能由旧完整快照覆盖较新进度；当前只支持先停用旧设备、再用恢复码转移到新设备的单向交接。
- Vinext build 仍有既有的大 chunk 和动态路由分类提示；沙箱可能阻止 Wrangler 把 debug log 写到工作区外，但本次 Sites build 以 0 退出并完整产出。
- `test:full-source` 和 `test:selection-source` 仍依赖当前活跃仓库没有提供的私有 Cambridge 来源文件；不得从旧备份擅自复制或改写。

## 6. 下一次接手

1. 从本交接列出的唯一活跃仓库开始。
2. 先核验分支、HEAD、`git status`、remotes 和 Sites 当前版本。
3. 区分 Sites、Cloudflare Workers 正式线和挑战 Preview，不把其中一条的版本状态外推到另外两条。
4. 任何 D1 schema、Workers 流量或新 Sites 发布都需要新的明确确认。
5. 历史 Sites Version、旧仓库和 `/private/tmp` 备份不得自动删除或覆盖。

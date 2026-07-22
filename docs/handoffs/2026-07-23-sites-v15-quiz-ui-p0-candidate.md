# Sites Version 15｜答题页 P0 视觉修复发布候选

日期：2026-07-23
状态：本地完成并通过验证，尚未保存或部署 Sites Version 15
真实源码 checkout：`/private/tmp/bible-ket-christian-context-pilot`
源码分支：`codex/christian-context-pilot`
当前公开站点：<https://bible-word-quest-ket.yeshubiao2017.chatgpt.site>（仍为 Version 14）

## 本轮变更

- 未作答选项改为中性灰；答错后红色所选项与绿色正确项同屏显示，避免视觉反馈与“回答错误”文字冲突。
- 顶部改为紧凑 sticky header，包含“返回关卡地图”、关卡名、题号和 `progressbar`。
- 目标单词与朗读按钮合并为同一提示卡；听力题作答前仍不泄露目标词。
- 答题反馈与“下一题”固定在底部；手机宽度下保持单行布局，避免遮挡错误项或正确项。
- 新增 `1`–`4` 数字键选项，以及 `Enter` / `Space` 继续；交互控件保留至少 44px 触控尺寸和清晰焦点。
- 全局加入本轮使用的品牌、语义、间距、圆角、阴影与动效 token，并尊重 `prefers-reduced-motion`。

## 验证证据

```text
pixi run npm run test:ui                  PASS（7 / 7）
pixi run npm test                         PASS（115 / 115）
pixi run npm run lint                     PASS
pixi run npm run typecheck                PASS
pixi run npm run build                    PASS
pixi run npm run verify:difficulty-runtime PASS
pixi run npm run test:full-source         PASS（13 / 13）
git diff --check                          PASS
```

本地生产浏览器验收使用 `375×667`：

- 未作答四项计算样式均为白底、`rgb(203, 213, 225)` 灰色边框。
- 答错项为 `#FEE2E2 / #DC2626`，正确项为 `#DCFCE7 / #16A34A`，两项完整位于底部反馈上方。
- 底部反馈固定可见，“下一题”无需滚动；数字键 `1` 作答、Enter 前进到第 2 / 25 题均成功。
- `scrollWidth` 未超过 375px 视口；页面控制台 0 error/warn。

本地生产预览没有 D1 binding，因此页面按既有降级逻辑提示“学习记录已保存在这台设备，联网后会自动备份”；这不代表公开 Sites 的 D1 状态。

## 发布边界

- 未调用 Sites 保存或部署接口；公开 Version 14 保持不变。
- 发布时必须新建 Version 15，不覆盖或删除 Version 10–14，也不修改当前公开访问设置。
- Version 16 再处理女孩、男孩及拟人化圣经/动物伙伴头像；Version 17 再实现默认上榜的匿名排行榜。
- Version 17 的公开字段固定为系统匿名代号、头像、最高关卡和掌握词数；不得公开儿童档案名、恢复码、答题明细或可反查档案 ID。

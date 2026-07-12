# 当前状态

更新时间：2026-07-11

## 已完成

- 从 `kiku-jw/bible-quiz-kids` 的 `ccf4580` 创建正式底座。
- 保留上游 MIT `LICENSE`。
- 创建 `feature/ket-bible-mvp` 分支。
- 使用 pixi 固定 Node.js 22 环境并完成 `npm ci`。
- 升级到当前稳定版 Next.js 16.2.10，并保留 React 19.2.0。
- 使用 Next.js 16 官方 flat config 接入 `core-web-vitals` 与 TypeScript ESLint 规则。
- 将直接和传递 PostCSS 统一到 8.5.17，依赖审计为 0 个漏洞。
- 上游生产构建可以生成静态页面，并会真实执行 TypeScript 检查。

## 已修复的上游问题

- lint：已安装兼容的 ESLint 9.39.5，以及与 Next.js 同版的 `eslint-config-next` 16.2.10；`eslint . --max-warnings=0` 为 0 errors、0 warnings。ESLint 10.7.0 与当前配置内的 `eslint-plugin-react` 实测不兼容，因此使用 npm registry 中最新的 ESLint 9 稳定版。
- TypeScript：已删除 `typescript.ignoreBuildErrors`，新增 `typecheck: tsc --noEmit`；`next build` 输出确认执行 `Running TypeScript`。
- 安全审计：Next.js 从 16.0.10 升级到 npm registry 当前稳定版 16.2.10；PostCSS 固定并覆盖为 8.5.17，消除原有 1 high 和 1 moderate 漏洞。

## 当前任务

阶段 A 的三个底座质量门已修复；本提交未迁移产品功能。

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

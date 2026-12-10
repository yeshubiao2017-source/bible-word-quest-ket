# 依赖安全补丁切片

日期：2026-07-28
状态：completed

## 目标

在不改变产品功能、D1 schema、Cloudflare 流量和历史 Sites Version 的前提下，优先修复已进入 Worker 运行时或已有明确兼容补丁的依赖风险，并保留无法安全消除的工具链风险证据。

## 批准范围

- `next`：`16.2.10` → `16.2.12`
- `eslint-config-next`：`16.2.10` → `16.2.12`
- `react`、`react-dom`、`react-server-dom-webpack`：`19.2.6` → `19.2.8`
- `postcss` 与根级 override：`8.5.17` → `8.5.23`
- `@cloudflare/vite-plugin`：`1.44.0` → `1.47.0`
- `wrangler`：`4.110.0` → `4.114.0`
- 在现有父依赖允许范围内将 `fast-uri` 锁定到已修复的 `3.1.4`。

## 明确不做

- 不运行 `npm audit fix --force`，不接受 audit 建议的异常降级。
- 不强制 override `sharp` 到父依赖范围外的 `0.35.x`。
- 不升级到存在 peer 冲突的 ESLint 10。
- 不修改业务代码、D1 schema、恢复码、排行榜或测评数据。
- 不保存或部署新的 Sites Version，不上传 Worker，不切换正式流量。

## 机械验收

1. 依赖与 lockfile 只包含批准范围内的变化。
2. `react-server-dom-webpack` 构建产物版本为 `19.2.8`。
3. `pixi run npm test`、lint、typecheck、Sites build 和 Cloudflare build 通过。
4. 完整 audit 与 `--omit=dev` audit 重新记录；不得出现 critical。
5. `fast-uri` 为 `3.1.4`，Cloudflare 工具链使用已修复的 Miniflare/sharp 路径。
6. 剩余 high 必须限定为未进入公开 Worker 的 optional `sharp` 或 ESLint/brace 工具链，并记录适用性边界。
7. `git diff --check` 通过，真实浏览器在手机与 iPad 尺寸完成受影响公开路径最小验收。

## 验收结果

- 依赖与 lockfile 审查通过；目标依赖树无 `invalid` 或 `missing` peer。
- `react-server-dom-webpack` 的 Sites 构建产物版本为 `19.2.8`；bundle 未包含 `sharp`、`fast-uri`、`.node` 或 `.wasm`。
- `pixi run npm test` 为 126 pass、3 skip、0 fail；lint、typecheck、Sites build、Cloudflare build 与 `git diff --check` 均通过。
- 完整 audit 为 11 high、0 critical；`--omit=dev` 为 2 high、0 critical，均属于 Next optional `sharp` 同一链；继续排除 optional 后为 0 vulnerabilities。
- `fast-uri` 为 `3.1.4`；Miniflare 使用嵌套 `sharp@0.35.2`。Next 的 optional `sharp@0.34.5` 与 ESLint／brace 工具链按本计划边界保留。
- 375×667 与 768×1024 本地生产页面均无横向溢出；档案、80 题测评入口和第 1 关词义题可正常进入，控制台无 error/warn。
- 未保存或部署 Sites Version，未上传 Worker，未修改 D1 schema 或 Cloudflare 流量。

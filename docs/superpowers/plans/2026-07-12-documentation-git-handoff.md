# 文档与 Git 交接实施计划

> **执行要求：** 按任务逐项执行时，使用 `superpowers:subagent-driven-development`（推荐）或 `superpowers:executing-plans`；本计划用复选框跟踪步骤。

**目标：** 把 50 词、10 关快速切片的实际分支状态、历史浏览器验收和当前本地交付边界写入现有文档，并以单独 Git 提交保存。

**架构：** 不改学习功能、不合并分支、不重启正式服务。除新增本交接计划外，更新 README 加三份现有真相文档，使它们共同区分“开发分支已验证的流程”与“用户当前可访问的正式服务”。

**技术栈：** Markdown、Git、pixi / npm 质量门。

---

### Task 1: 对齐 README 与三个真相文档

**文件：**

- 修改：`README.md`
- 修改：`docs/superpowers/specs/2026-07-12-ket-vocabulary-levels-design.md`
- 修改：`docs/superpowers/plans/2026-07-12-ket-50-word-fast-slice.md`
- 修改：`docs/STATUS.md`

- [x] **步骤 1：更新设计规格的实施状态**

把规格顶部的实施状态改为：50 词快速切片已经在 `codex/ket-50-word-fast-slice` 实施；250 词主词库、Cambridge A2 Key 2025 官方词表的导入、去重和覆盖审计仍待实施。不要把 50 词称为完整 KET 词库。

- [x] **步骤 2：更新快速切片计划的服务说明**

在计划的最终验收说明中记录：隔离工作树的历史浏览器验收曾使用 `http://localhost:3001/`；该端口是临时开发服务，不能作为稳定交付地址。合并到 `feature/ket-bible-mvp` 后，必须重新启动并在正式 `http://localhost:3000/` 做真实浏览器验收。

- [x] **步骤 3：更新状态记录的当前交接结论**

将 `docs/STATUS.md` 的“当前任务”改为最新状态：50 词、10 关实现已在 `codex/ket-50-word-fast-slice` 完成并有历史自动化与浏览器证据，但尚未合并到 `feature/ket-bible-mvp`。追加“交接与交付状态”小节，明确：

1. `3000` 仍运行正式分支的旧版本；
2. `3001` 是历史临时验收服务，用户已报告当前无法打开；
3. 因此不能把历史 `3001` 验收描述为当前可访问性；
4. 后续交付链接前必须依次确认服务进程、HTTP 200 和真实浏览器页面/最小交互；
5. 未经用户确认不得合并、推送或清理该开发分支。

- [x] **步骤 4：修正 README 的开发分支启动说明**

README 以当前 Git checkout/worktree 根目录为启动位置；`3001` 仅作为经服务进程、HTTP 200、真实浏览器页面和最小交互复核后的临时开发地址，不表示当前可用。`feature/ket-bible-mvp` 的 `3000` 保持旧版，只有合并并重启后才在该端口做正式浏览器验收。

- [x] **步骤 5：细化 README 与 STATUS 的防误导边界**

README 以可执行的 POSIX/zsh guard 阻止非 `codex/ket-50-word-fast-slice` 分支继续启动，避免 `feature/ket-bible-mvp` 的旧版被误作 50 词测试；`docs/STATUS.md` 将 `3001` 的 production-mode、HTTP 200 和 running 记录全部标为当时的历史结果，不表示当前仍在运行或可访问。

### Task 2: 重新验证并提交文档

**文件：**

- 验证：`README.md` 与上述三份现有 Markdown 文档

- [x] **步骤 1：检查文档差异与代码质量门**

在隔离工作树依次运行：

```bash
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
git diff --check
```

预期：所有命令退出码为 0；测试、lint、typecheck 和 build 的输出不出现失败。

本次实际执行记录（2026-07-12）：

```text
pixi run npm test          PASS（35/35）
pixi run npm run lint      PASS
pixi run npm run typecheck PASS
pixi run npm run build     PASS
git diff --check           PASS
```

- [x] **步骤 2：检查提交范围**

运行：

```bash
git status --short
git diff -- README.md docs/STATUS.md docs/superpowers/specs/2026-07-12-ket-vocabulary-levels-design.md docs/superpowers/plans/2026-07-12-ket-50-word-fast-slice.md docs/superpowers/plans/2026-07-12-documentation-git-handoff.md
```

预期：仅包含本交接计划、README 和三处相关真相文档改动；不包含应用代码、依赖锁文件或用户无关修改。

- [x] **步骤 3：创建独立文档提交**

```bash
git add README.md \
  docs/STATUS.md \
  docs/superpowers/specs/2026-07-12-ket-vocabulary-levels-design.md \
  docs/superpowers/plans/2026-07-12-ket-50-word-fast-slice.md \
  docs/superpowers/plans/2026-07-12-documentation-git-handoff.md
git commit -m "docs: 补齐50词切片交接状态"
```

预期：产生一个只包含文档的本地 Git 提交；不推送、不合并。

# Bible Word Quest｜A2 Key 圣经单词闯关

这是一个面向 6–8 岁儿童的本地英语单词学习网站。第一版只练词义理解：圣经故事提供孩子熟悉的简化英文情境，孩子从 4 个中文选项中选择目标词的含义。

项目基于开源项目 [kiku-jw/bible-quiz-kids](https://github.com/kiku-jw/bible-quiz-kids) 改造，保留其 MIT `LICENSE` 和来源说明。

## 第一版功能

- 最多 3 个本机儿童档案，每个孩子的测评和进度相互独立。
- 创建档案后先进入功能首页；可先查看功能，再自行开始 50 题分层测评。
- 测评中可随时“返回功能首页”；已完成题数会保存，返回或刷新后可从下一题继续。
- 50 题固定代表词测评，10 个难度关卡各 25 个学习词，完成后推荐起始关卡。
- 250 个游戏词均可追溯到 Cambridge A2 Key 2025 官方词表条目；每关固定抽取 5 个代表词，共 50 题。
- 每题先显示简化圣经英文情境，再显示目标词和 4 个中文选项。
- 点击任一中文选项会立即检查答案并显示反馈，不再另设“检查答案”按钮。
- 情境句只作阅读提示；保留单词的英式优先朗读按钮。
- 同一词答对两次后标记为已掌握；答错词优先复习。
- 本关 25 词都至少练过一次且掌握率达到 70% 后开放最终挑战。
- 最终挑战为 8 题；答对至少 7 题即获得皇冠并解锁下一关。
- 测评结果、掌握度、皇冠、关卡解锁和未完成测评保存在当前浏览器；旧存档会迁移到 version 3。

## 本机运行

项目统一使用 pixi 提供 Node.js 22 环境。

请从当前 Git checkout/worktree 根目录启动。以下命令只用于测试 `codex/ket-50-word-fast-slice` 的 250 词开发分支，并启动临时本地开发服务：

```bash
cd "$(git rev-parse --show-toplevel)"
if [ "$(git branch --show-current)" != "codex/ket-50-word-fast-slice" ]; then
  printf '%s\n' "当前分支不是 codex/ket-50-word-fast-slice，已停止启动 250 词开发服务。"
  exit 1
fi
pixi install
pixi run npm ci
pixi run npm run dev -- -p 3001
```

该 guard 在 `git branch --show-current` 的输出不是 `codex/ket-50-word-fast-slice` 时会主动中止后续命令；在合并前，`feature/ket-bible-mvp` 仍是旧版，不能用于候选分支测试。

只有在上述启动命令实际成功运行，并依次确认服务进程、HTTP 200、真实浏览器页面和最小交互后，才可以在本机打开或分享该临时地址：

```text
http://localhost:3001/
```

这不表示 `3001` 当前已经启动或可访问。只有将该开发分支合并到正式分支并重新启动服务后，才在 `http://localhost:3000/` 做正式真实浏览器验收。

首页直接位于根地址，不再需要上游 GitHub Pages 使用的 `/bible-quiz-kids` 子路径。

完成合并后的正式生产模式：

```bash
pixi run npm run build
pixi run npm start -- -p 3000
```

## 测试与质量门

```bash
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
pixi run python -m unittest tests_py/test_extract_cambridge_a2.py -v
pixi run npm run test:selection-source
pixi run npm audit --audit-level=high
git diff --check
```

还可以按切片运行：

```bash
pixi run npm run test:content
pixi run npm run test:domain
pixi run npm run test:platform
pixi run npm run test:session
pixi run npm run test:ui
```

## 数据与隐私

- 档案、测评和学习进度只保存在当前浏览器的 `localStorage`（键名为 `bible-vocabulary-state`）。
- 不需要账号，不上传儿童姓名或学习记录，不连接云数据库。
- 清除浏览器网站数据会同时清除本机学习进度；不同浏览器、不同电脑或不同地址（例如 `3000` 与 `3001`）不会共享档案。
- 损坏存档会安全恢复为初始状态，并在页面显示提示。

## 内容与版权边界

- 新增圣经句子是忠于故事、接近 KET 难度的简化英文转述，不宣称逐字引用某个受版权保护的译本。
- 第一段故事听力取材于 Mark 4:35–41，采用简化英文。
- 上游代码和保留资源继续受根目录 MIT `LICENSE` 约束。
- 详细迁移决策见 `docs/plans/2026-07-11-ket-bible-migration.md`。

## 项目结构

- `app/`：Next.js 页面入口与中文元数据。
- `components/quiz/`：档案、10关路径、测评结果、题目卡和客户端状态容器。
- `lib/content/`：250词词库、10关映射、圣经情境与内容校验。
- `lib/learning/`：50题测评、推荐算法、掌握度、挑战规则和页面会话逻辑。
- `lib/storage.ts`：版本化本地存储与损坏恢复。
- `lib/speech.ts`：英式优先 Web Speech 封装。
- `tests/`：内容、领域、平台、会话、UI 和本地根路径测试。
- `docs/STATUS.md`：实施进度、RED/GREEN 与浏览器验收记录。

## 第一版限制

- 这是家庭本机 MVP，没有账号同步、排行榜、后台、广告或付费功能。
- 当前 250 词是从 Cambridge A2 Key 2025 官方词表中选择并逐项映射的教学集，不是完整官方词表覆盖；来源和审计见 `docs/audits/cambridge-a2-2025-coverage.md`。
- PET、拼读、发音与完整拼写暂不在第一阶段范围。
- 页面切换后的键盘焦点和 `prefers-reduced-motion` 仍可在后续可访问性迭代中增强。

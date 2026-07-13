# Bible Word Quest｜KET/PET 圣经单词闯关

这是一个面向 6–8 岁儿童的本地英语单词学习网站。当前快速切片以 KET 候选词的中文词义识别为核心，圣经故事提供孩子熟悉的简化英文情境。

项目基于开源项目 [kiku-jw/bible-quiz-kids](https://github.com/kiku-jw/bible-quiz-kids) 改造，保留其 MIT `LICENSE` 和来源说明。

## 第一版功能

- 最多 3 个本机儿童档案，每个孩子的测评和进度相互独立。
- 50 题分层入门测评，10 个难度关卡各 5 题，完成后推荐起始关卡。
- 50 个不重复 KET 候选 pilot 词，10 关各 5 词；这是流程验证集，不是完整官方词库。
- 每题先显示简化圣经英文情境，再显示目标词和 4 个中文选项。
- 同一词在不同练习轮次答对两次后标记为已掌握；答错词优先复习。
- 全部词至少出现一次且掌握率达到 70% 后开放最终挑战。
- 最终挑战抽取本关词数的 30%（向上取整），80% 正确即获得皇冠并解锁下一关。
- 测评结果、掌握度、皇冠和关卡解锁状态保存在当前浏览器；version 1 存档会迁移到 version 2。
- 单词和情境句继续使用浏览器 Web Speech 朗读，优先选择 `en-GB`。

## 本机运行

项目统一使用 pixi 提供 Node.js 22 环境。

请从当前 Git checkout/worktree 根目录启动。以下命令只用于测试 `codex/ket-50-word-fast-slice` 的 50 词开发分支，并启动临时本地开发服务：

```bash
cd "$(git rev-parse --show-toplevel)"
if [ "$(git branch --show-current)" != "codex/ket-50-word-fast-slice" ]; then
  printf '%s\n' "当前分支不是 codex/ket-50-word-fast-slice，已停止启动 50 词开发服务。"
  exit 1
fi
pixi install
pixi run npm ci
pixi run npm run dev -- -p 3001
```

该 guard 在 `git branch --show-current` 的输出不是 `codex/ket-50-word-fast-slice` 时会主动中止后续命令；在 `feature/ket-bible-mvp` 执行只会启动旧版，不能用于 50 词开发分支测试。

只有在上述启动命令实际成功运行，并依次确认服务进程、HTTP 200、真实浏览器页面和最小交互后，才可以在本机打开或分享该临时地址：

```text
http://localhost:3001/
```

这不表示 `3001` 当前已经启动或可访问。`feature/ket-bible-mvp` 当前的 `http://localhost:3000/` 仍是旧版；只有将 50 词开发分支合并到该正式分支并重新启动服务后，才在 `http://localhost:3000/` 做正式真实浏览器验收。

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

- 档案、测评和学习进度只保存在当前浏览器的 `localStorage`。
- 不需要账号，不上传儿童姓名或学习记录，不连接云数据库。
- 清除浏览器网站数据会同时清除本机学习进度。
- 损坏存档会安全恢复为初始状态，并在页面显示提示。

## 内容与版权边界

- 新增圣经句子是忠于故事、接近 KET 难度的简化英文转述，不宣称逐字引用某个受版权保护的译本。
- 第一段故事听力取材于 Mark 4:35–41，采用简化英文。
- 上游代码和保留资源继续受根目录 MIT `LICENSE` 约束。
- 详细迁移决策见 `docs/plans/2026-07-11-ket-bible-migration.md`。

## 项目结构

- `app/`：Next.js 页面入口与中文元数据。
- `components/quiz/`：档案、10关路径、测评结果、题目卡和客户端状态容器。
- `lib/content/`：50词 pilot 词库、10关映射、圣经情境与内容校验。
- `lib/learning/`：50题测评、推荐算法、掌握度、挑战规则和页面会话逻辑。
- `lib/storage.ts`：版本化本地存储与损坏恢复。
- `lib/speech.ts`：英式优先 Web Speech 封装。
- `tests/`：内容、领域、平台、会话、UI 和本地根路径测试。
- `docs/STATUS.md`：实施进度、RED/GREEN 与浏览器验收记录。

## 第一版限制

- 这是家庭本机 MVP，没有账号同步、排行榜、后台、广告或付费功能。
- 当前只有 50 个 KET 候选 pilot 词，尚未完成 Cambridge A2 Key 2025 官方词表导入、去重和覆盖审计。
- 第一阶段目标仍是 250 个词；当前 50 词切片用于先验证完整闯关流程。
- PET、故事听力课程、听音辨义、拼读和完整拼写暂不在第一阶段首页开放。
- Web Speech 的具体声音取决于浏览器和设备；没有 `en-GB` 时会退回其他英语声音。
- 页面切换后的键盘焦点和 `prefers-reduced-motion` 仍可在后续可访问性迭代中增强。

# Bible Word Quest｜KET/PET 圣经单词闯关

这是一个面向 6–8 岁儿童的本地英语单词学习网站。第一版以 KET/A2 词汇为主、PET/B1 为挑战层；圣经故事提供孩子熟悉的英文情境和听力材料，核心仍是记住单词中文意思、听懂单词并逐步学会拼读。

项目基于开源项目 [kiku-jw/bible-quiz-kids](https://github.com/kiku-jw/bible-quiz-kids) 改造，保留其 MIT `LICENSE` 和来源说明。

## 第一版功能

- 最多 3 个本机儿童档案，每个孩子的测评和进度相互独立。
- 新档案依次完成 6 道词义测评和 4 道拼读测评。
- 12 个 A2/KET 核心词，另有 3 个 B1/PET 挑战词。
- 词义练习：英文圣经情境在上，选择中文意思在下。
- 听音辨词：隐藏英文拼写，听单词或完整情境后选择中文意思。
- 拼读填空：从元音或字母组合中补全单词，例如 `b _ t` → `oa`。
- 完整拼词：按顺序点选 sound blocks，例如 `b` + `oa` + `t`。
- 圣经故事听力：英文短文、英文标题和出处，不显示整段中文翻译。
- 单词、情境句和故事均使用浏览器 Web Speech 朗读，优先选择 `en-GB`。
- 超出 KET 的故事词只在作答反馈后显示中文解释。
- 四条掌握度分别记录：`meaning`、`listening`、`phonics`、`spelling`，按 1/3/7 天安排复习。

## 本机运行

项目统一使用 pixi 提供 Node.js 22 环境。

```bash
cd "/Users/yebill/Desktop/AI_data_analysis/english games ester/bible-ket-kids"
pixi install
pixi run npm ci
pixi run npm run dev
```

浏览器打开：

```text
http://localhost:3000/
```

首页现在直接位于根地址，不再需要上游 GitHub Pages 使用的 `/bible-quiz-kids` 子路径。

生产模式：

```bash
pixi run npm run build
pixi run npm start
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
- `components/quiz/`：档案、学习主页、题目卡、故事听力和客户端状态容器。
- `lib/content/`：A2/B1 词库、圣经情境与内容校验。
- `lib/learning/`：测评、掌握度、自适应选词和页面会话逻辑。
- `lib/storage.ts`：版本化本地存储与损坏恢复。
- `lib/speech.ts`：英式优先 Web Speech 封装。
- `tests/`：内容、领域、平台、会话、UI 和本地根路径测试。
- `docs/STATUS.md`：实施进度、RED/GREEN 与浏览器验收记录。

## 第一版限制

- 这是家庭本机 MVP，没有账号同步、排行榜、后台、广告或付费功能。
- 当前只有 15 个演示词和 1 段故事，尚不是完整 KET/PET 词库。
- Web Speech 的具体声音取决于浏览器和设备；没有 `en-GB` 时会退回其他英语声音。
- 页面切换后的键盘焦点和 `prefers-reduced-motion` 仍可在后续可访问性迭代中增强。

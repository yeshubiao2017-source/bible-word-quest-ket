# React MVP 接线实施计划

> **执行要求：** 使用 `superpowers:subagent-driven-development` 按任务逐项实现；每个任务必须先 RED、再 GREEN，并依次通过规格复审与代码质量复审。

**目标：** 把已验证的 KET/PET 词库、儿童档案、双轨测评、四轨进度、本地存储和英式朗读接入现有 React 游戏外壳，形成可在 iPad 浏览器完成的最小 MVP。

**架构：** `lib/learning/session.ts` 只负责可测试的页面阶段、测评推进和练习题映射；`components/quiz/` 只负责可访问的触屏界面；`BibleQuiz` 是唯一浏览器适配层，负责 React 状态、`localStorage` 和 Web Speech。内容、领域状态和平台封装继续由现有模块提供，不在组件里复制业务规则。

**技术栈：** Next.js 16、React 19、TypeScript strict、Tailwind CSS 4、Framer Motion、Node test runner + `tsx`、浏览器 `localStorage`、Web Speech API。

---

## 已批准的体验边界

- 最多 3 个本地儿童档案；无账号、云同步、排行榜和后台。
- 新档案必须先完成词义 6 题，再完成拼读 4 题；两个结果独立保存。
- 学习主页按顺序提供：词义、听音辨词、拼读填空、完整拼词、圣经故事听力。
- 词义与听音辨词都选择中文意思；听音辨词在作答前遮住句中的目标词。
- 经文/圣经情境卡始终在答案控件上方；超纲词解释只在作答反馈后出现。
- 拼读填空选择缺少的元音或字母组合；完整拼词按 sound blocks 点选排序。
- 故事听力显示英文标题、英文短文和出处，不显示整段中文翻译。
- 所有单词、情境句和故事短文均可通过英式优先 Web Speech 朗读。
- 视觉采用 Duolingo 式绿色、圆角、厚底按钮和清晰进度条；第一版不做插画重绘和复杂奖励系统。

## Task 7A：会话状态机与流程测试

**文件：**

- 新建：`lib/learning/session.ts`
- 新建：`tests/session.test.ts`
- 修改：`package.json`
- 修改：`docs/STATUS.md`

- [ ] **Step 1：先写完整流程的失败测试**

测试必须使用真实 `WORDS`、`DIAGNOSTIC_IDS`、`addProfile`、`setDiagnosticResult` 和题目构造器，至少锁定：

```ts
assert.equal(nextProfileStep(profile), "meaning-diagnostic");
assert.equal(startDiagnostic(profile)?.track, "meaning");
assert.equal(DIAGNOSTIC_IDS.meaning.length, 6);
assert.equal(DIAGNOSTIC_IDS.phonics.length, 4);
```

完成 6 次推进后应返回 meaning `DiagnosticResult`；保存后转入 phonics；再完成 4 次后转入 home。meaning 与 phonics 分数不得互相覆盖。

- [ ] **Step 2：运行 RED**

```bash
pixi run npm run test:session
```

预期：因 `lib/learning/session.ts` 尚不存在而失败，且失败原因不是测试语法错误。

- [ ] **Step 3：实现最小纯逻辑 API**

模块提供以下边界，不读取 `window`、`localStorage` 或 React：

```ts
export type ProfileStep = "meaning-diagnostic" | "phonics-diagnostic" | "home";
export type PracticeMode = "meaning" | "listening" | "phonics" | "spelling";
export type DiagnosticSession = Readonly<{
  track: "meaning" | "phonics";
  index: number;
  score: number;
}>;

export function nextProfileStep(profile: ChildProfile): ProfileStep;
export function startDiagnostic(profile: ChildProfile): DiagnosticSession | null;
export function makeDiagnosticQuestion(
  session: DiagnosticSession,
  words: readonly WordEntry[],
  rng?: () => number,
): Question;
export function advanceDiagnostic(
  session: DiagnosticSession,
  correct: boolean,
):
  | Readonly<{ done: false; session: DiagnosticSession }>
  | Readonly<{ done: true; track: "meaning" | "phonics"; result: DiagnosticResult }>;
export function trackForPractice(mode: PracticeMode): Track;
export function makePracticeQuestion(
  mode: PracticeMode,
  word: WordEntry,
  rng?: () => number,
): Question;
export function maskTargetWord(sentence: string, targetWord: string): string;
```

`meaning` 与 `listening` 复用词义题；`phonics` 使用 scaffold；`spelling` 使用 ordering。遮词必须只替换 ASCII 英文整词，不能误替换更长单词的一部分。

- [ ] **Step 4：运行 GREEN 与全量回归**

```bash
pixi run npm run test:session
pixi run npm run test:domain
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
pixi run npm audit --audit-level=high
git diff --check
```

- [ ] **Step 5：提交并依次完成规格/质量复审**

```bash
git commit -m "feat: 添加学习会话状态机"
```

## Task 7B：触屏学习组件与静态渲染测试

**文件：**

- 新建：`components/quiz/learning-question-card.tsx`
- 新建：`components/quiz/profile-screen.tsx`
- 新建：`components/quiz/learning-home.tsx`
- 新建：`components/quiz/story-listening-screen.tsx`
- 新建：`tests/ui.test.tsx`
- 修改：`package.json`
- 修改：`docs/STATUS.md`

- [ ] **Step 1：先写服务端静态渲染失败测试**

使用 `react-dom/server`，不增加测试依赖。至少验证：

```ts
const html = renderToStaticMarkup(/* meaning QuestionCard */);
assert.ok(html.indexOf('data-section="bible-context"') < html.indexOf('data-section="answer-controls"'));
assert.equal(html.includes("门徒"), false); // 未作答时不显示 gloss
```

另渲染已反馈状态并确认 gloss 出现；渲染故事听力页并确认只有英文短文、出处和朗读按钮，没有中文全文字段；所有主按钮具备可读文本和至少 44px 的触控高度 class。

- [ ] **Step 2：运行 RED**

```bash
pixi run npm run test:ui
```

预期：新组件或新 props 尚不存在而失败。

- [ ] **Step 3：实现无平台副作用的受控组件**

`QuestionCard` 只接收题目、练习模式、反馈状态和回调；不直接读写存储。DOM 顺序固定为：进度/标题 → `bible-context` → 单词朗读/题目提示 → `answer-controls` → 反馈/gloss → 继续按钮。

```ts
type QuestionCardProps = Readonly<{
  question: Question;
  mode: PracticeMode | "diagnostic";
  progressLabel: string;
  contextSentence: string;
  glosses: readonly StoryGloss[];
  answered: boolean;
  correct: boolean | null;
  selectedAnswer: string;
  selectedTileIndexes: readonly number[];
  onSelect(answer: string): void;
  onSelectTile(index: number): void;
  onUndoTile(): void;
  onClearTiles(): void;
  onCheck(): void;
  onContinue(): void;
  onSpeak(text: string): void;
}>;
```

完整拼词使用 `selectedTileIndexes` 精确记录 tiles（不能用字符串包含关系猜测），逐块组成 `selectedAnswer`，并提供“撤销”与“清空”；其他题型使用单选按钮。gloss 仅在 `answered === true` 时渲染。

- [ ] **Step 4：运行 GREEN 与完整门禁**

```bash
pixi run npm run test:ui
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
pixi run npm audit --audit-level=high
git diff --check
```

- [ ] **Step 5：提交并依次完成规格/质量复审**

```bash
git commit -m "feat: 添加单词学习触屏组件"
```

## Task 7C：React 浏览器适配、旧流程替换与元数据

**文件：**

- 重写：`components/quiz/bible-quiz.tsx`
- 修改：`tests/ui.test.tsx`
- 修改：`app/layout.tsx`
- 修改：`styles/globals.css`
- 删除：`components/quiz/completion-screen.tsx`
- 删除：`components/quiz/question-card.tsx`
- 删除：`components/quiz/story-screen.tsx`
- 删除：`components/quiz/sound-manager.tsx`
- 删除：`lib/quiz-data.ts`
- 修改：`docs/STATUS.md`

- [ ] **Step 1：先扩展静态测试锁定浏览器外壳契约**

在不引入 jsdom 的前提下，用 `renderToStaticMarkup(<BibleQuiz />)` 锁定 hydration 前的安全外壳：必须渲染 `role="status"` 和“正在读取本机学习进度…”，不得渲染旧乌克兰语题库。`BibleQuiz` 导出并使用以下稳定提示文本，静态测试逐字锁定：

```ts
export const RECOVERY_NOTICE = "存档格式异常，已安全恢复。";
export const SAVE_ERROR_NOTICE = "暂时无法保存到本机。请检查浏览器存储。";
export const AUDIO_NOTICE = "当前浏览器暂时无法朗读，请继续完成题目。";
```

7A 的 session 测试已经锁定新档案 → meaning → phonics → home 和四种练习 track；7C 不再复制第二套流程状态机。真实 mount、点击、重载和浏览器 API 行为统一留到 Task 8 的真实浏览器验收。

- [ ] **Step 2：运行 RED**

```bash
pixi run npm run test:ui
```

预期：旧 `BibleQuiz` 未提供新的安全 loading shell 和提示常量，因此断言失败。

- [ ] **Step 3：实现唯一浏览器适配层**

`BibleQuiz` 在首次 mount 后调用：

```ts
const store = createStore(window.localStorage);
const loaded = store.load();
```

后续所有 `LearningState` 更新通过 `store.save(nextState)` 保存；读取损坏时显示“存档格式异常，已安全恢复”，写入失败时显示“暂时无法保存到本机”。朗读统一调用：

```ts
if ("speechSynthesis" in window && "SpeechSynthesisUtterance" in window) {
  speakText(text, {
    synth: window.speechSynthesis,
    Utterance: window.SpeechSynthesisUtterance,
  });
}
```

若浏览器不支持朗读，只显示非阻断提示。不得在 hydration 前访问 `window`。

页面阶段固定为：档案 → meaning diagnostic → phonics diagnostic → home。主页可进入 meaning/listening/phonics/spelling/story；练习作答用 `recordAnswer` 写入对应 track，完成后返回或继续下一词。

- [ ] **Step 4：替换旧上游流程并更新外观/元数据**

- 删除只服务于旧约西亚/耶利米多语言题库的组件和 `lib/quiz-data.ts`。
- 保留上游 GitHub attribution 链接与根目录 MIT `LICENSE`。
- `html lang` 改为 `zh-CN`；标题改为 `Bible Word Quest｜KET/PET 圣经单词闯关`；删除旧乌克兰语 Open Graph 地址。
- 全局主题改为明亮绿色、暖白背景、粗圆角、厚底触控按钮；不添加新图片或远程字体依赖。
- 所有容器使用 `min-width: 0`、合理 `max-width` 和换行，避免 iPad 横向溢出。

- [ ] **Step 5：运行 Task 7 全部门禁**

```bash
pixi run npm run test:session
pixi run npm run test:ui
pixi run npm run test:domain
pixi run npm run test:platform
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
pixi run npm audit --audit-level=high
git diff --check
```

- [ ] **Step 6：提交并依次完成规格/质量复审**

```bash
git commit -m "feat: 接入 KET 圣经单词学习流程"
```

## Task 7 完成条件

- 7A、7B、7C 三个提交均已通过规格复审和代码质量复审。
- 主代理重新运行全部测试、lint、TypeScript、build、audit 和 diff-check，使用 fresh 输出确认。
- 工作树干净；旧原型目录未修改；正式 repo 的 `LICENSE` 和 `upstream` remote 保留。
- 真实浏览器交互和两个 iPad 视口属于 Task 8，Task 7 只完成可构建、可测试的页面接线。

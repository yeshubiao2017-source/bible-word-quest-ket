# 题目自动朗读与情境词中文提示 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax.

**Goal:** 为词义题加入数据驱动的答题前情境词提示，以及安全、可取消、同题仅一次的“情境句 → 目标词”自动朗读。

**Architecture:** 保持 WordEntry.storyGlosses 为唯一提示来源；在内容校验与题卡渲染层分别保证其语义与展示位置。浏览器语音的逐句执行封装在 lib/speech.ts，独立的 lib/question-autoread.ts 管理 presentation key、sessionStorage 去重和运行令牌。BibleQuiz 只提供当前 screen、调用控制器和展示既有非阻断提示。

**Tech Stack:** TypeScript、React 19、Web Speech API、Node tsx --test、pixi、vinext/Cloudflare Sites。

**Approved design:** docs/superpowers/specs/2026-07-15-question-autoread-design.md

---

## 文件职责

- lib/content/validate.ts：验证 story gloss 是情境句中的辅助词，且不等于目标词。
- components/quiz/learning-question-card.tsx：在答题前的经文卡片内显示数据驱动提示。
- lib/speech.ts：构造英式优先 utterance，以结束事件串联两句话。
- lib/question-autoread.ts：纯逻辑的去重、session scope 与令牌取消控制器。
- components/quiz/bible-quiz.tsx：为当前题提供稳定 key，调用控制器，保留手动单词朗读。
- tests/content.test.ts、tests/ui.test.tsx、tests/speech.test.ts、tests/question-autoread.test.ts：锁定内容、呈现、语音顺序和快速切换/刷新降级。
- docs/STATUS.md、docs/handoffs/：只在全部验证和发布完成后记录事实。

### Task 1: 数据驱动提示与内容边界

**Files:**

- Modify: tests/content.test.ts:20-70, 253-263
- Modify: tests/ui.test.tsx:109-175
- Modify: lib/content/validate.ts:60-71, 267-285
- Modify: components/quiz/learning-question-card.tsx:83-108, 200-216

- [ ] **Step 1: 写入失败断言**

在 tests/ui.test.tsx 的 before markup 断言中，用下列断言替换“答题前不显示门徒”的旧断言：

~~~ts
assert.match(before, /故事词语提示/);
assert.match(before, /disciples/);
assert.match(before, /门徒/);
assert.ok(before.indexOf("门徒") < before.indexOf('data-section="answer-controls"'));
assert.doesNotMatch(before, /boat：/);
~~~

在 tests/content.test.ts 的 catalogCases 增加：

~~~ts
{
  name: "gloss term absent from context",
  input: catalogWith({ storyGlosses: [{ term: "apostles", meaningZh: "使徒" }] }),
  expected: "catalog[0].storyGlosses[0].term must occur in contextSentence",
},
{
  name: "gloss repeats target word",
  input: catalogWith({ storyGlosses: [{ term: "boat", meaningZh: "船" }] }),
  expected: "catalog[0].storyGlosses[0].term must not equal word",
},
~~~

- [ ] **Step 2: 确认失败**

Run:

~~~bash
pixi run npm run test:content
pixi run npm run test:ui
~~~

Expected: content test 缺少新增错误；UI test 缺少答题前的“门徒”。

- [ ] **Step 3: 实现最小内容与 UI 改动**

在 lib/content/validate.ts 添加严格完整匹配，不能复用允许词尾变形的 containsWholeAsciiWord：

~~~ts
function containsExactWholeAsciiWord(text: string, term: string): boolean {
  const escapedTerm = escapeRegularExpression(term);
  return new RegExp("(^|[^A-Za-z])" + escapedTerm + "($|[^A-Za-z])", "i").test(text);
}
~~~

在每个有效 gloss 上添加：

~~~ts
if (!containsExactWholeAsciiWord(contextSentence, gloss.term)) {
  errors.push(path + ".storyGlosses[" + glossIndex + "].term must occur in contextSentence");
}
if (gloss.term.toLowerCase() === word.toLowerCase()) {
  errors.push(path + ".storyGlosses[" + glossIndex + "].term must not equal word");
}
~~~

把现有 glosses 区块移到 bible-context section 内、reference 段落之后、answer-controls 之前。保留原有故事词语提示、dl、term/meaning markup 与 glosses.length 条件；答题反馈区不再渲染同一提示。

- [ ] **Step 4: 确认通过**

Run:

~~~bash
pixi run npm run test:content
pixi run npm run test:ui
~~~

Expected: 两个命令 PASS；boat 仍有四个中文选项，选择正确答案只提交一次。

- [ ] **Step 5: 提交本切片**

~~~bash
git add lib/content/validate.ts components/quiz/learning-question-card.tsx tests/content.test.ts tests/ui.test.tsx
git commit -m "feat: 答题前显示情境词提示"
~~~

### Task 2: 可注入的顺序语音原语

**Files:**

- Modify: tests/speech.test.ts:1-26, 105-360
- Modify: lib/speech.ts:1-197

- [ ] **Step 1: 写入顺序和取消的失败测试**

在 tests/speech.test.ts 定义可手动触发事件的 fake：

~~~ts
class SequenceUtterance {
  readonly text: string;
  lang = "";
  voice?: unknown;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) {
    this.text = text;
    utterances.push(this);
  }
}
~~~

新增测试调用 speakInOrder(sentence, "boat", { synth, Utterance: SequenceUtterance })。先断言 calls 为 ["cancel", "speak:sentence"]；仅在调用 utterances[0].onend 后断言出现 "speak:boat"。断言两个 utterance 都选中既有 en-GB fake voice。

新增取消测试：调用返回 sequence.cancel()，再触发第一句 onend，断言 target word 没有朗读。

- [ ] **Step 2: 确认失败**

Run:

~~~bash
pixi run npm run test:platform
~~~

Expected: tests/speech.test.ts 因 speakInOrder 未导出而 FAIL；原有 speakText 测试继续提供兼容基线。

- [ ] **Step 3: 实现只取消一次的 speakInOrder**

在 lib/speech.ts 导出：

~~~ts
export type SpeechSequence = Readonly<{ cancel(): void }>;

export type SpeechSequenceResult =
  | Readonly<{ ok: true; sequence: SpeechSequence }>
  | SpeakResult;

export function speakInOrder<TUtterance extends object = UtteranceLike>(
  firstText: string,
  secondText: string,
  options: SpeechOptions<TUtterance> = {},
  onError?: () => void,
): SpeechSequenceResult;
~~~

提取内部 utterance 准备函数，复用 readProperty、writeProperty 和英式 voice selection。speakInOrder 仅在开始时调用一次 synth.cancel；第一句 onend 在 active 为 true 时构造并朗读第二句；两句 onerror 在 active 时令序列失效并调用 onError。返回 cancel 必须先将 active 设为 false，再安全调用 synth.cancel。第二句前绝不再次 cancel。

- [ ] **Step 4: 确认通过**

Run:

~~~bash
pixi run npm run test:platform
~~~

Expected: 新 sequence 测试、既有英式优先、hostile API 和手动单词朗读测试全部 PASS。

- [ ] **Step 5: 提交本切片**

~~~bash
git add lib/speech.ts tests/speech.test.ts
git commit -m "feat: 支持顺序朗读情境句和单词"
~~~

### Task 3: presentation key、会话去重与过期回调保护

**Files:**

- Create: lib/question-autoread.ts
- Create: tests/question-autoread.test.ts

- [ ] **Step 1: 写入控制器的失败测试**

测试使用可注入 startSequence 和 SessionStorageLike fake。验证：同一 presentationKey 第二次不启动；reader.cancel 后旧 sequence 的 completeFirst 不读旧单词；新 key 取消旧 sequence 且只完成新 sequence；当前 sequence 的失败回调只调用一次 onUnavailable，已失效 sequence 的失败回调不调用它；getItem 或 setItem 抛错时 allowVolatile 为 false 不启动、allowVolatile 为 true 在同一页面生命周期内仍只启动一次。

测试 request 使用：

~~~ts
{
  presentationKey: "round:one:0:a2-boat",
  sentence: "Jesus got into the boat.",
  targetWord: "boat",
  allowVolatile: true,
  onUnavailable() {
    unavailable += 1;
  },
}
~~~

- [ ] **Step 2: 确认失败**

Run:

~~~bash
pixi run npm exec -- tsx --test tests/question-autoread.test.ts
~~~

Expected: FAIL，ERR_MODULE_NOT_FOUND 指向 ../lib/question-autoread。

- [ ] **Step 3: 实现纯控制器与 placement scope 存取**

创建 lib/question-autoread.ts 并导出：

~~~ts
export type SessionStorageLike = Readonly<{
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}>;

export type QuestionAutoReadRequest = Readonly<{
  presentationKey: string;
  sentence: string;
  targetWord: string;
  allowVolatile: boolean;
  onUnavailable(): void;
}>;

export type StartSequence = (request: Readonly<{
  sentence: string;
  targetWord: string;
  onError(): void;
}>) => SpeechSequenceResult;

export type QuestionAutoReader = Readonly<{
  start(request: QuestionAutoReadRequest): Readonly<{ started: boolean; persistent: boolean }>;
  cancel(): void;
  placementScope(profileId: string, restart: boolean): Readonly<{ value: string; persistent: boolean }>;
}>;

export function createQuestionAutoReader(args: Readonly<{
  storage: SessionStorageLike | null;
  startSequence: StartSequence;
  createScope(): string;
}>): QuestionAutoReader;
~~~

从 lib/speech.ts 导入 SpeechSequenceResult。createQuestionAutoReader 接收 storage、startSequence 和 createScope。seen key 使用 prefix + ":seen:" + presentationKey；测评 scope 使用 prefix + ":placement:" + profileId。placementScope 在 restart 为 false 时返回已存 scope，在 restart 为 true 时生成并覆盖为新 scope。start 先取消旧 sequence，再检查 memory set 和 storage，随后在朗读前写入 storage；storage 抛错时只允许 allowVolatile 为 true 的 memory 降级。若 startSequence 返回 ok 为 false，或当前 sequence 的 failure callback 触发，必须只对仍是 active run 调用 request.onUnavailable。

- [ ] **Step 4: 确认通过**

Run:

~~~bash
pixi run npm exec -- tsx --test tests/question-autoread.test.ts
~~~

Expected: PASS；去重、旧 callback 失效、storage 降级和 restart 新 scope 均由 fake 注入证明。

- [ ] **Step 5: 提交本切片**

~~~bash
git add lib/question-autoread.ts tests/question-autoread.test.ts
git commit -m "feat: 防止题目自动朗读重复和串题"
~~~

### Task 4: 接入 BibleQuiz，保留既有答题和手动朗读

**Files:**

- Modify: components/quiz/bible-quiz.tsx:1-80, 140-180, 294-465
- Modify: lib/question-autoread.ts
- Modify: tests/question-autoread.test.ts
- Modify: tests/ui.test.tsx:74-175

- [ ] **Step 1: 写入 screen key 接线的失败测试**

在 tests/question-autoread.test.ts 增加 questionPresentationKey 的精确失败断言：

~~~ts
assert.equal(
  questionPresentationKey("placement-scope", "placement", 0, "a2-boat"),
  "placement-scope:placement:0:a2-boat",
);
assert.notEqual(
  questionPresentationKey("placement-scope", "placement", 1, "a2-boat"),
  questionPresentationKey("placement-scope", "placement", 0, "a2-boat"),
);
~~~

保留 UI 断言：唯一手动按钮仍为 aria-label="朗读单词"，不存在 aria-label="朗读情境句"。

- [ ] **Step 2: 确认失败**

Run:

~~~bash
pixi run npm exec -- tsx --test tests/question-autoread.test.ts
~~~

Expected: 因 questionPresentationKey 未导出而 FAIL。

- [ ] **Step 3: 在页面以 effect 接入控制器**

在 lib/question-autoread.ts 导出：

~~~ts
export function questionPresentationKey(
  scope: string,
  screenKind: "placement" | "round",
  index: number,
  wordId: string,
): string {
  return [scope, screenKind, String(index), wordId].join(":");
}
~~~

在 BibleQuiz import useCallback、createQuestionAutoReader、questionPresentationKey 和 speakInOrder。把 addNotice 改为 useCallback，保证 useEffect 依赖稳定。hydration 后用 useRef 保存 createQuestionAutoReader 的结果，向其注入 window.sessionStorage、speakInOrder 和安全 scope factory。

扩展 PlacementScreen 与 RoundScreen，保存 autoReadScope 与 allowVolatile。beginRound 创建 scope，handleContinue 为同一轮的下一题传递 scope。beginPlacement(restart) 调用 placementScope(currentProfile.id, restart)；已有测评且 scope 不可持久化时将 allowVolatile 设为 false。

使用 questionPresentationKey 由 scope、screen.kind、当前 index 和 screen.word.id 组成 presentationKey。在题目 screen 的 useEffect 中调用 reader.start，并把 onUnavailable 映射为 addNotice(AUDIO_NOTICE)；cleanup 调用 reader.cancel。handleSpeak 的第一行调用 reader.cancel，再执行原有 speakText，因此按钮只朗读当前目标词。

不得改动 recordAnswer、continuePlacement、advanceWordRound、localStorage key 或四选项即时判题逻辑。

- [ ] **Step 4: 确认通过**

Run:

~~~bash
pixi run npm run test:ui
pixi run npm exec -- tsx --test tests/question-autoread.test.ts
pixi run npm run test:platform
~~~

Expected: PASS；提示、按钮保留、语音顺序、取消和 storage 降级均受测。

- [ ] **Step 5: 提交本切片**

~~~bash
git add components/quiz/bible-quiz.tsx lib/question-autoread.ts tests/ui.test.tsx tests/question-autoread.test.ts
git commit -m "feat: 题目出现时自动朗读"
~~~

### Task 5: 完整质量门、真实浏览器与私有 Sites 发布记录

**Files:**

- Modify after verified release: docs/STATUS.md
- Create after verified release: docs/handoffs/2026-07-15-sites-v2-after-autoread.md

- [ ] **Step 1: 运行全量机械质量门**

Run:

~~~bash
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run npm run build
pixi run npm audit --audit-level=high
git diff --check
~~~

Expected: 所有命令退出码为 0；构建生成 dist/server/index.js；高危依赖审计为 0；差异无空白错误。

- [ ] **Step 2: 隔离本地 Sites 真实浏览器复验**

启动本工作树的生产预览，不触及 feature/ket-bible-mvp 的 3000 服务：

~~~bash
pixi run npm run start -- --port 3004
~~~

在浏览器创建临时本地档案，进入 boat，确认 disciples：门徒在答案前，选择“船”立即显示正确反馈，继续下一题，快速返回并恢复同一测评题，刷新后重新进入该题。确认无白屏、横向滚动或新增 console error/warn。自动语音顺序以 Task 2–4 注入式测试为机械证据；浏览器只记录 API 可用或静默拦截的可观察事实。

- [ ] **Step 3: 发布并在私有 Sites 地址复验**

先提交通过质量门的精确源码；使用 Sites hosting connector 打包当前 dist、保存一个版本并调用 deploy_private_site_version；轮询 get_deployment_status 至 succeeded。若 connector 只提供公开部署，停止并请求用户授权。发布后在私有 Sites 地址完成 boat 的提示、即时答题、继续并刷新恢复最小路径，并检查控制台没有应用 error/warn。不得将 localhost localStorage 当作线上数据，也不得发布到公开站点。

- [ ] **Step 4: 记录事实并提交文档**

仅在 Step 1–3 通过后，在 docs/STATUS.md 增加 2026-07-15 记录：自动顺序测试、disciples：门徒答题前展示、取消/不可用降级、完整质量门、本地浏览器、私有 Sites 浏览器和新版本发布。创建 handoff，写明新发布提交、Sites Version 2、保留的 1a0532c 基线、服务/分支边界和下一步建议。

~~~bash
git add docs/STATUS.md docs/handoffs/2026-07-15-sites-v2-after-autoread.md
git commit -m "docs: 记录 Sites 自动朗读版本验证"
~~~

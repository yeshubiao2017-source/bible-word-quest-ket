# Cambridge A2 Key 2025｜完整课程覆盖审计

更新时间：2026-07-16

## 结论

Bible Word Quest 当前课程逐项消费 Cambridge A2 Key and A2 Key for Schools Vocabulary List（August 2025）字母表部分的全部 1,727 个稳定来源条目，并将 5 个重复 headword 的词义或来源变体聚合为 1,722 张儿童可见学习卡。课程共 49 关、5 个大等级；来源条目、题目 ID、学习卡 ID、关卡容量和运行时内容均有机械反向核对。

这里的“完整覆盖”只表示本项目已覆盖下述官方 PDF 字母表部分的全部稳定条目，不代表 Cambridge 对本游戏、难度排序、中文释义或原创语境的认可。

## 官方来源与版权边界

- 官方准备页：<https://www.cambridgeenglish.org/exams-and-tests/qualifications/key/preparation/>
- 官方 PDF：<https://www.cambridgeenglish.org/Images/506886-a2-key-2020-vocabulary-list.pdf>
- 标题：A2 Key and A2 Key for Schools Vocabulary List
- 版本：August 2025；32 页；© UCLES 2025
- 2026-07-16 重新下载文件的 SHA-256：`2abe174d067cd17ffa061cfc4bbbc0e5a55185ac696a5ef8ba49372c753a3ad6`
- 来源 manifest：`data/sources/cambridge-a2-2025.json`
- 聚合审计：`data/derived/cambridge-a2-2025-audit.json`
- 完整抽取 master 保存在 Git 忽略目录 `data/derived/private/`；官方 PDF 只在 `/tmp` 验证，不提交仓库。

官方词表只用于确定 headword、词性、来源页和稳定来源身份。中文释义、四个中文选项和英文教学情境均由项目数据提供；经文相关内容继续使用简化原创转述，不逐字复制某个有版权的圣经译本。新增普通词语境使用项目原创的 `Faith-life context · original`，不把字典例句或官方 PDF 释义直接作为儿童题面。

## 1,727 → 1,722 → 49

| 审计项 | 结果 |
| --- | ---: |
| 官方字母表 stable ID | 1,727 / 1,727，唯一且全部反向连接 |
| 运行时 question ID | 1,727，唯一 |
| 儿童可见 card ID | 1,722，唯一 |
| 关卡 | 49 |
| 大等级 | 5（10、10、10、10、9 关） |
| 水平测试代表题 | 每个大等级 10 题，共 50 题 |
| 前 250 张卡回归 | card/question ID、stable ID、来源页和关卡全部保持 |

完整关卡容量为：

- 第 1–10 关：每关 25 张卡；
- 第 11–20 关：每关 30 张卡；
- 第 21–30 关：每关 35 张卡；
- 第 31–40 关：每关 40 张卡；
- 第 41–48 关：每关 50 张卡；
- 第 49 关：22 张卡。

合计为 `10×25 + 10×30 + 10×35 + 10×40 + 8×50 + 22 = 1,722` 张卡。

5 个重复 headword 为：

| headword | stable ID |
| --- | --- |
| `coat` | `coat::n::01`、`coat::n::02` |
| `it` | `it::pron`、`it::n` |
| `may` | `may::n`、`may::modal-v` |
| `miss` | `miss::n`、`miss::v` |
| `visit` | `visit::v`、`visit::n` |

这些条目共享相应 card ID，但保留不同 question ID；关卡、掌握度和复习优先级按 card ID 计算，实际出题按已作答次数轮换 question ID，因此不会把同一 headword 的变体重复计为多张学习卡。

## 内容审计

- 运行时共 1,727 道词义题和 1,722 张学习卡；全部题目含目标词、中文正确答案、4 个唯一中文选项、稳定来源 ID、可接受拼写和合法 reference。
- 250 道冻结课程题保持 `bible-story` 简化原创圣经语境；1,477 道题使用 `faith-life` 原创语境，其中包括前 10 关新增的 `visit` 名词变体。
- `data/game/cambridge-a2-content-overrides.json` 含 401 个按 stable ID 驱动的人工释义或语境修订；生成器在缺少可审阅内容时会失败，不会静默写入空释义。
- 最长英文情境为 194 个字符；运行时不存在通用占位句，也不存在不含目标词的情境。
- `boat` 回归边界保持：情境句为 `Jesus got into the boat, and his disciples followed him.`，数据驱动提示为 `disciples：门徒`，自动朗读顺序为情境句后接 `boat`。

## 可重跑质量门

2026-07-16 在 `codex/sites-private-test` 隔离 worktree 中得到以下结果：

```text
python -m unittest discover -s tests_py -v
PASS：44 / 44，无跳过；真实官方 PDF 回归、构建器和安全边界均通过

npm run test:full-source
PASS：13 / 13；REQUIRE_SELECTION_SOURCE=1，无跳过

npm test
PASS：91 / 91

npm run lint
PASS：0 errors、0 warnings

npm run typecheck
PASS

npm run build
PASS：生成 dist/server/index.js 与 dist/.openai/hosting.json

npm audit --audit-level=high
PASS：0 vulnerabilities

git diff --check
PASS
```

生产构建保留 vinext 当前的路由分类提示；完整静态课程使主要客户端课程 chunk 约为 1.1 MB，并触发 Vite 的 500 kB 体积提示。该提示不改变上述覆盖和行为结果，但应作为以后按关卡懒加载内容时的性能优化入口。

## 证据文件

- 完整来源映射：`data/game/cambridge-a2-full-selection.json`
- 运行时内容：`lib/content/word-seeds/level-01.ts` 至 `level-49.ts`
- 内容人工修订：`data/game/cambridge-a2-content-overrides.json`
- 来源构建器：`tools/vocab/build_full_curriculum.py`
- 内容构建器：`tools/vocab/build_word_seed_levels.py`
- 来源与运行时反向审计：`tests/full-curriculum.test.ts`
- 构建器测试：`tests_py/test_build_full_curriculum.py`、`tests_py/test_build_word_seed_levels.py`

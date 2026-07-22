# Level 37 基督徒生活情境试点审计

## 结论

本试点基于 Version 10 后的独立分支实施，未修改或发布线上私有版本。

用户已于 2026-07-21 审阅并确认本试点的三类情境风格可继续使用：具体故事使用“圣经情境”，现代教会／家庭／学习场景使用“基督徒生活情境”，无法自然关联时保留“生活情境”。该确认授权后续关卡按相同边界继续开发；私有发布仍须在完整下一批验收后单独确认。

当前运行时 Level 37 共 40 题：

- `bible-story`：12 条（30%），其中 10 条为本试点新增人工审阅的原创圣经故事复述，2 条为原有内容。
- `christian-life`：28 条（70%），覆盖现代基督徒家庭、教会日程、主日学、服事及圣经历史学习。
- `faith-life`：0 条。

因此本关 40 条情境均有明确圣经或基督徒生活导向，但两类来源在页面上明确区分，不把现代内容伪装成经文。

## 词义对齐

- `follow` 保持社交媒体义和中文答案“关注”，改写为：`Mia can follow the church Bible club online with a parent.`；未改成门徒“跟随耶稣”的另一词义。
- 修正 `quarter::n` 的旧英文释义错配：由“城市区域”改为“one of four equal parts of something”，与“四分之一”一致。
- 修正 `collect::v` 的旧英文释义错配：由“收款”改为“to bring things together from different places or people”，与“收集”及五饼二鱼情境一致。

## 新增圣经故事情境

| 词 | 原创情境主题 | 出处 |
| --- | --- | --- |
| `wooden` | Noah 建造木方舟 | Genesis 6:14–22 |
| `weather` | 湖上风暴 | Mark 4:35–41 |
| `centre` | 枯手者站在中间 | Luke 6:8–10 |
| `earring` | 金牛犊 | Exodus 32:2–4 |
| `design` | 会幕设计 | Exodus 25:8–9 |
| `stomach` | Jonah 在大鱼腹中祷告 | Jonah 1:17–2:1 |
| `camping` | 以色列人在旷野安营 | Numbers 9:17–18 |
| `collect` | 收集五饼二鱼后的余粮 | John 6:12–13 |
| `fishing` | 满网的鱼 | Luke 5:4–10 |
| `sailing` | Paul 航往 Rome | Acts 27:1–20 |

以上均为儿童可理解的原创简化复述，不复制受版权保护的译文。

## 防回归

新增测试锁定以下行为：

- Level 37 仍为 40 题，且 12 条 `bible-story`、28 条 `christian-life`、0 条 `faith-life`。
- 38 条试点 question ID 均属于当前运行时 Level 37。
- 每句包含目标词；圣经故事必须有 `· simplified` 出处，基督徒生活必须显示原创来源。
- `follow` 继续匹配“关注”词义；`quarter`、`collect` 的修订词义保持不回退。
- UI 分别显示“圣经情境”“基督徒生活情境”“生活情境”。

## 验证证据

```bash
pixi run npm test
pixi run npm run lint
pixi run npm run typecheck
pixi run python -m unittest discover -s tests_py
pixi run npm run build
git diff --check
```

结果：应用测试 103 项通过、2 项因本 worktree 无私有 Cambridge master 而按设计跳过；Python 构建器测试 50 项通过、6 项跳过；lint、类型检查和生产构建通过。构建仅保留既有的大 chunk 与 vinext 路由分类提示。

本地管理员审阅抽查：

- `collect`：显示“圣经情境”、五饼二鱼原创句及 `John 6:12–13 · simplified`。
- `follow`：显示“基督徒生活情境”、正确的社交媒体“关注”句及原创来源。
- 答题、继续流程正常，浏览器控制台无 error。

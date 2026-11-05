---
kind: reference
status: implemented
---
# 复刻度推进循环

本文件拥有“定时继续完善复刻度”这套自动化循环的设计、提示词结构与运行方式。循环按组件族逐轮推进[组件实施清单](../conversation-ui-design.md#组件实施清单先实现后统一视觉对照)与[状态覆盖口径](../manus-replication-execution.md#验收口径关键状态覆盖)中仍缺的部分，每轮只动一个组件族，产出可复核的改动与证据，不直接改共享交付。

## 为什么是循环而不是一次性长任务

复刻度不是单点任务：57 个组件族各有符号、状态和官方证据缺口，任何一轮都只能推进一小块。因此提示词要解决四个问题，单纯“把要求写全”解决不了：

1. **连续性**：每轮必须知道上一轮做到哪里，否则会重复劳动或随机漂移。解法是把选择结果记进 `reports/fidelity-loop/ledger.json`，选择器按“符号缺口、状态缺口、可验证性、最久未碰”打分，并让失败过的族降权。
2. **单元大小**：一次给整个“复刻度”必然摊薄。解法是调度器先把单元切到一个组件族，提示词里写死“不要换族、不要顺手扩写”，把预算收敛到能在一轮内闭环的范围。
3. **证据纪律**：最容易发生的退化是把自动检查通过、产品基线通过、布局模拟写成“官方一致”。解法是在提示词里固定事实来源优先级、固定三件事分开报告（自动检查／人工视觉／官方同状态证据），并明确没有同状态截图就记缺口。
4. **不可逆动作**：无人值守时最危险的是提交、推送、重建共享 `dist/`、改阈值或删断言。解法是硬边界前置、只允许在隔离 worktree 内改文件，产物是补丁与报告，由人决定是否采纳。

## 提示词结构

单轮提示词由[模板](../../scripts/loop/prompt.md.tmpl)渲染，固定十段，顺序即优先级：

| 段落 | 作用 | 缺失时的失败模式 |
| --- | --- | --- |
| 0 硬边界 | 禁止提交/推送/部署、禁止伪造官方证据、禁止放宽阈值、只改隔离工作树 | 无人值守轮次污染主线或证据 |
| 1 本轮单元 | 由调度器给定组件族、焦点符号、符号数、专项、缺口、预生成简报与规格包 | 模型自选范围，偏向熟悉的部分 |
| 2 基线门禁 | 先给未改动工作树上的门禁结果，既有失败不再被当成本轮回归去修 | 被无关红门禁带偏，整轮不碰目标组件 |
| 3 事实来源优先级 | 运行行为 > 组件清单 > 恢复源码 > 官方采集 > 本地 mock | 拿 mock 行为冒充官方行为 |
| 4 执行步骤 | 定位 → 补状态 → 最小实现 → 接线 → 验证 → 记账 | 只改 UI 不改投影，或漏掉消费者 |
| 5 完成定义 | 逐条勾选，区分三种证据 | “做完了”但没有可复核证据 |
| 6 预算与停止条件 | 时间盒、重试上限、根因在共享层时的影响面声明 | 无限重试或连锁重构 |
| 7 输出契约 | `report.md` 固定小节 + `ledger-row.json` + 固定摘要行 | 结果无法被下一轮或人复用 |
| 8 反模式自查 | 项目历史上真实踩过的坑 | 同类缺陷复发 |

模板刻意写成“可机械渲染”：所有具体值都是占位符，每次运行由 `tick.py` 填入，因此提示词本身可以进版本控制、被评审、被 A/B 对比，而不是散落在一次性的对话里。

## 调度与状态

- 选择器：[`scripts/loop/tick.py`](../../scripts/loop/tick.py) 读取最新的组件族矩阵与 ledger，按分数选出一族并挑出一个焦点符号，渲染 `prompt.md`、`brief.md` 与 `packet.json`；两天内碰过的族默认跳过，避免连续空转。
- 执行器：[`scripts/loop/run.sh`](../../scripts/loop/run.sh) 建立隔离 worktree、刷新指标、跑 agent、跑快速门禁、导出补丁。
- 提示词：[`scripts/loop/prompt.md.tmpl`](../../scripts/loop/prompt.md.tmpl) 渲染出的 `prompt.md`。
- 单元简报：调度器预生成 `brief.md`（符号清单、本地渲染器、按渲染器名检出的源码文件）、`spec-pack/` 与 `focus-source.md`（焦点符号的恢复源码摘录，按行定位）。定位这类确定性工作交给脚本，模型只做判断与改写，避免整轮耗在搜索上；恢复源码迁移过位置时按文件名回退查找。
- 模型路由：[`scripts/loop/model.patch.yml`](../../scripts/loop/model.patch.yml) 把 headless 会话接到本机回环代理，凭据不出本机。
- 定时器：[`scripts/loop/systemd/`](../../scripts/loop/systemd/) 中的 service 与 timer，默认每日 04:10（含 15 分钟随机延迟），`Persistent=true` 保证关机错过的一次会补跑。

每轮产物写在 `reports/fidelity-loop/<runId>/`：`prompt.md`、`brief.md`、`packet.json`、`spec-pack/`、`agent.log`、`gates.txt`、`report.md`（agent 在工作树内写，调度器复制出来）、`change.patch`、`changed-files.txt`，以及 `ledger.json` 里的一行状态。`reports/` 属于本机证据，不随版本库分发。

## 隔离与基线

无人值守轮次必须与人正在编辑的工作树分开，同时又要延续未提交的进展：

工作树默认放在仓库外固定深度处（`WORKTREE_ROOT`，默认 `/data/code/loops/fidelity/<runId>`）：`apps/desktop/scripts/reference.mjs` 用相对层级定位只读参考检出，嵌在 `reports/` 下会让类型检查找不到参考仓库。

- 默认 `SNAPSHOT_DIRTY=1`：从 `HEAD` 建 detached worktree，把当前工作树的已修改与未跟踪文件快照进去，并在**该 worktree 内**提交一个基线 commit。agent 的改动因此相对快照干净可比，主工作树与分支不受影响。
- `SNAPSHOT_DIRTY=0 BASE_REF=<ref>`：只基于指定提交，用于复现或对照。
- 指标刷新在另一个一次性 worktree 内完成，因为 `reports/summary/` 下是已入库的证据文件，无人值守轮次不得改写。

## 运行方式

```sh
# 只做选择与归档，不调用模型（冒烟）
NO_AGENT=1 scripts/loop/run.sh

# 指定组件族与预算
BUDGET_MINUTES=40 RUN_ID=manual-1 scripts/loop/run.sh

# 安装 / 立即运行 / 移除每日定时器
sudo scripts/loop/install_timer.sh install
sudo scripts/loop/install_timer.sh now
sudo scripts/loop/install_timer.sh remove
```

## 边界与限制

- headless 会话的执行速度受本机模型路由限制：单轮定位耗时可能超过实现耗时，因此默认预算 60 分钟，并靠“焦点符号 + 预生成简报”压缩探索；连续 `agent-failed` 会通过 ledger 降权并由下次运行换族。
- headless 会话没有浏览器专项能力，视觉与像素核对不会被它证明；提示词要求把“未执行：headless 无浏览器”写进报告，人工复核仍是必经步骤。
- 循环产出补丁而不是合并结果；采纳、提交、推送和共享预览更新仍需当轮授权。
- 选择器只读机械指标，不理解业务价值排序；`--force-family` 用于人工指定下一个单元。
- 组件族矩阵与符号分类是机械证据，不等于官方视觉验收；循环推进的是“缺口收敛”，不是“百分比达标”。

---
kind: reference
status: design
---
# 当前条件下的最佳复刻方案

本文件回答一个问题：**在“原始安装包已不在本机、参考树只读、无 source map”的现实条件下，怎样把复刻做到当前能做到的最好。** 结论先给：不追求像素全等，而是用三层证据（token → 契约 → 渲染）把 **247 个可恢复符号** 收敛到“结构一致、语义 token 一致、可见区域抽查一致”，并用门禁把结论钉住。

## 1. 当前可用资产（已实测）

| 资产 | 内容 | 用途 |
| --- | --- | --- |
| 恢复模块 | 6,562 个模块文件 / 6,545 个 canonical 工厂（chunk 635/635，canonical 缺文件 0） | 组件结构、类名、文案的唯一真值 |
| `tailwind.css` | 5,112 条规则，其中 3,277 条可归因到具体类名（含 2,570 条任意值） | 把类名解析成声明 |
| `tokens.css` | 500 个 CSS 变量 | 颜色/间距/圆角真值 |
| 静态契约 | 247 个符号里有 140 个拿到字面类契约，107 个需在更宽窗口确认 | 移植工作单 |
| 参考组件画廊 | 24 个组件，**16 个渲染有内容**（8 个空壳） | A 类抽样像素 |
| 交付侧 | 260 符号实现 + 26 项 fast gate + 族套件 + 规格冻结 | 验收与回归 |

## 2. 明确做不到的（不要在这些上面花时间）

- **原始包重反编译**：`manus-original/`、`artifacts/manus/` 不在本机，全盘无 `*.dmg/*.xapk/*.asar`；且 chunk 层已抽取完整（canonical 缺文件 0），真值只剩 68 个从未捕获的 id，且它们不被任何组件符号引用。
- **source map**：官方产物里应用区 0 个，无法获得。
- **像素全等**：字体栈、DPR、亚像素渲染与参考运行时不可完全复现；公开声明“像素 ≤1%”只在同状态抽查上成立。
- **13 个无样式证据符号**：`TER/TBT/TLa/TLo/T6i/Ra2/roG/Ro9/RvJ/RkM/RkT/RkZ/Rjs`——按约定放弃。

## 3. 最佳策略（三条，按杠杆排序）

### ① 先建“参考名 → 交付 token”别名层（已落地，收益最大）

参考类名里共用到 **35 个 CSS 变量**（`--text-primary` 29 次、`--border-dark` 20 次、`--fill-tsp-white-main` 10 次…）。我们之前把名字都改成了短名，导致每次移植都要“翻译颜色”。

已新增 `scripts/fixtures/token-aliases.json` 并在生成的 `visual.css` 里输出：

- **26 条 alias**：`--text-primary: var(--text)`、`--border-main: var(--line)`……随主题自动切换，移植时可直接抄参考声明；
- **12 条 import**：`--ui-density-card-radius: 12px`、`--ui-density-content-padding: 12px`、`--ui-line-height-body-sm: 22px` 等，把“间距/圆角/行高”从手感变成真值。

`token_parity.py` 同时校验 alias 的明度值与 import 的逐字复制（`muted` 仍为已批准偏离）。这一步不改任何现有像素（别名当前无人引用），但让后续 247 个符号的移植从“猜颜色”变成“抄值”。

### ② 契约移植按“结构优先”推进，不按“颜色优先”

契约声明的分布说明工作量在哪：

| 属性 | 涉及符号数 |
| --- | ---: |
| display / align-items | 124 / 110 |
| width / height | 93 / 67 |
| gap / padding（四向） | 91 / 60+ |
| border-radius | 81 |
| justify-content | 66 |

也就是说 **80% 的差异是盒模型与布局，不是配色**。所以移植顺序是：外壳（flex 方向、gap、padding）→ 尺寸与圆角 → 排版（font-size/line-height/weight）→ 颜色。颜色放在最后，因为它已经被 token 层对齐。

### ③ 验收用“族级规格冻结 + 抽样像素”，不做整页像素门禁

- 每个族用种子里的展示对话作为夹具（8 条对照会话已覆盖日历、邮件、成果卡、轮次、协作、并行研究、幻灯片、支付等主路径），把该族的页面状态 `make freeze-spec` 冻结；
- 改完一族跑 `make verify-spec`（0 漂移）+ 该族套件双端绿；
- 只有存在 gallery 对位的组件（`DropdownMenu`、`AgentEmailPreviewer` 等 3–5 个）才做区域像素抽查。

## 4. 批次与工作量（247 符号 / 50 个族）

| 批次 | 族 | 符号 | 说明 |
| --- | --- | ---: | --- |
| T1 | 回复操作、用户消息外壳、项目成果卡、日历、轮次 | **101** | 五个族覆盖 41% 符号，且都已有套件与冻结状态基础 |
| T2 | 邮件、并行任务、项目初始化、连接器建议、会议、Instagram、授权、资源访问、密钥、托管确认 | **63** | 中等族，套件齐全 |
| T3 | 其余 34 个族 | **83** | 多为 1–5 符号的小族，批量处理 |

按结构优先的移植节奏（每符号 20–30 分钟：读契约 → 改 CSS → 冻结核对 → 套件），T1 约 **3–4 天**，T2 约 **2–3 天**，T3 约 **3–4 天**；含 107 个 `restore-wide` 的逐符号确认（约 1 天），**总计 9–12 个工作日**。

## 5. 每族完成定义（DoD）

1. 该族全部符号的契约属性都有结论：已移植 / 已登记豁免（`token-aliases`、`component-pairs`、`mock-boundaries` 三处之一）；
2. `make freeze-spec` 更新该族状态，`make verify-spec` 0 漂移；
3. 该族套件双端通过，无外部请求与控制台错误；
4. `make visual-preview` 里该族相关截图差异有解释（同状态、或注明字体/DPR 环境因素）；
5. 结论写入 `docs/verification.md`，不用“基本一致”这类模糊表述。

## 6. 止损规则

- 某符号若两轮尝试后仍有未解释的契约差异，**降级为 `drop`** 并登记理由，不再追加时间；
- 若某族的参考侧无任何可判定证据（无契约、无 gallery、无同状态），只做“保持现状 + 冻结”，不声称对齐；
- 任何情况下不得放宽阈值、加遮罩、或把“未验证”写成“通过”。

## 6.5 逐符号处置台账（260/260 已登记）

`scripts/fixtures/replication-decisions.json` + `scripts/registration_ledger.py`（`make check-fast` 的 `replication-ledger` 门禁）给出唯一口径：**260 个业务符号每个都只有一种处置**，未登记即门禁失败。

| 处置 | 含义 | 数量 |
| --- | --- | ---: |
| `ported` | 人工按契约改过并有套件/规格冻结证据 | **12** |
| `aligned` | 人工核对，本来就一致 | **3** |
| `unpaired` | 交付无对应元素（逐条写明） | **4** |
| `insufficient` | 契约同一属性多档取值，不能单值移植 | **141** |
| `pending` | 契约单值且所在族有本地渲染器，**携带目标值待改** | **88** |
| `dropped` | 源码无样式证据，按范围规则放弃 | **12** |

`pending` 的 88 个按族分布：回复操作 16、并行任务 8、用户消息 7、轮次 6、成果卡 5、日历 5、邮件 4、授权 3、Instagram 2、复合族 2，其余 1–2 个/族。每条都带 `target`（如 `Eoh: width 56px / height 38px / display flex / justify-content center`），改的时候不需要再回去读源码。

自动分类规则（可复算）：契约存在且所有属性单值 → `pending`；任一关键属性多值 → `insufficient`；无契约 → `insufficient`；所在族无本地渲染器 → `unpaired`。人工条目优先，且不会被重算覆盖。

## 6.6 演示可达性：每个组件都能打开一段历史对话

“实现了”不等于“你能看到”。`scripts/component_demo_index.py`（门禁 `component-demo-index`）把四份数据连起来：目录（符号→族）、处置台账（结论）、族状态（套件）、渲染后的种子（哪一轮渲染了什么事件/工具/技能），产出 `reports/component-demo-index/index.html`——每个组件一行，附处置状态与**直接打开该轮对话的链接**（`#/task/<taskId>`，打开的是渲染该组件的具体回合，不是会话首轮）。

| 维度 | 数值 |
| --- | ---: |
| 业务组件 | 260 |
| 有可直接打开的对话链接 | **260** |
| 其中结构型（随每条回复出现，链接取最丰富的一轮） | 88 |
| 无任何演示路径 | **0** |
| 有专属对话的族 | **51 / 51** |
| 种子规模 | 8 个会话 · 45 轮 · 39 种事件 |

门禁 `--check` 在出现“无演示路径”的组件时直接失败，避免以后新增组件却没有演示入口。

## 7. 立即可执行

```sh
python3 scripts/token_parity.py                     # 26 aliases + 12 imports 是否与参考一致
python3 scripts/reference_contracts.py --json       # 247 个符号的契约工作单
make freeze-spec                                    # 为 T1 五个族补状态
make verify-spec                                    # 后续每族改完跑一次
python3 scripts/verify_targeted.py --suite <族套件>
```

T1 第一族（回复操作 23 个符号）从 `MessageActions`/`TurnActions` 起手：先对齐 `gap`、`padding`、`border-radius` 和按钮高度，再处理字号/行高，最后接颜色别名。

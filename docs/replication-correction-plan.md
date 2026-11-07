---
kind: reference
status: design
---
# 组件复刻修正方案（全量 260 符号）

本文件回答一个问题：**现有全部组件，按什么顺序、用什么证据、改到什么程度算完成。** 它不是新的完成声明，而是把“复刻”拆成可执行、可验收、可登记偏差的批次计划。

## 0. 复刻范围规则（2026-11-06 用户决策）

**只恢复源码里能完整恢复的组件；源码里没有或缺失的，放弃，不自行开发。**

判定落在每个符号上，由 `scripts/replication_scope.py` 生成 `scripts/fixtures/replication-scope.json`（`make check-fast` 的 `replication-scope` 门禁校验 260 个符号全部有决策）：

| 决策 | 含意 | 当前数量 |
| --- | --- | ---: |
| `restore-contract` | 符号区域内直接给出类名，样式可静态还原 | **140** |
| `restore-wide` | 仅在同模块更宽窗口里出现类名证据（嵌套索引行可能截断了函数体），需逐符号确认后恢复 | **107** |
| `drop-no-style` | 附近 400 行内没有任何类名证据（样式在未恢复的模块里，或仅转发子组件） | **13** |
| `drop-no-source` / `drop-no-locator` | 模块文件缺失或索引行无法定位 | 0（当前无） |

因此“260 个全都要复刻”不再是目标：**确定恢复 140 个，待确认 107 个，放弃 13 个**。放弃的 13 个是 `TER`、`TBT`、`TLa`、`TLo`、`T6i`、`Ra2`、`roG`、`Ro9`、`RvJ`、`RkM`、`RkT`、`RkZ`、`Rjs`——它们只渲染子组件或样式定义在未恢复模块中，强行本地实现等于自造。

族级保留量（contract + wide）：回复操作族 23/23、用户消息族 22/24、项目成果卡 21/21、日历族 19/19、轮次族 16/16、邮件 13/13、并行任务 10/10、项目初始化 8/10、连接器建议 7/8、会议 6/6、Instagram 5/5。

## 1. 验收口径（三层，缺一不可）

| 层 | 对象 | 通过标准 | 当前工具 |
| --- | --- | --- | --- |
| L1 token | 交付调色板 ↔ 参考 500 变量 | 已映射对值相等；偏离必须登记理由 | `scripts/token_parity.py` + `scripts/fixtures/token-map.json` |
| L2 契约 | 每个符号的样式声明 ↔ 参考类声明 | 属性逐项有结论（移植或豁免），无未解释差异 | `scripts/reference_contracts.py`、`scripts/component_pairs.py` |
| L3 渲染 | 同状态渲染 | 规范冻结 0 漂移；同状态像素 ≤1%；族套件双端绿 | `scripts/spec_freeze.py`、`scripts/visual_diff_preview.py`、`verify_targeted --suite` |

判定顺序固定：先 L1，再 L2，最后 L3。像素通过但 L2 有未解释差异，视为偶然对齐，不算通过；L2 通过但 L3 漂移，回到字体／DPR／滚动等环境因素排查，不得用放宽阈值掩盖。

## 2. 现状盘点（2026-11-06 实测）

- 业务符号 **260**，族 **57**；`implementedBusiness` 260/260、种子可达 260/260、事件族 37/37。
- **静态契约可提取 167/260**（`reports/summary/reference-contracts.json`，3277 条参考工具类、平均 11.9 条声明/符号）。原因是恢复源码里类名以字面量形式保留（`cn("…")`、`className:"…"`），可与 `tailwind.css`（5112 规则）逐条解析。
- **无静态契约 93/260**：类名经变量拼接或位于未覆盖的子模块，需靠 oracle 或人工。
- **参考组件画廊 24 个组件里只有 16 个预览实测有内容**（`recovered/gallery/dist`，已抓 `gallery-all` 376 节点）：8 个因 gallery 手写 props 不足而渲染为空（`TeamAvatar`、`Dialog`、`AppBanner`、`AddonConnectorIcon`、`AddonSandboxedIframeRendererClient`、`AmplitudeAnalytics`、`AmplitudeGlobalExposure`、`AddonWidgetRenderer`），不能当视觉 oracle。实测结果写入 `component-pairs.json` 的 `galleryMeasured`。
- **组件对位现状**：1 个可比（`TeamAvatar` ↔ 成员头像，已 7/9 属性一致）、1 个待状态（`DropdownMenu`）、4 个无本地等价（`Dialog`/`AppBanner`/`AgentWalletView`/`AccountTeamGuestBanner`），其余 18 个未建对位。
- **token**：20/500 已映射，light 值全等（`muted` 为登记偏离），482 未映射（`tw 106 · ui 62 · ubq 55 · background 44 · accent 21 · activity 20 · illustration 15 · fill 14`）。
- **规范冻结**：`task`（331 节点）、`overview`（131 节点），0 漂移。
- **边界台账**：93 行 mock 边界，按 `remote-service/auth/platform/...` 分类。

## 3. 修正策略四类（按证据能力分配，不按主观重要性）

| 类 | 判定条件 | 修正动作 | 验收 |
| --- | --- | --- | --- |
| **A 渲染对齐** | 参考 gallery 预览**实测有内容**且交付有等价组件 | 取 gallery 预览节点与交付节点，比尺寸/圆角/字号行高字重/内边距/前景背景/间距，逐项改到一致；伪元素类差异改用区域截图像素比 | `component_pairs.py` 属性全等或登记豁免 + 该区域像素 ≤1% |
| **B 契约移植** | 符号有静态契约（167 个） | 把参考声明移植进我方组件样式（值直接取参考 declaration，token 用 `reference-tokens.json`），不重写结构 | 契约属性 100% 有结论；`make verify-spec` 0 漂移；族套件绿 |
| **C 语义审计** | 无契约、无 gallery（93 个） | 按族人工核对：字号/行高来自参考 token，间距按 4px 栅格与相邻族对齐；先补冻结规格再改 | 族级 spec 冻结 + 抽查截图人工确认 + 偏差登记 |
| **D 边界冻结** | mock-only 能力 | 不改实现，只保留 `mock-boundaries` 台账 | 台账不变 |

## 4. 批次计划（按契约密度与已有证据排）

### T0 前置（1–2 天，阻塞后续 A 类；A 类实际规模已由实测收窄到 3–5 个组件）

1. **交付组件画廊**：一个仅在开发/演示条件开放的隔离渲染页（`?gallery=1`），为 12 个高频组件固定 props 渲染；这是把 gallery 24 个参考组件变成“可对位”的唯一低成本办法。
2. **`scripts/contract_diff.py`**：把符号契约与交付组件 CSS/计算样式做属性级差异表（0.5 天），输出 `reports/contract-diff/<family>.json`，作为 B 类的工作单。
3. **提取器补伪元素与 `background-image` 链**：解决 `TeamAvatar` 余下 2 项差异的判定（0.5 天）。

### T1 契约移植第一批（3–5 天，覆盖 84 个符号）

| 族 | 有契约/总数 | 备注 |
| --- | ---: | --- |
| 回复操作、时间、反馈及文件总览 | 20/23 | 密度最高，先做 |
| 用户消息、引用、上传附件和消息外壳 | 17/24 | 与上一族共享外壳 |
| Google 和 Outlook 日历查询、变更确认 | 13/19 | 卡片状态多，配合 `calendar-cards` |
| 项目成果卡 | 12/21 | 与 `mobile-project` 套件联动 |
| 轮次、分段、过程组、摘要和消息动作 | 11/16 | 与 `work-trace` 联动 |

DoD：每族 `contract_diff` 无未解释项；`make verify-spec` 扩到该族页面状态且 0 漂移；族套件双端绿；偏差写入 `token-map.exceptions` 或 `component-pairs.note`。

### T2 契约移植第二批（5–7 天，覆盖约 30 个符号）

并行任务汇总（8/10）、Gmail/Outlook 邮件（6/13）、项目初始化与蓝图（6/10）、Instagram（5/5）、助手正文与选项（2/2）、数据控制（2/2）、Markdown 写入与计划（2/2）、幻灯片（2/2）、连接过期与积分（3/3）。

### T3 语义审计与收尾（与 T1/T2 并行推进）

93 个无契约符号按族分批：项目成果卡 9、用户消息族 7、邮件 7、日历 6、轮次 5、密钥 4、连接器建议 4、媒体生成 4、项目初始化 4、经验演化 3、会议 3、回复操作 3，其余 1–2。每批补 `spec_freeze` 状态 + 抽样截图。

### T4 常驻护栏

`make check-fast`（token/mock-boundaries/contracts 汇总）、`make verify-spec`、`make visual-preview`、族套件；每次改动只允许“已登记偏差”存在。

## 5. 每族工作单模板

1. `python3 scripts/reference_contracts.py --json` 取该族符号契约；
2. `python3 scripts/contract_diff.py --family <族>` 生成差异表（T0 完成后可用）；
3. 逐符号改样式，值直接来自参考 declaration / `reference-tokens.json`；
4. `make freeze-spec`（审核后）→ `make verify-spec`；
5. `python3 scripts/verify_targeted.py --suite <族套件>`；
6. `make visual-preview` 看像素差异图，人工确认后记录；
7. 把结论写进 `docs/verification.md` 与偏差登记表。

## 6. 偏差登记（唯一允许的“不修”出口）

| 登记处 | 用途 |
| --- | --- |
| `scripts/fixtures/token-map.json` → `exceptions` | token 值有意偏离（当前 1 项：`muted`） |
| `scripts/fixtures/component-pairs.json` → `note` | 组件缺本地等价物或状态不可达（当前 5 项） |
| `scripts/fixtures/mock-boundaries.json` | 真实服务不接入（当前 93 行） |

规则：**任何未登记差异一律视为缺陷**；登记必须写理由与批准日期。

## 7. 风险与化解

| 风险 | 影响 | 化解 |
| --- | --- | --- |
| 反编译源码不确定 | 结构与行为可能失真 | 只把样式/几何当事实；行为以现有套件断言为准，不据反编译改交互 |
| 类名变量拼接（93 个无契约） | 无法静态解析 | 走 C 类人工审计，或先在 gallery 中补渲染再比 |
| 伪元素/背景图层 | 规范抓不到填充 | T0 提取器扩展；否则用区域像素比 |
| 字体栈不同 | 全局 1–2px 差异 | 两侧注入同一字体再比；差异单独记录，不混入组件账 |
| 动态态（菜单展开、弹窗） | 无同状态图 | 在状态清单里补 action，或改用组件画廊固定 props |
| 授权 | 参考产物不可分发 | 参考只作开发侧 oracle，交付不引用 `recovered/` |

## 8. 里程碑

| 里程碑 | 判据 | 预计 |
| --- | --- | --- |
| M1 管线可用 | T0 三项完成；A 类 6 个组件属性全等 | 1–2 天 |
| M2 第一批族收敛 | T1 五族 DoD 全过（84 符号） | 3–5 天 |
| M3 契约覆盖 80% | B 类 167 个符号全部有结论 | 约 2 周 |
| M4 全量收口 | 260 符号全部落在 A/B/C/D 且有证据；`verify-spec` 0 漂移 | 4–6 周 |

## 9. 立刻可执行的第一步

```sh
python3 scripts/reference_contracts.py                # 契约总表
python3 scripts/component_pairs.py                    # 当前对位结果
make verify-spec                                      # 冻结核对
# T0-1 组件画廊 / T0-2 contract_diff / T0-3 伪元素提取（见上）
```

T0 未完成前，B 类只能靠页面状态间接验证，A 类只能覆盖 1 个组件——这正是当前的两个阻塞点，已在 `docs/verification.md` 记录。

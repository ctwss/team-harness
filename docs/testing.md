---
kind: reference
status: design
---
# 验证策略

文档检查验证目录一致性，静态演示检查验证当前两端和 mock；真实接入验收列属于后续目标。每条证据限定源码、版本和环境，mock、源码检查与真实副作用分别报告。

## 需求验收映射

需求含义仅在 [product.md](product.md)维护，本表拥有具体验收目标。每个编号恰好一个主要验收 owner，细分用例由实现模块的测试负责。

| 需求 | 首期静态演示验收 | 后续真实接入验收 |
| --- | --- | --- |
| R01 | 真实 DSH Modules、Loader、注入、Slots、store、Renderer 挂载与销毁；加载失败明确报告 | 实际 Host/Client、会话与服务契约成立 |
| R02 | 不同提供方的 Bot 有角色、能力和任务绑定，启停有反馈 | 原生 Agent 会话、模型策略和真实能力分别核对 |
| R03 | 讨论、选择 Bot、任务派发、步骤交接说明与固定版本审核可操作 | 成员隔离、可靠交接与并发审核成立 |
| R04 | 运行环境、同机多工具、准备状态与任务绑定由同一 mock 控制；离线、未安装和未登录的运行时拒绝派发，重复添加不重复建节点 | 在受控远程位置实际执行和收尾 |
| R05 | 资源状态、模拟发布与进度可回读，操作重复不产生重复对象 | adapter、平台当前授权与 Operation 真实回读 |
| R06 | 任务结果只生成一次，来源/版本一致，分享保存内容快照 | 实际文件字节与构建引用冻结并持久化 |
| R07 | 设计说明与实施效果关联，预览可点击、关闭和再次打开 | 不可信代码隔离、资源限制与应用运行证据成立 |
| R08 | 分享入口可打开，固定版本可跨浏览器展示；本地撤销和失效边界明确 | 真正授权、到期和撤销拒绝新访问 |
| R09 | uni-app x Vapor 工程实际编译为 Web，手机浏览器完成派发、查看、审核与预览 | 选定原生系统上的 Vapor 构建、性能与后台恢复 |
| R10 | 停止、失败重试、刷新恢复与重复请求不产生重复演示结果 | 旧 claim、取消竞态及未知副作用通过故障注入核对 |
| R11 | 不读取真实凭据，不连接模型/SSH/平台；演示分享不提供生产权限声明 | 跨作用域拒绝、提交边界复核与泄漏回归 |
| R12 | 角色、提供方、能力、状态和阻塞原因可见，不模拟真实用量证明 | 真实 Backend/Runtime 能力、用量及连续性可核对 |
| R13 | 后台与移动两个入口可直接打开、刷新、离线加载，深浅主题和目标尺寸通过 | 按产品后续平台目标补充真实验收 |

## 测试分层

当前开发门禁按反馈成本分为五级：约 10–20 秒的 check-fast（文档、模型、UI 契约、语法/映射自测和严格类型检查）；按改动选择的 verify-changed（通常一至两个专项，必要时快速档或视觉子矩阵）；约两至三分钟的 verify-smoke；合并前的完整 verify-demo；以及只在夜间或发布前执行的完整视觉与故障矩阵。低层测试拥有业务不变量，浏览器测试只保留跨客户端和真实交互风险。

纯领域测试验证状态、版本、幂等和授权判定；adapter 契约测试验证 schema、能力协商、错误、取消和恢复；框架测试验证真实 Cordis、Modules、Renderer 与生命周期；端到端测试验证人类操作和跨客户端状态。

mock 只替代昂贵或不确定的外部边界，尽量保留真实注册、解析、调度和持久化。通过实际 Loader/profile 与发布构建入口验证组合，不以手工装配 Context 的单元测试代替。注册扩展覆盖卸载与重新加载后的无残留、无重复贡献；源码和构建产物各用其声明入口，不混入陈旧输出或另一份单例模块。

断言检查实际文件、持久状态、进程、平台回读或用户可见结果，不以 Agent 自述作为成功证明。与模型请求或产品行为有关的稳定输出按 owner 保存可重复回放证据，敏感数据脱敏；不得通过泛化归一化抹去有意义差异。

真实 Agent、SSH、对象存储、基础设施和原生设备各有明确授权、环境与清理范围。真实测试不读用户默认账户或 DSH 数据，不替换共享服务，不因需要验证而自行部署。默认测试使用受控 fixture 与 mock，正式兼容声明使用真实证据。

## 重点失败路径

并发领取只允许当前 claim 提交；过期或被撤销权限在提交边界拒绝；服务重启后已接受请求仍可查询；丢失响应以原幂等身份回读。取消的主进程已经退出但子进程未停止时不宣布结束；unknown 未核对前不启动冲突写入。

预览代码不能读控制台身份、内网或 Host 能力；构建与格式失败不能显示其他版本。分享到期与撤销后拒绝新访问；实际下载与已经缓存字节的限制明确。文件读取、生成内容和凭据注入覆盖错误与脱敏。

## 客户端验收

静态后台按 1024、1280、1440、1920px 宽度，移动 Web 按 320、390、430px 及短视口验证溢出、控件背景、长文本、主题、导航与操作。原生设备的安全区、软键盘、低内存、网络切换和后台恢复属于后续验收，截图不能替代功能断言。

UI 等待具体状态或元素，不用固定延时判断成功。浏览器回归记录控制台错误、资源失败和意外外联，产品需要联网时按许可清单核对；不能把未来真实平台要求成整个系统完全离线。

### UI 迭代闭环

界面改进按“确定体验结果与参考证据 → 完成代表流程 → 检查同族使用方与状态 → 功能/视觉/动效/结构验证 → 沉淀规则和已审阅基线”执行。先沿用 [产品方向](product.md) 和 [对话设计](conversation-ui-design.md)，不在每轮重新设计产品。长期规则归本节，具体命令归 [开发指南](development.md#ui-迭代)，执行证据归 reports，当前结论归 [验证记录](verification.md)。通用方法可通过本机 `ui-iteration` 技能复用；仓库不依赖技能安装才能执行检查。

每轮先记录源码/构建标识、已有改动、目标场景、参考版本与明确验收条件。对照时固定主题、视口和相近内容；源码推断与参考实机证据分开。当前 Manus 证据版本由 `packages/demo/visual/reference.json` 拥有，解包源码不等于完整产品，缺少可操作状态时记为证据缺口。采用其视觉与交互经验不自动要求替换 DSH/React 或 uni-app 架构。

先完成一条真实旅程，再扩展到同族组件。默认样本为“首页草稿 → 发送 → 执行/用户决策 → 完成 → 成果预览 → 批注修订 → 继续”；流式、停止、失败恢复变更还需所属 chat/work-trace 专项。不能只检查页面静态默认态，也不要求每轮重跑全部页面。

| 组件族与主要 owner | 必须按改动考虑的状态 | 现有验证入口 |
| --- | --- | --- |
| 共享视觉变量、icons；双端 Select、WorkspaceNavigation / Workspace | 透明默认面、hover/focus、按下/选中/展开、折叠导航、长标题 | ui-states、workspace-navigation；视觉规格变化加 visual |
| Composer / Chat、共享 conversation 与 browser 状态 | 草稿、附件、首次等待、流式、工具、决策、完成、失败、停止/恢复 | assistant-ui、chat、work-trace；分支/引用/查找加 conversation-tools，富文本加 message-content |
| 对话中的子任务分组 | 单项、空组、完成与失败计数、展开、分页、选中子项的详情和刷新恢复；保存的子项不得串会话或尝试 | job-groups；完整过程回归加 work-trace，身份约束由模型与工作区资源测试覆盖 |
| 对话中的技能读取 | 仅事件明确声明技能时显示技能名称和重名来源，加载与完成保持同一身份；键盘打开本次记录的路径与内容，刷新后保留 | skill-tool、work-trace；模型拒绝把技能读取改成其他技能或文件写入 |
| 对话中的连接器检查 | 保存的配置、工具和密钥名称按检查事件展开；已停用、需要授权和不可用状态区分，刷新及当前连接变化不改变历史快照 | connector-inspection、work-trace；模型拒绝带凭据或查询参数的地址以及密钥值 |
| 对话中的本地模拟确认 | 允许和拒绝、设备与目标或 API 操作列表、媒体的两项勾选、确认后详情展开、等待期间普通草稿保留、键盘焦点和刷新恢复；不执行命令、授予权限或访问 API | approval、workspace-interactions；模型拒绝自由文本、不合法的选项身份、无操作项的 API 请求及缺少勾选的媒体允许 |
| 对话中的资源访问 | 知识资源数量与键盘展开、数据 API 卡及配额、无数据不制造卡、事件顺序和刷新恢复 | resource-access、work-trace；这些记录不访问真实知识库或数据 API |
| 对话过程中的状态提示及队列取消 | 失败工具、错误说明、后续恢复与最终交付保持原有顺序；单个错误不得覆盖轮次最终状态；模拟排队取消按原序呈现，最终回复到达且轮次结束后隐藏 | trace-status、work-trace，轮次终态与工具状态由共享模型分别验证 |
| 图片、视频、语音、音效和音乐生成卡 | 按生成身份更新原卡，图片组展开并保留子项状态；有实际记录的文件进入对应轮次、历史尝试和对应阅读器；缺少原文件明确提示 | media-generation、work-trace；不调用真实生成服务 |
| 新任务建议 | 查看详情与关闭、焦点返回、保留新任务草稿并填入建议、手动提交边界、关闭后刷新恢复 | new-task-suggestion、work-trace；不创建真实 Agent 任务 |
| 模拟队列等待与限额 | 等待时长、可选模式、取消消息、草稿保留、环境不可用时仍可取消 | queue-card、work-trace；不查询或切换真实队列 |
| Settings / Capabilities 与导航 controller | 单层弹窗、搜索/空态、栏目切换、关闭、焦点返回、滚动容器 | settings、connectors、workspace-navigation |
| TurnNavigator / ConversationParticipants、SheetTransition | 打开、退出、打断、inert、焦点、短视口、平板横竖屏、减少动效 | ui-states、motion；阅读位置加 navigation / flow-polish |
| ArtifactWorkspace 与 preview hooks | 打开、切换、调整宽度、批注、关闭返回、未保存内容 | assistant-ui、workspace-interactions、flow-polish、reading |
| 报销参考子任务、代码与本地应用 | 问题预览及桌面键盘打开后关闭恢复焦点、子任务展开、摘要来源定位及复制、应用版本和代码共用项目页签、文件选择及预览/源码切换、桌面项目文件阅读位置在当前标签页刷新后恢复、模式返回恢复、语法高亮、成果选项、固定版本及说明比较、虚构票据、审批和刷新恢复 | expense-components、expense-preview、expense-workbench；摘要交互加 workspace-interactions 和 work-trace，自动通过不等于官方像素验收 |
| 本地文件阅读器与项目管理模拟 | 音视频解码、播放、暂停、进度和音量、视频全屏切换、错误与关闭焦点、对象 URL 释放及刷新后的缺失提示；源码安全阅读；项目版本、设置、空数据库及不可用构建入口 | message-content、expense-preview、development；这些检查不代表媒体生成、真实数据库或应用发布已接入 |

表中是验证归属，不是全部自动覆盖声明。`ui-states` 固定检查桌面深浅主题的默认/展开面层与键盘返回、折叠选中态，移动 834×1112 与 1024×768 平板、320×568 短屏、390×844 手机的面层、面板边界与跨尺寸焦点；hover/pressed 的美学和未列状态按实际改动补充。触控与真实软键盘仍需设备验证。路径到套件的机器映射唯一归属 `scripts/verification_manifest.py`。

实现前查清样式、布局、业务状态和焦点各自的 owner，修改共享实现后核对所有消费者。禁止以父层强制覆盖掩盖子组件状态错误；必要适配须说明边界。迁移旧入口时同步修订验收的真实路径，保留原业务断言；不得因测试过期删除其业务保障。

每轮交付分别报告：自动检查、人工视觉复核、动效/生命周期、结构、参考对齐、产品基线比较。`verify-targeted` 的 `result=PASS` 仅指自动断言；报告明确 `result_scope=automated_checks_only`，视觉复核默认为 pending，参考对齐默认为 not_run。截图记录视口、主题、DPR、减少动效与 SHA-256；启用截图归档时直接写入本轮独立目录，拒绝同轮重名或越界路径，报告通过前重新校验全部截图的路径唯一性与摘要。报告与基线比较使用该目录，不先覆盖共享截图；`verify-ui` 拒绝覆盖同名归档。报告保留构建摘要、检出 revision、脏树标记、验证脚本摘要和实际命令；revision 不能独立代表当前脏树源码。

人工复核必须实际打开候选截图，检查层级、留白、字号、对齐、按钮和悬浮表面的融合。动效改动另取关键帧或录屏，验证退出、打断和焦点，不能用静态图代替。发现同类问题回到 owner 修复、补所属回归，再重跑受影响部分；通过适用检查且无未解决阻断后结束本轮。剩余设计差异与未覆盖状态明确保留，不写“绝对无回归”或“完全一致”。

参考基线用于判断改进方向，已审阅产品基线用于防回归，两者不能互相代替。冻结新产品基线前保留旧证据，逐项解释差异，记录复核范围和未解决项；比较失败不自动覆盖、不提高阈值、不遮罩问题。报告可按“目标与证据 → 问题/owner/状态/前后变化 → 六类验证结果 → 剩余差异与沉淀”组织，避免另建任务管理平台。两条视觉证据轨道的独立判定、超差分类与证据移交见[视觉证据双轨](#视觉证据双轨)和[证据摘要与移交](#证据摘要与移交)。

### 视觉证据双轨

视觉证据分两条独立轨道：产品设计基线证明实现相对本项目已确认的设计意图没有回归，官方同状态像素对照证明某一具体状态与官方画面在同等采集条件下一致。两条轨道各自判定、各自报告，不得互相替代、拼接或合并成一个通过率；产品基线通过不构成官方验收，参考对齐结论也不授权更新产品基线。

| 轨道 | 证据与归属 | 通过口径 | 缺口处理 |
| --- | --- | --- | --- |
| 产品设计基线 | `tests/visual/baseline` 下 24 张已审阅截图（桌面 1440×900、移动 390×844 各六类页面的深浅主题），设计意图、`sha256` 与更新记录由同目录 `manifest.json` 的 `screenshots` 与 `policy` 字段拥有，只读比较器为 `scripts/verify_visual_baselines.py`，由视觉套件调用 | 每张都必须通过：任一 RGB 通道差值绝对值大于 16 的像素占比不超过 1%，不加遮罩、不放宽阈值、失败不自动更新基线 | 采集或比较未完成记 `incomplete`；比较完成但超差记 `failed`，并按下方超差分类完成归类后再表述 |
| 官方同状态像素对照 | `scripts/verify_manus_conversation.py` 加显式 manifest，字段、分区、排除区与产物语义由 [Manus 视觉回归](#manus-视觉回归)拥有 | 两侧 `viewport`、`dpr`、`theme`、字体、`scroll`、`state`、`expanded`、`content_sha256` 与 `environment` 必须完整同状态，内容摘要和保护区经采集者核实；报告 `pass` 只表示像素计算，`visual_review` 始终为 `pending` | 任一侧缺少同状态采集即记为缺口并写明缺失条件；不得用产品基线、布局模拟或旧截图推断官方通过 |

产品基线可以主动更新，但必须逐图评审：先保留旧文件与旧哈希（本机 `reports/` 下，不入库），逐张记录理由、复核范围与未解决差异，再把这轮记录追加到 `manifest.json` 的 `policy` 字段并更新对应截图与 `sha256`；比较器只读，比较失败时不覆盖、不提高阈值、不遮罩。冻结前的旧证据与复核记录不删除。

产品基线超差必须先分类再下结论；分类未完成前不得写“回归”，也不得写“无害”。判定依据来自截图内容、当前源码与所属断言，不能只凭日期或文件名推断。

冻结前的差异预演由 `python3 scripts/visual_diff_preview.py`（或 `make visual-preview`）完成：它用与门禁相同的通道规则逐图输出差异比、变化像素数、变化区域边界和 `diff-*.png`（红点为变化像素、蓝框为变化区域），只写 `reports/visual-diff-preview/`，从不写 `tests/visual/baseline`。候选截图、旧基线与差异图按 `reports/visual-baseline-review-<日期>/`（`previous/`、`candidates/`、`diff/` 加 `review.json`）归档，`review.json` 记录每张的差异比、两侧哈希、分类与理由；人工确认后才进入冻结流程。

| 分类 | 判定依据 | 处理 |
| --- | --- | --- |
| 夹具/测试输入问题 | 截图内容与目标状态不一致；本轮记录中的实例：视觉套件安装的长历史夹具中 `task-demo` 答复正文为空，而旧图含回复摘要（该实例已由视觉套件的 `install_recorded_task_answer` 修复并重跑） | 修夹具或换可比状态后重跑，不据此更新基线 |
| 基线漂移 | 旧基线早于已确认的设计变更；本轮记录中的实例：旧桌面基线侧栏 240px，而当前设计与视觉专项断言为 300px | 逐图评审后按更新流程形成新基线，旧证据保留 |
| 真实回归 | 当前实现偏离已确认设计，且输入差异不能解释 | 回到样式、布局或状态 owner 修复，补所属回归后重跑受影响部分 |
| 待核 | 现有证据不足以归入上述任一类 | 保留超差结论并登记待核项，不宣称通过 |

同一张图可在新一轮落入不同分类，改判必须附新证据。分类结果、待核项与未复核页面随[证据摘要与移交](#证据摘要与移交)的 `notCovered` 和本机报告记录，本文件不堆叠逐图流水。

### Manus 视觉回归

`scripts/verify_manus_conversation.py <manifest.json> --report <new-report.json>` 只比较已有截图，不创建或覆盖产品基线。清单提供 `client`（`desktop` 或 `mobile`）；`reference` 与 `actual` 各提供 `file`、截图 `sha256`、`viewport`、`dpr`、`theme`、`scroll`、`content_sha256`、`state`、`expanded` 和 `environment`，两侧采集条件必须完全一致。`state` 使用比较器 `VISUAL_STATES` 中的已定义状态，内容摘要须由采集者核实。`scroll` 为非负数或以阅读区域命名的非负位置映射；`expanded` 为展开项名称列表，未展开时为空列表。`environment` 包含已知的 `browser`、`browser_version`、`os`、`font_fingerprint`、`render_mode`、`timezone`、`locale` 及正数 `zoom`；字体指纹应标识实际使用的字体组合，双方同时填“未知”等占位值不能通过。`regions` 必须声明 `conversation`、`tools`、`workspace`，值为物理像素 `[x,y,width,height]`；该状态及客户端不需要的区域可为 `null`，缺少必需区域则失败。`key_regions` 必须逐项声明该状态的关键组件矩形；每项须位于对应分区，并被 `protected` 中至少一个正文或状态矩形完整包含。`simulation_regions` 必须列出实际可见的本地模拟标识区域，并纳入保护区；其差异计入比较。`exclusions` 每项包含 `reason`（仅 `brand` 或 `privacy`）、`description` 与 `rect`，不得与保护区相交。全图、适用分区及每个关键组件分别计算 RGB 任一通道差值大于 16 的像素比例，任何区域超过 1% 即失败。工具同时输出 `.overlay.png` 和 `.diff.png`：前者左右并列原始截图，青色、绿色、红色、黄色和紫红色边框分别代表分区、保护区、排除区、关键组件和模拟标识；后者以红色标出超阈值像素、蓝色标出登记的排除区，暗色背景为参考图。报告与两张图均以独占方式预留，已有文件不覆盖。报告 `pass` 仅指像素计算，`visual_review` 始终为 `pending`，不能证明文字、组件或模拟标识确实存在，也不能证明人工对照通过。采集者须实际核实组件、内容、身份和完整保护范围；缺少同内容、同状态证据时不得制造清单宣称验收通过。`test_manus_visual.py` 覆盖双端必需分区、关键组件、阈值、元数据、排除区和保护区。

报销长会话可通过 `node scripts/fixtures/render-expense-checkpoint.mjs --catalog` 从录制事件流列出轮次、事件及可定位状态，再用 `node scripts/fixtures/render-expense-checkpoint.mjs <turn> <phase> [event]` 生成仅供测试的模型快照；例如 `travel running receipt-example` 定位子任务的模拟运行态，`initial present accounting-question` 停在尚未回答的问题，`recovery done` 回放至恢复完成。脚本通过真实模型、可控时钟及问题选择推进，沿用已记录的每轮 UTC 时间，不注入应用运行包；运行态使用本地模拟标记。`expense-checkpoint` 浏览器专项在任务专属会话固定时钟并渲染双端；采集前仍须使浏览器时区与参考一致，不能以本地截图代替官方同状态证据。

先按项目隔离构建流程生成交付，再执行 `python3 scripts/expense_workbench.py --delivery <隔离构建目录> --port 0`，访问命令输出的回环地址，选择轮次、事件和状态后打开桌面或移动演示。常用检查点覆盖问题、方案、收据子任务、失败、恢复及第三版成果；网页预设只选择录制事件和阶段，打开后的面板操作按提示完成。预设引用不存在或不兼容的事件时，工作台拒绝启动。工作台校验构建与当前源码一致，使用独立端口和浏览器源站、隔离存储及固定时钟；同一工作台内重新选择会替换其模拟数据，浏览器返回可重新选择。`Ctrl+C` 退出；远程访问可自行转发该回环端口。运行态明确标记为模拟，不连接真实 Agent。`expense-workbench` 浏览器专项验证状态选择、双端组件与本地网络边界。

桌面 `expense-workbench` 在 1392×654 捕获 `TODO.md` 预览及源码，检查已选文件身份、项目内嵌源码逐行不折行、连续行间距、键盘聚焦与方向键横向滚动，并确认独立问题文档仍按原方式折行；预览内容另检查垂直阅读位置和不可达偏移；工作台还在窄桌面核对项目 TypeScript 源码的键盘横向滚动，以及同类型源码文件、Markdown 文件之间切换时各自的位置恢复，`expense-preview` 核对 Markdown 源码横向位置与预览纵向位置各自恢复，包括切换与关闭重开。截图仅为本地状态证据，正式官方比较仍需核对两侧环境。

桌面子任务详情可通过 `--preset child-running|child-succeeded --client desktop` 配合 `--child-expand none|assignment|activity|both`、`--child-focus assignment|activity` 定位展开状态和焦点。参数只适用于这两个桌面预设；工作台操作真实控件并核对身份和焦点，不存在或不可达时失败。运行态是本地模拟。

桌面阶段可使用 `TEAM_BUILD_OUTPUT=<绝对隔离目录> python3 scripts/build_demo.py --client desktop` 构建，再运行 `python3 scripts/verify_targeted.py --client desktop --delivery <绝对隔离目录> --suite expense-workbench --suite expense-replay --archive-screenshots --report <新报告路径.json>`。桌面交付不包含移动入口；桌面模式还支持 `expense-components`、`expense-checkpoint`、`expense-preview`、`workspace-interactions`、`approval`、`reading`、`history`、`motion`、`visual`、`work-trace` 和 `mobile-project`，未列出的专项会在启动浏览器前明确拒绝，不能把现有覆盖称为全部桌面组件回归。`history` 以 160 轮验证窗口化历史的刷新恢复，包含在桌面核心分片中；`work-trace` 独立覆盖通用过程流及其串联组件；`mobile-project` 检查桌面上的移动应用项目卡及网页／游戏项目，不启动移动客户端，后二者不包含在桌面核心分片中。桌面模式必须使用新路径归档截图；运行中若误调用移动入口也会失败；运行前后都校验构建版本、客户端范围、当前源码和交付摘要。默认双端入口保持不变。

`expense-replay` 桌面旅程在打开方案后确认已录制选项，等待新轮次首条说明出现，核对回答出现在对话区顶部附近且方案保持打开；缩短窗口时检查末轮最小高度跟随对话区变化。续轮内容增长后可以继续向下滚动，手动阅读位置由 `reading` 和 `expense-components` 独立检查。

桌面 `expense-replay` 从失败轮次的项目工具打开匹配第二版成果的本地模拟设置与数据库，返回工具后验证预览切换到同一版本；`workspace-interactions` 检查无对应成果的初始方案不能打开这些入口。设置与数据库均不连接真实服务。

同一五轮回放完成后，桌面 `expense-replay` 从第三版成果进入版本历史，依次打开第一、二、三版并核对成果链、页签、预览及资源身份，再关闭工作区回看历史工具。

桌面 `expense-workbench` 另通过 `--project-panel` 的导航逻辑核对第三版设置及第二版数据库，并拒绝与文件选项、其他预设或移动客户端组合。

桌面 `expense-checkpoint` 使用模型生成的出差轮次运行检查点，通过实际停止控件验证终止、刷新、草稿保留和继续操作；继续仅准备草稿，不生成新轮次或成果。该运行态为本地模拟。

桌面 `expense-preview` 在 600px 窗口检查项目设置的模拟提示、构建区水平边界及键盘打开和关闭构建弹窗，并在恢复窗口后继续验证设置与数据库操作。

恢复完成轮次的本地五星问卷由 `expense-replay` 检查未评分展示、桌面左对齐、尝试身份、键盘评分、本地模拟提示、跳过及刷新后状态；其他轮次不得凭空创建问卷。真实官网问卷未提交，评分后的官方行为不在该检查范围。

桌面 `workspace-interactions` 使用本地合成的文件写入记录核对修改前、修改后与行级增删差异，并检查切到没有前后文件的其他工具事件时不出现差异入口。差异复用已有有界文本比较，超过 400 行时提示截断；该夹具不代表报销任务的原始文件内容已采集。

`python3 scripts/test_desktop_build.py` 使用一次性夹具验证桌面输入范围、客户端标识和交付摘要失效；该检查不构建或运行移动客户端。

同一桌面交付可通过 `python3 scripts/verify_full_sharded.py --client desktop --delivery <绝对隔离目录> --report-root <reports 下的新绝对目录> --jobs 2` 运行当前支持的桌面核心分片。它要求桌面专用构建、隔离报告和截图归档，逐个核对子报告的客户端、构建及截图摘要；`workspace-interactions` 已包含 `approval`，不重复执行。汇总的 `desktop-core` 只代表所列自动检查，官方对照、人工视觉和其余未支持的桌面专项仍为未运行或待验收，不等于完整桌面回归。默认双端全量分片入口保持不变。

也可执行 `python3 scripts/expense_workbench.py --delivery <隔离构建目录> --preset plan-source --client desktop`，由独立 `agent-browser` 会话通过实际界面点击到达方案源码；`--preset` 与 `--client` 须同时指定，其他可用预设见 `--help`。例如 `recovery-todo-reading` 会验证失败父轮次及第三版成果后，进入代码、展开 `lib`、选择 `TODO.md`、聚焦文件并定位最后一条清单。命令确认身份及相应面板后输出浏览器会话名；浏览器及回环服务保持运行，供该会话继续检查，`Ctrl+C` 关闭本轮浏览器和服务。自动定位失败不输出到达成功；本入口只控制本轮会话，不使用共享浏览器。

`travel-tool-summary` 和 `travel-tool-detail` 通过实际控件展开录制工具组及打开已采集的策略文件片段；`recovery-version2` 从第三版成果的版本历史切换到已记录的第二版并校验资源身份。`travel-retry` 通过实际重试按钮创建第二次尝试，再显式推进工作台专属测试时钟以驱动真实模型计时器到达本地模拟终态；业务状态不由测试代码直接改写，初次尝试必须保留。普通检查点仍保持固定时间，测试时钟不进入产品构建。

`python3 scripts/verify_targeted.py --delivery <隔离构建目录> --suite mobile-reset` 单独验证移动端从已有答复创建继承上下文、重置后清除界面与持久化分支，再成功创建新任务；完整 `chat` 专项复用同一检查。

采集滚动状态时应确认滚轮事件实际命中对话滚动区，并在布局完成后再次读取位置。本机曾出现分开调用浏览器 CLI 的鼠标移动和滚轮时，滚轮落在 `(0,0)` 的情况；可在同一 Playwright 浏览器上下文中连续操作，并核对事件坐标与 `isTrusted`，避免将采集工具的鼠标状态误判为产品缺陷。自动化中的模拟输入应与真实设备或可信浏览器事件的验证结果区分。

共享规格由 packages/demo/visual/design.json 与 icons.ts 拥有。scripts/verify_visual.py 在现有浏览器回归中覆盖六类页面、深浅主题和各四种视口，共 96 个组合，并在 1440px 桌面宽度断言统一助手首页的标题/输入/建议顺序与 768px Composer；旧 team/machines/settings 地址验证其设置弹窗目的地；同时验证预览最小宽度与键盘调整、手机全屏预览返回、缓存页查询参数和 Shift+Enter/Enter 提交。

verify_demo.py/verify_context.py 覆盖本地分享访问计数与复制分享链接反馈；verify_demo.py/verify_context.py 覆盖双端撤销分享确认与取消保持有效；verify_context.py 覆盖 320px 分享操作在首屏可见；verify_ui_detail.py 覆盖桌面 Ctrl+K 与手机抽屉全局搜索任务/成果跳转；verify_ui_detail.py 覆盖桌面搜索上下键和 Enter 打开成果预览；verify_chat.py 覆盖双端全局搜索归档开关和归档任务跳转；verify_chat.py 覆盖双端打开未读会话自动标记已读；verify_chat.py 覆盖双端打开未读会话自动标记已读；verify_ui_detail.py 断言成果搜索标题唯一且显示版本家族数量；verify_ui_detail.py 断言成果搜索标题唯一且显示版本家族数量；verify_ui_detail.py 覆盖 320×568 搜索面层边界、列表滚动空间和 reduced-motion；verify_ui_detail.py 覆盖 320px 任务顶栏两行布局和标题宽度；verify_ui_detail.py 模拟 visualViewport 高度变化验证软键盘紧凑输入区；verify_context.py 覆盖 320px 成果预览头两行布局和标题宽度；verify_workspace_navigation.py 覆盖双端成果库版本家族唯一标题/卡片与版本数；verify_workspace_navigation.py 覆盖 320px 成果卡缩略图边界和高度；文档检查忽略 reports/ 下浏览器测试生成的临时 Markdown；verify_ui_detail.py 覆盖 Ctrl+K 全局搜索任务与成果结果跳转；scripts/verify_content.py 覆盖成果版本上一版/下一版和最新版快捷切换；verify_content.py 覆盖快捷版本比较按钮与 aria-pressed 状态；verify_demo/verify_content.py 覆盖快捷审核/通过和焦点回工具栏；verify_demo.py 覆盖双端 toast 4 秒自动消失；verify_demo.py 断言 toast 含延迟淡出动画；verify_demo.py 断言 toast 含延迟淡出动画；焦点回填带 isConnected/activeElement 守卫；smoke 专项覆盖快速通过后连续两次 Escape 关闭预览；verify_demo.py 覆盖待处理反馈徽标计数；verify_content.py 覆盖成果复制内容与下载入口反馈；scripts/verify_ui_detail.py 在同一入口检查输入框的 / 添加面板和起始构建/设计卡片、设置搜索、输入工具栏 44px 触控尺寸，以及手机短视口输入区位置。scripts/verify_chat.py 覆盖粗体菜单/快捷键和格式后选区恢复；verify_chat.py 覆盖双端成果摘要卡复制/下载状态；verify_chat.py 覆盖接近上限的字数计数；verify_connectors.py 覆盖直接连接器菜单过滤和移动端本轮连接器过滤；verify_connectors.py 覆盖连接器模拟失败与重新连接；verify_connectors.py 覆盖双端异常连接器阻止发送、Enter 不提交、重连后恢复和草稿保留；verify_connectors.py 额外断言 768px 连接器舞台、280×114 推荐卡、36px 搜索、32px 分类按钮、桌面三列卡片、添加菜单的三项入口、直接连接器菜单和附件格式信息；verify_chat.py 覆盖双端部分附件失败时有效文件保留、错误面板与关闭，以及运行中队列的加入、展示与编辑回草稿，并验证桌面与手机从完成轮次生成独立新任务草稿、任务重命名/收藏/置顶/完成状态/已读状态/归档/恢复/已归档筛选/复制链接，以及添加菜单对最近任务和固定成果来源的引用、助手反馈切换、纯对话轮次转 Agent 草稿，以及双端计划面板的待办进度、完成状态切换和待办继续草稿以及会话完成时目标与全部待办联动；scripts/verify_chat.py 断言任务顶栏 40px、768px 对话/输入宽度、12px/4px 用户气泡和顶栏内任务操作，并核对添加菜单在双端的“文件/连接器/设置”入口；verify_workspace_navigation.py 断言 68px 折叠轨中图标可见、标签隐藏、入口统一为 44×40px 且无横向溢出。日常功能修改使用 `VISUAL_SCOPE=conversation` 的 16 个页面/主题/视口组合和 4 张任务页基线；作用域截图和比较报告写入 `reports/manus-ui/conversation`，不会覆盖完整报告证据；完整 96 组合与 24 张截图只在完整档或视觉规格明确变化时运行。视觉规格有意改变时，先保留旧基线与源码摘要、检查候选截图，再明确冻结新基线；验证脚本始终只读基线，不因失败自动覆盖。

scripts/verify_motion.py 检查编辑器焦点边框、首页三张 Manus 分层插画在减少动效下保持静态、以及手机面板检查退出动画、inert、即时焦点返回及路由清理。

完整产品截图使用固定 Chromium 153、共享系统字体栈与系统 CJK 回退、DPR 1 和重置后的演示数据。桌面 1440×900、手机 390×844 各六类页面、两种主题，共 24 张，基线位于 tests/visual/baseline。检查先校验基线 SHA-256，再比较全部像素，不遮罩产品文字。任一 RGB 通道差值超过 16 记为差异，比例不得超过 1%；失败不得自动更新基线。截图等待字体、布局和有限动画完成；无限循环加载动效不阻塞截图。

当前阶段可对隔离桌面交付执行 `python3 scripts/verify_targeted.py --client desktop --suite visual --visual-scope full --delivery <绝对交付目录> --report <reports 下新路径.json> --archive-screenshots`，覆盖桌面 48 个页面／主题／宽度组合并比较 12 张既有桌面产品基线；`conversation` 范围为 8 个组合、2 张截图。桌面模式不会调用移动端，双端默认契约不变。完成比较但超差标记 `baseline_comparison: failed`；采集或比较尚未完成标记 `incomplete`。此基线属于本产品，不是官方 Manus 同状态视觉验收。

scripts/verify_manus_reference.py 同时提供 PNG 读取、raw 4173 首页卡片与连接器舞台对照：两主题三张首页卡片的几何误差为 0px，每张卡片的像素差异远低于 1%，13 条插画轨道在六个时间点的 156 个样本一致；Plugins 初始化后的 768px 舞台、280×114 推荐卡、36px 搜索与 32px 分类按钮在两主题下几何误差也均为 0px。该项为参考素材的历史对照证据；当前统一助手首页结构由 assistant-ui 与完整视觉矩阵验证，连接器外壳由该实机对照和 verify_connectors 的桌面几何断言共同校验；参考数据没有连接器条目，因此不伪造候选卡片的像素对照。参考素材许可与哈希继续由构建校验。

## 证据摘要与移交

每轮验证在 `reports/summary/<YYYY-MM-DD>-<范围>.json` 提交一份机器可读摘要；`<YYYY-MM-DD>` 用 UTC 日期，`<范围>` 写本轮实际覆盖范围（如 `desktop-core`、`visual-baseline`），范围名不得暗示未执行的检查。该目录是 `reports/` 下唯一入版本库的机器可读摘要路径；报告、详图、录屏和逐张截图继续留在本机 `reports/` 并被 Git 忽略，摘要只引用它们；既有的组件清单放行例外由 `.gitignore` 单独维护，不属于每轮摘要。

| 字段 | 内容与边界 |
| --- | --- |
| `checks` | 本轮实际执行的检查数组，每项至少含 `suite`、`client`（`desktop`／`mobile`／`both`）、`result`（`PASS`／`FAIL`／`INCOMPLETE`，按报告原值）和 `reportPath`；不把多个套件折算成单一结果 |
| `buildSourceDigest` | 本轮隔离构建的源码摘要，取构建实际输出的 SHA-256 |
| `buildOutputDigest` | 同一构建的输出摘要 SHA-256，与源码摘要成对记录 |
| `reportPaths` | 本机报告的相对路径数组，只作追溯引用，不复制报告内容 |
| `screenshotHashes` | 截图相对路径到 SHA-256 的映射；截图文件本身不入库 |
| `environment` | 实际采集条件：浏览器及版本、操作系统、视口、DPR、主题、缩放、时区、区域与字体指纹；未核实项列入 `notCovered`，不用占位字符串冒充已记录值 |
| `notCovered` | 未运行或未核实范围，含官方同状态采集缺口、未构建客户端、未复核状态；不得留空以暗示已覆盖全部 |

以下形状示例中的 `<...>` 是占位符，不对应已存在的报告或执行结果：

```json
{
  "checks": [
    {"suite": "visual", "client": "desktop", "result": "FAIL", "reportPath": "reports/ui-iteration/<本轮报告目录>/browser.json"}
  ],
  "buildSourceDigest": "<SOURCE_SHA256>",
  "buildOutputDigest": "<OUTPUT_SHA256>",
  "reportPaths": ["reports/ui-iteration/<本轮报告目录>/browser.json"],
  "screenshotHashes": {"browser/screenshots/<suite>/<file>.png": "<SCREENSHOT_SHA256>"},
  "environment": {"browser": "Chromium 153", "os": "Linux", "viewport": [1440, 900], "dpr": 1, "theme": "light"},
  "notCovered": ["官方同状态像素对照未采集", "移动客户端未构建"]
}
```

- 只登记实际执行过的检查：未运行、自跳过、mock 或单侧截图不得写成通过，`FAIL`、`INCOMPLETE` 与 `pending` 按原值保留。
- 摘要不含凭据、私有网页正文或截图像素，只以路径和摘要值引用本机证据，敏感内容先在本地脱敏。
- 摘要不替代本机报告、人工视觉复核或[验证记录](verification.md)的当前结论；三者不一致时以本机报告和实际重跑为准，补写新摘要而不覆盖旧文件。
- 产品基线超差与官方同状态缺口分别登记，不在同一字段里合并成一个通过率；同日同范围重跑须换可区分的文件名，既有摘要不覆盖。

## 当前可执行检查

当前检查入口见 [development.md](development.md)，分别验证文档、mock、实际框架与 Web 操作。保存和本地提交使用 `make check-fast` 与 `make verify-changed`；提交或 PR 前使用 `make verify-smoke` 验证双端基础产品流和技术门禁；合并前和发布/夜间使用 `make verify-demo` 增加分片专项矩阵、故障恢复和冻结截图比较；`make verify-demo-serial` 保留单体串行流程用于定位。测试只声明其覆盖范围，后续增加真实接入检查时再验证生产契约。

浏览器专项共享 `scripts/verify_helpers.py` 的按角色点击、客户端重置和 localStorage 读取表达式，业务断言仍留在各自专项；`scripts/verify_targeted.py` 在同一进程内复用隔离浏览器上下文并输出逐套件耗时，`content-recovery` 使用独立会话隔离预期故障；`verify_changed.py --jobs N` 按并发上限分批启动独立静态服务和浏览器进程，每个套件写独立 browser-targeted-<suite>.json，避免并行报告互相覆盖。`scripts/test_ui_contracts.mjs` 以静态契约守住双端 follow-up 事件转发、草稿追加、稳定输入选择器和共享可见态字段，避免纯 UI 事件链回归再次耗尽完整 E2E。`scripts/test_verify_plan.py` 固定文档、模型、对话、阅读器和视觉基线改动到验证套件的映射，避免增量入口静默退化。`scripts/test_build_cache.py` 验证移动源素材修改与删除会使交付缓存失效，生成的 icons/visual 不触发自失效。输入法语义、移动底部面板生命周期、固定来源链和页面/主题/视口矩阵分别只有一个主要断言 owner；双端同场景验证保留，因为 React 与 uni-app 的焦点、路由缓存和弹层生命周期是两套真实实现。


成果操作能力由 scripts/test_artifact_views.ts 覆盖，模型运行时依赖图由 test_model.mjs 检查无循环且不依赖浏览器读取或消息展示。AI 对话的确定性模型验证由 scripts/test_chat.ts 拥有，覆盖逐步回复、接管暂停、停止保留、当前尝试耗时、重试、前文关联、成果去重、旧数据 chatOnly、附件类型/数量/大小、GFM 语义与未闭合代码围栏、安全链接/HTML 不执行、会话草稿键、完成摘要、后续建议的草稿追加与 chat-only 提交、已审核成果的只读建议、任务/成果归属、历史成果归属与插件贡献注册撤销及 resolver 失败隔离。scripts/verify_chat.py 通过构建后的两端入口操作文件上传、附件移除、文本预览、执行摘要、完成状态与后续建议、会话上下文焦点、Enter/换行/输入法、停止重试、复制、编辑、连续追问与刷新，并验证桌面草稿隔离、手机导航后草稿恢复、成果版本、步骤展开后的阅读位置、桌面审核入口可达和手机回复完成时的自动跟随。Markdown 专项通过双端实际渲染器验证语义节点、安全链接/HTML 不执行、代码复制、局部横向滚动与追加内容后的节点保持。浏览器等待具体消息或任务状态，不用固定延时判定成功；独立静态服务不修改用户预览数据。

输入区回归覆盖 compositionstart/compositionend 中 isComposing=false 的确认回车、keyCode 229、/ 打开添加菜单后回到编辑器，以及五个长文件名附件保持单行局部滚动。这些为浏览器事件与布局验证，不能代替真机输入法和软键盘验收。

scripts/test_development.ts 验证软件开发的阶段选择、重复决策、目标生命周期、普通追问、最近可用预览、页面元素校验、批注修订、旧版本及分享不变、刷新恢复和失败重试。scripts/verify_development.py 作为现有浏览器回归的一部分，通过双端实际按钮贯通选稿、原型、开发、批注、修订与分享，并覆盖设计缩略图完整性、同页会话历史切换关闭实时预览且保留草稿、返回后须主动重新打开，以及 320–430px 宽度；证据位于 reports/eazo。真实模型生成、隔离执行任意代码、应用后端与原生设备仍不属于该检查。

轮次导航由 scripts/test_navigation.ts 验证普通输入、显式文档交付与审核、旧成果标记读取、分享成果类型的畸形对象拒绝、插件触发及 0/1/2/50/1000 轮窗口计算。scripts/verify_navigation.py 通过编译后的双端页面验证千轮刻度窗口、键盘及悬停、减少动态效果、追加内容时保留阅读、双端向下键盘/触摸输入暂停跟随与回到最新恢复、手机底部轮次面板、草稿及焦点返回和短视口。现有对话浏览器检查同时验证唯一输入框、主动打开成果、旧版本与分享，不再依赖自动预览、默认审核或嵌套任务讨论入口。

## 工作空间导航验收

共享模型入口覆盖会话根聚合、最近分支、输入搜索、旧孤立记录、循环防护与千轮链；浏览器入口通过 `verify_workspace_navigation.py` 覆盖单空间身份、配置旧地址、自定义栏目刷新、搜索聚焦、唯一设置入口、导航草稿保留及手机抽屉触摸尺寸。原首页大卡片和功能启动器已被本次设计替代，对应几何、悬停与启动器断言退出产品验收，资源完整性仍由构建校验。截图基线必须保留旧证据并审查候选图，不修改阈值或增加遮罩。

连接器回归覆盖目录搜索与已添加筛选、模拟添加/断开、MCP/API 地址边界、本轮显式启用、发送后的会话延续、管理往返的草稿及焦点恢复、刷新和旧数据读取。任务保留固定连接器记录，断开不改写历史；连接器和电脑/运行时状态分别验证，不以静态演示声明真实外部访问成立。

## 统一对话验收

scripts/test_collaboration.ts 验证旧根 ID、缺失原任务的旧讨论、历史作者与消息关联、统一列表搜索、显式收件人、未知和停用 Bot、默认协调者与单轮响应者分离（含首轮定向响应）、独立对话的相同请求不串线、普通同文讨论不被审核去重隐藏、人际留言不创建执行、纯留言会话后接 Bot、演示分工生命周期、已有成果连续性、刷新和新增字段读取校验。双端浏览器检查通过同一输入框验证上述主要路径，并覆盖参与者面板退出、插入提及、草稿和焦点返回、旧 activity 入口、无重复完成状态与无 AI/团队分类。协作和人际消息都是本地演示，不代表真实多人同步或 Agent Teams 调度已经接入。

畸形分享快照通过双端实际地址验证失效状态，不能因可选类型字段转换抛出渲染错误。统一协作回归同时覆盖人工消息开场会话在窄屏桌面上的轮次入口，入口身份按稳定会话根解析。

`python3 scripts/verify_targeted.py --suite integration-read` 在隔离数据中验证 Gmail、Outlook 邮件及 Google、Outlook 日历的本地检索结果，包括运行、错误、空态、键盘展开、右侧只读详情、窄屏和刷新；不访问外部账号。

`python3 scripts/verify_targeted.py --suite email-drafts` 在隔离数据中验证多封本地模拟草稿、字段和附件、对话与右侧详情同步、独立决策、焦点和刷新；不会连接或操作邮箱。

`python3 scripts/verify_targeted.py --suite calendar-cards` 在隔离数据中验证本地日历创建、修改、删除、重复规则、对话与右侧详情同步、独立决策、焦点、窄屏和刷新；不会连接或操作外部日历。

`python3 scripts/verify_targeted.py --suite data-control` 在隔离数据中验证本地数据级别变更记录、确认详情、跳过与接受、普通草稿保留、焦点和刷新；不会修改真实权限或数据分级。

`python3 scripts/verify_targeted.py --suite memory-update --suite touchpoint` 在隔离数据中验证记忆变更及临时管理、未保存提醒、弹窗键盘焦点、电话／短信模拟选择、菜单关闭和草稿；不读取真实记忆、不连接外部渠道。

`python3 scripts/verify_targeted.py --suite slides` 在隔离数据中验证幻灯片大纲折叠、失败与停止状态、工作区分页、焦点与刷新；仅使用本地文本，未验证真实幻灯片文件渲染。

`python3 scripts/verify_targeted.py --suite fork-event` 在隔离数据中验证独立分支事件的顺序、来源缺失及末尾隐藏，并从旧分支上下文实际返回来源会话。

`python3 scripts/verify_targeted.py --suite markdown-write` 在隔离数据中验证显式 Markdown 写入卡、行数与停止状态、工作区内容、焦点和刷新；普通文件不因扩展名被改判。

`python3 scripts/verify_targeted.py --suite plan-card` 在隔离数据中验证计划编辑与工作区同步、空内容禁止接受、失败及停止只读、各计划独立决策、焦点与刷新；文本下载使用自动清理的专属临时目录，不触发真实任务。

`python3 scripts/verify_targeted.py --suite scheduled-task` 验证回复和过程内定时任务的顺序、所有权、详情定位、编辑、暂停与模拟删除；本地快照不会启动或配置真实调度。

`python3 scripts/verify_targeted.py --suite payment-request` 验证本地付款请求的订单与简化授权、终态、过时和只读状态；不会访问支付渠道。

`python3 scripts/verify_targeted.py --suite feature-plan` 验证双端功能增删改、未保存编辑保护、风格单选、能力开关及弹窗、模拟确认／跳过和刷新回看；不启动真实构建。

`python3 scripts/verify_targeted.py --suite workflow-cards` 验证工作流确认、所有权与隐藏状态、已记录子任务详情及焦点恢复；不运行真实工作流或 Agent。

`python3 scripts/verify_targeted.py --suite interaction-cards` 验证模拟部署菜单、托管确认弹窗、浏览器接管与确认、过期事件以及输入草稿保留；不发布或更改真实服务。

`python3 scripts/verify_targeted.py --suite service-notices --suite client-auth` 验证积分汇总、超额提示、连接器状态及失败轮次的设备授权提示，模拟选择不访问服务、不重启任务。

`python3 scripts/verify_targeted.py --suite meeting-record` 验证用户消息内的模拟录音、暂停、继续、完成、时长、桌面端限制和丢弃；不访问麦克风或识别服务。

`python3 scripts/verify_targeted.py --suite shopify-delete` 验证模拟商品与多规格删除请求、详情弹窗、确认／拒绝、只读和刷新；不连接商店或执行真实删除。

`python3 scripts/verify_targeted.py --suite video-approval --suite session-events` 验证视频报价与许可、过期生成、协作邀请、插件通知、MCP 授权和定时模式提示；均为本地事件，不调用外部服务或更新账号偏好。

`python3 scripts/verify_targeted.py --suite message-content` 还验证上传 HTML 的隔离预览、源码切换、禁止脚本、原文件与刷新后摘录的区别；上传原文仅保留在当前浏览器标签。

`python3 scripts/verify_targeted.py --suite config-suggestion --suite browser-choice` 验证本地连接器与账号选择、配置变更、指令差异和范围，以及浏览器候选、所有权与跨设备限制；不更改真实服务或授权。

`python3 scripts/verify_targeted.py --suite addon-card --suite quality-advice --suite browser-suggestion` 验证插件过程／回复卡与右侧本地资源、身份和失败边界，模型建议弹窗以及浏览器连接器引导；不运行外部插件、不更改模型、订阅或浏览器授权。

`python3 scripts/verify_targeted.py --suite social-search --suite social-post --suite marketing --suite addon-card` 验证本地社交搜索、草稿保留、媒体可用性、帖子轮播和模拟发布，以及广告结果分派、过期账号选择、模拟确认及插件工作区回归；不连接社交平台、广告账号或其他外部服务。

`python3 scripts/verify_targeted.py --suite marketing-mode --suite marketing --suite quality-advice` 验证模式倒计时、输入时停止、刷新恢复、模拟权限、手动和计时决定，以及相关广告卡与模型建议回归；不更改真实模型或订阅。

`python3 scripts/verify_targeted.py --suite project-card --suite expense-components` 验证项目初始化状态、成果目标和只读边界，并回归报销长会话的方案选择、子任务与文件详情。

`python3 scripts/verify_targeted.py --suite workspace-attachment --suite message-content --suite social-search --suite media-generation` 验证对话内文件以固定尝试进入工作区、关闭后恢复焦点，以及文本、图片、音视频、代码和 HTML 阅读与刷新回退。

`python3 scripts/verify_targeted.py --suite workspace-attachment --suite website-suggestion --suite reply-create --suite latex-preview --suite polish --suite message-content` 验证文件库和过程的明确来源、最近使用标签与长文件滚动，回复入口的模拟续聊及草稿保留，本地 LaTeX 摘录预览，以及长历史和消息阅读回归；不包含官方视觉比较或真实网页、幻灯片生成。

`python3 scripts/verify_targeted.py --suite response-feedback --suite workspace-interactions` 验证双端反馈原因、补充说明、本地保存、刷新和切换评价，并回归工作区的长内容滚动、资源链、文件库、问题与草稿；不提交外部反馈。

`python3 scripts/verify_targeted.py --suite terminal-confirmation --suite approval` 验证终端确认的事件绑定、范围菜单、二次确认、键盘焦点及既有审批；不执行命令或更改本机权限。

`python3 scripts/verify_targeted.py --suite response-survey --suite terminal-confirmation` 验证明示评分记录的双端本地问卷和终端确认，不提交远程反馈。

`python3 scripts/verify_targeted.py --suite message-attachments --suite message-content` 覆盖双端附件网格、音视频与文件阅读、焦点、损坏／刷新兜底和对象 URL 生命周期。

`python3 scripts/verify_targeted.py --suite mobile-project` 验证移动、网页和游戏项目卡的当前版本打开、模拟回滚、模拟发布、刷新、只读和本地预览图，并覆盖网页发布范围、本地模拟成员与发布结果；不访问发布服务，游戏分支仅在隔离测试浏览器构造数据。

`python3 scripts/verify_targeted.py --suite project-integration` 覆盖 Shopify／Stripe 项目集成记录、本地模拟认领、详情焦点、只读和刷新，不连接第三方服务。

`python3 scripts/verify_targeted.py --suite pdf-preview` 覆盖本地 PDF 阅读、无效文件、刷新后原件缺失、焦点及对象 URL 清理；网络检查仅在该专项中允许 Chromium 自带 PDF 查看器的内部资源。

`python3 scripts/verify_targeted.py --suite archive-preview --suite office-preview` 覆盖本地 ZIP 目录、受限成员读取、文件切换、对象 URL 释放，以及 DOCX 正文和表格、XLSX 工作表、PPTX 文字、无效文件和旧摘要；不执行嵌入内容或访问外部服务。检查仅针对 Chromium Web，不代表完整 Office 排版或其他浏览器支持。

`python3 scripts/verify_targeted.py --suite wide-research` 覆盖双端广度研究确认、长任务列表及步骤滚动、浮层边界与键盘焦点、模拟暂停／重试、右侧工作区和刷新；使用隔离本地数据，不运行真实子任务。

`python3 scripts/verify_targeted.py --suite agent-email` 覆盖本地邮件的主题、收发件人、时间、正文、仅含附件元数据、惰性 HTML 源码和刷新；不连接邮箱或读取远端附件。

`python3 scripts/verify_targeted.py --suite tool-presentation` 覆盖工具来源图标、不可用详情、授权拒绝、只读限制、失败详情和键盘导航；测试使用本地事件。

桌面定点验证另支持 `calendar-cards`、`secret-request`、`meeting-record`，使用 `verify_targeted.py --client desktop --delivery <隔离交付目录> --suite <专项> --archive-screenshots --report <新路径.json>`。三项均显式传递客户端范围，不纳入八项桌面核心分片；省略 `--client` 仍执行原双端流程。组件覆盖率与规格包统一复用 `component_coverage.classify`，范围外符号不应重新计入待实现项。

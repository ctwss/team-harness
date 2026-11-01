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
| 报销参考子任务、代码与本地应用 | 问题预览、子任务展开、摘要来源定位及复制、应用版本和代码共用项目页签、文件选择及预览/源码切换、模式返回恢复、语法高亮、成果选项、固定版本及说明比较、虚构票据、审批和刷新恢复 | expense-components、expense-preview；摘要交互加 workspace-interactions 和 work-trace，自动通过不等于官方像素验收 |
| 本地文件阅读器与项目管理模拟 | 音视频解码、播放、暂停、进度和音量、视频全屏切换、错误与关闭焦点、对象 URL 释放及刷新后的缺失提示；源码安全阅读；项目版本、设置、空数据库及不可用构建入口 | message-content、expense-preview、development；这些检查不代表媒体生成、真实数据库或应用发布已接入 |

表中是验证归属，不是全部自动覆盖声明。`ui-states` 固定检查桌面深浅主题的默认/展开面层与键盘返回、折叠选中态，移动 834×1112 与 1024×768 平板、320×568 短屏、390×844 手机的面层、面板边界与跨尺寸焦点；hover/pressed 的美学和未列状态按实际改动补充。触控与真实软键盘仍需设备验证。路径到套件的机器映射唯一归属 `scripts/verification_manifest.py`。

实现前查清样式、布局、业务状态和焦点各自的 owner，修改共享实现后核对所有消费者。禁止以父层强制覆盖掩盖子组件状态错误；必要适配须说明边界。迁移旧入口时同步修订验收的真实路径，保留原业务断言；不得因测试过期删除其业务保障。

每轮交付分别报告：自动检查、人工视觉复核、动效/生命周期、结构、参考对齐、产品基线比较。`verify-targeted` 的 `result=PASS` 仅指自动断言；报告明确 `result_scope=automated_checks_only`，视觉复核默认为 pending，参考对齐默认为 not_run。截图记录视口、主题、DPR、减少动效与 SHA-256；启用截图归档时直接写入本轮独立目录，报告与基线比较使用该目录，不先覆盖共享截图；`verify-ui` 拒绝覆盖同名归档。报告保留构建摘要、检出 revision、脏树标记、验证脚本摘要和实际命令；revision 不能独立代表当前脏树源码。

人工复核必须实际打开候选截图，检查层级、留白、字号、对齐、按钮和悬浮表面的融合。动效改动另取关键帧或录屏，验证退出、打断和焦点，不能用静态图代替。发现同类问题回到 owner 修复、补所属回归，再重跑受影响部分；通过适用检查且无未解决阻断后结束本轮。剩余设计差异与未覆盖状态明确保留，不写“绝对无回归”或“完全一致”。

参考基线用于判断改进方向，已审阅产品基线用于防回归，两者不能互相代替。冻结新产品基线前保留旧证据，逐项解释差异，记录复核范围和未解决项；比较失败不自动覆盖、不提高阈值、不遮罩问题。报告可按“目标与证据 → 问题/owner/状态/前后变化 → 六类验证结果 → 剩余差异与沉淀”组织，避免另建任务管理平台。

### Manus 视觉回归

`scripts/verify_manus_conversation.py <manifest.json> --report <new-report.json>` 只比较已有截图，不创建或覆盖产品基线。清单中 `reference` 与 `actual` 各提供 `file`、截图 `sha256`、`viewport`、`dpr`、`theme`、`scroll`、`content_sha256`、`state` 和 `expanded`；后一组条件必须完全一致，且内容摘要须由采集者核实。`regions` 必须声明 `conversation`、`tools`、`workspace`，值为物理像素 `[x,y,width,height]`，当前状态确无该区域可填 `null`。`exclusions` 每项包含 `reason`（仅 `brand` 或 `privacy`）、`description` 与 `rect`；`protected` 声明正文和状态的矩形，排除区不得与其相交。工具分别报告全图与各适用分区中 RGB 任一通道差值大于 16 的像素比例，任何区域超过 1% 即失败。采集者仍须核实清单确实保护了全部正文和状态；缺少同内容、同状态证据时不得制造清单宣称比较通过。`test_manus_visual.py` 验证阈值、元数据、排除区和保护区契约。

共享规格由 packages/demo/visual/design.json 与 icons.ts 拥有。scripts/verify_visual.py 在现有浏览器回归中覆盖六类页面、深浅主题和各四种视口，共 96 个组合，并在 1440px 桌面宽度断言统一助手首页的标题/输入/建议顺序与 768px Composer；旧 team/machines/settings 地址验证其设置弹窗目的地；同时验证预览最小宽度与键盘调整、手机全屏预览返回、缓存页查询参数和 Shift+Enter/Enter 提交。

verify_demo.py/verify_context.py 覆盖本地分享访问计数与复制分享链接反馈；verify_demo.py/verify_context.py 覆盖双端撤销分享确认与取消保持有效；verify_context.py 覆盖 320px 分享操作在首屏可见；verify_ui_detail.py 覆盖桌面 Ctrl+K 与手机抽屉全局搜索任务/成果跳转；verify_ui_detail.py 覆盖桌面搜索上下键和 Enter 打开成果预览；verify_chat.py 覆盖双端全局搜索归档开关和归档任务跳转；verify_chat.py 覆盖双端打开未读会话自动标记已读；verify_chat.py 覆盖双端打开未读会话自动标记已读；verify_ui_detail.py 断言成果搜索标题唯一且显示版本家族数量；verify_ui_detail.py 断言成果搜索标题唯一且显示版本家族数量；verify_ui_detail.py 覆盖 320×568 搜索面层边界、列表滚动空间和 reduced-motion；verify_ui_detail.py 覆盖 320px 任务顶栏两行布局和标题宽度；verify_ui_detail.py 模拟 visualViewport 高度变化验证软键盘紧凑输入区；verify_context.py 覆盖 320px 成果预览头两行布局和标题宽度；verify_workspace_navigation.py 覆盖双端成果库版本家族唯一标题/卡片与版本数；verify_workspace_navigation.py 覆盖 320px 成果卡缩略图边界和高度；文档检查忽略 reports/ 下浏览器测试生成的临时 Markdown；verify_ui_detail.py 覆盖 Ctrl+K 全局搜索任务与成果结果跳转；scripts/verify_content.py 覆盖成果版本上一版/下一版和最新版快捷切换；verify_content.py 覆盖快捷版本比较按钮与 aria-pressed 状态；verify_demo/verify_content.py 覆盖快捷审核/通过和焦点回工具栏；verify_demo.py 覆盖双端 toast 4 秒自动消失；verify_demo.py 断言 toast 含延迟淡出动画；verify_demo.py 断言 toast 含延迟淡出动画；焦点回填带 isConnected/activeElement 守卫；smoke 专项覆盖快速通过后连续两次 Escape 关闭预览；verify_demo.py 覆盖待处理反馈徽标计数；verify_content.py 覆盖成果复制内容与下载入口反馈；scripts/verify_ui_detail.py 在同一入口检查输入框的 / 添加面板和起始构建/设计卡片、设置搜索、输入工具栏 44px 触控尺寸，以及手机短视口输入区位置。scripts/verify_chat.py 覆盖粗体菜单/快捷键和格式后选区恢复；verify_chat.py 覆盖双端成果摘要卡复制/下载状态；verify_chat.py 覆盖接近上限的字数计数；verify_connectors.py 覆盖直接连接器菜单过滤和移动端本轮连接器过滤；verify_connectors.py 覆盖连接器模拟失败与重新连接；verify_connectors.py 覆盖双端异常连接器阻止发送、Enter 不提交、重连后恢复和草稿保留；verify_connectors.py 额外断言 768px 连接器舞台、280×114 推荐卡、36px 搜索、32px 分类按钮、桌面三列卡片、添加菜单的三项入口、直接连接器菜单和附件格式信息；verify_chat.py 覆盖双端部分附件失败时有效文件保留、错误面板与关闭，以及运行中队列的加入、展示与编辑回草稿，并验证桌面与手机从完成轮次生成独立新任务草稿、任务重命名/收藏/置顶/完成状态/已读状态/归档/恢复/已归档筛选/复制链接，以及添加菜单对最近任务和固定成果来源的引用、助手反馈切换、纯对话轮次转 Agent 草稿，以及双端计划面板的待办进度、完成状态切换和待办继续草稿以及会话完成时目标与全部待办联动；scripts/verify_chat.py 断言任务顶栏 40px、768px 对话/输入宽度、12px/4px 用户气泡和顶栏内任务操作，并核对添加菜单在双端的“文件/连接器/设置”入口；verify_workspace_navigation.py 断言 68px 折叠轨中图标可见、标签隐藏、入口统一为 44×40px 且无横向溢出。日常功能修改使用 `VISUAL_SCOPE=conversation` 的 16 个页面/主题/视口组合和 4 张任务页基线；作用域截图和比较报告写入 `reports/manus-ui/conversation`，不会覆盖完整报告证据；完整 96 组合与 24 张截图只在完整档或视觉规格明确变化时运行。视觉规格有意改变时，先保留旧基线与源码摘要、检查候选截图，再明确冻结新基线；验证脚本始终只读基线，不因失败自动覆盖。

scripts/verify_motion.py 检查编辑器焦点边框、首页三张 Manus 分层插画在减少动效下保持静态、以及手机面板检查退出动画、inert、即时焦点返回及路由清理。

完整产品截图使用固定 Chromium 153、共享系统字体栈与系统 CJK 回退、DPR 1 和重置后的演示数据。桌面 1440×900、手机 390×844 各六类页面、两种主题，共 24 张，基线位于 tests/visual/baseline。检查先校验基线 SHA-256，再比较全部像素，不遮罩产品文字。任一 RGB 通道差值超过 16 记为差异，比例不得超过 1%；失败不得自动更新基线。截图等待字体、布局和有限动画完成；无限循环加载动效不阻塞截图。

scripts/verify_manus_reference.py 同时提供 PNG 读取、raw 4173 首页卡片与连接器舞台对照：两主题三张首页卡片的几何误差为 0px，每张卡片的像素差异远低于 1%，13 条插画轨道在六个时间点的 156 个样本一致；Plugins 初始化后的 768px 舞台、280×114 推荐卡、36px 搜索与 32px 分类按钮在两主题下几何误差也均为 0px。该项为参考素材的历史对照证据；当前统一助手首页结构由 assistant-ui 与完整视觉矩阵验证，连接器外壳由该实机对照和 verify_connectors 的桌面几何断言共同校验；参考数据没有连接器条目，因此不伪造候选卡片的像素对照。参考素材许可与哈希继续由构建校验。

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

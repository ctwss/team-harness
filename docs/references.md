---
kind: reference
status: docs-only
---
# 参考依据与文档经验

本文中标为“本机证据”的原始报告、截图或日志保存在本地 `reports/`，不随版本库分发；重新运行检查会产生新的结果。源码组件索引单独纳入版本控制。

2026-10-28 本地参考归位：上游检出统一位于 `/data/code/references/upstream/<owner>/<repo>`，均为固定 HEAD 的 depth=1 浅克隆。本文下列本地路径已更新；[参考快照](reference-snapshot.json)的原始 `path`、`head` 和 `selectedFiles` 保留调查时点，`localCheckout.path` 提供当前入口。仍被文档引用的旧提交保存在各仓库 `refs/reference-snapshots/`，可用 `git show <历史 SHA>:<文件>` 读取；当前工作树不代表历史阅读版本。

本项目使用的 Manus 恢复资料位于 `/data/code/references/legacy/manus-source-recovery`，是从本地材料恢复的只读参考，不是官方源码或实时产品事实。相关分析脚本默认使用该实体目录；历史快照保留原调查时的路径。

本页记录 Team Harness 的只读参考调查；参考项目未安装依赖或启动服务。当前静态演示的实际框架与 Web 验证由 [验证记录](verification.md)拥有，不表示验证真实 Agent、远程机器、基础设施及原生移动端。参考检出版本、工作树状态和所读关键文件摘要以 [reference-snapshot.json](reference-snapshot.json)为准；该快照是调查证据，不是本项目依赖锁文件。

## DSH 的文档经验

本地参考目录为 `/data/code/references/upstream/deepseek-ai/deepseek-harness`。主要阅读 `docs/AGENTS.md`、`docs/architecture.zh.md`、`docs/development.zh.md`、`docs/web-styling.zh.md`、`docs/subsystems/README.zh.md`，以及 `.agents/skills/dsh-doc/SKILL.md` 和 `.agents/skills/dsh-prose-standard/SKILL.md`。公开的 [DSH 文档约定](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/AGENTS.md)用于交叉参考，版本对应事实仍以本地固定检出为准。

| DSH 经验 | 本项目采用方式 |
| --- | --- |
| 每个事实只有一个归属，其他页面链接引用 | [文档索引](README.md)声明主题 owner，需求和验收分别归属产品与验证文档 |
| README、架构、子系统、包说明和教程具有不同职责 | 产品、契约和实际模块说明分别维护，不创建空模块 |
| 类型、源码、测试与生成目录证明当前行为 | 设计契约标记 design，实际模块按验证更新状态；不把参考能力称为已经实现 |
| 教程与参考分开，命令对应可执行步骤 | 只有 [文档开发指南](development.md)提供当前实际运行过的检查命令 |
| 自然段占一条物理行，契约覆盖所有权、时机、失败与清理 | 按 [docs/AGENTS.md](AGENTS.md)维护，避免叙述调查过程代替行为约定 |
| 决策记录解释持久取舍，而非开发流水账 | 当前选择集中在 [decisions.md](decisions.md)，不照搬任务台账或引入第二套状态系统 |

DSH 的维护技能在这里是学习资料；其上游 fetch、发行、双语和专属门禁流程不自动成为新项目要求。本项目按当前规模采用标准库检查，不建立独立文档网站。

## DSH 开发维护经验

在 2026-10-14（Asia/Hong_Kong）通过联网检索并打开 DSH 官方仓库资料，核对与本地检出对应的固定 revision 页面。搜索结果中的 master 可能变化，只作为发现入口；下面链接对应本次采用的参考版本，所读文件摘要归属快照。

| 官方依据 | 本项目采用的经验 | 规则归属 |
| --- | --- | --- |
| [根 AGENTS.md](https://github.com/deepseek-ai/deepseek-harness/blob/d743267388641bc76f17c45ce8b4c231aed1d32c/AGENTS.md) | 插件扩展、明确类型与配置、相关检查、兼容演进 | [项目开发规则](../AGENTS.md) |
| [docs/AGENTS.md](https://github.com/deepseek-ai/deepseek-harness/blob/d743267388641bc76f17c45ce8b4c231aed1d32c/docs/AGENTS.md) | 规则、架构、领域、教程和模块各有归属，生成资料不手改 | [文档维护](AGENTS.md) |
| [生命周期教程](https://github.com/deepseek-ai/deepseek-harness/blob/d743267388641bc76f17c45ce8b4c231aed1d32c/docs/cordis-tutorial/02-lifecycle-and-effects.md) | 依赖驱动加载，注册和外部资源随插件释放 | [扩展边界](architecture.md#dsh-扩展) |
| [testing.md](https://github.com/deepseek-ai/deepseek-harness/blob/d743267388641bc76f17c45ce8b4c231aed1d32c/docs/testing.md) | 验证真实入口和外部结果，只 mock 必要边界，测试拥有清理 | [验证策略](testing.md#测试分层) |

上表是面向 Team Harness 的归纳与选择，不是 DSH 对本项目的兼容背书。DSH 的全量覆盖率门槛、包命名、发行机制、历史资料结构和具体工具链不原样移植；本项目按真实源码和风险增加必要检查。提交与远程写入遵循用户当前授权。

## DSH 框架与现有领域

本地源码采用 Cordis 插件、服务注入和生命周期；Web 使用模块加载、Renderer、Slots 与状态绑定。Team Harness 的 Web 扩展优先使用这些现有机制，具体设计归属 [architecture.md](architecture.md)和 [clients.md](subsystems/clients.md)。

`docs/subsystems/agent-team.zh.md` 记录实验性 Root Team：Root Session、成员原生会话、任务及 mailbox 具有既定范围。它不能直接证明已经存在跨项目、长期存续的多人 Workspace Bot 领域；先评估可复用契约，再确定团队数据的 owner。

`docs/subsystems/deliverables.zh.md` 记录 `present` 文件声明和工作区改动对比。声明路径不等于冻结实际成果内容，运行中的工作区也不等于持久分享存储。冻结、预览和分享扩展边界见 [artifacts.md](subsystems/artifacts.md)。

`docs/subsystems/ssh.zh.md` 说明现有远程执行相关边界，接入时应先核对公开能力；本轮没有真实 SSH 验证。远程执行设计归属 [machines.md](subsystems/machines.md)。

DSH 为 MIT 许可。当前静态后台通过源码解析映射复用固定检出的浏览器框架，构建将所需运行代码打包进交付目录，并保留许可与版权声明；参考检出保持只读。真实 Agent 和远程业务服务没有接入。

## Multica

本地目录为 `/data/code/references/upstream/multica-ai/multica`。参考 `README.zh.md`、`apps/docs/content/docs/developers/architecture.zh.mdx`、`server/pkg/agent/agent.go`、`server/internal/daemon/daemon.go` 和 `server/internal/handler/daemon.go`。

资料展示团队任务、多种 CLI Agent、远程 Runtime/daemon、统一 Backend 接口及能力差异。补读 daemon-runtimes.zh.mdx 与 agents-create.zh.mdx：一台电脑上的 daemon 可以发现多种工具，每个工作区按电脑与工具注册 Runtime；Agent 则保存长期身份、指令与能力。Team Harness 据此将静态入口调整为 Agent 连接，区分 Machine、Runtime 和团队 Bot；只参考产品关系，没有复制其守护进程或注册协议。服务器数据、daemon 执行及客户端实时通知各有职责；真实取消、恢复和模型选择不能由统一界面推断成立。这些经验用于 [teams.md](subsystems/teams.md)和 [execution.md](subsystems/execution.md)，不据此照搬其 Go 服务或移动端框架。

[Multica License](https://github.com/multica-ai/multica/blob/main/LICENSE)包含 Apache 2.0 条文及额外条件，托管给第三方、商业嵌入和品牌使用等存在限制。当前按设计参考处理，不能标成无条件 Apache 2.0 或 MIT；若计划复制代码，先核对本地许可和实际使用方式。

## DeepSeek-Bot

本地目录为 `/data/code/references/upstream/Fei2411/DeepSeek-Bot`。主要阅读 `ds-bot/README.md`、`ds-bot/package.json`、`ds-bot/index.js` 和 `ds-bot/src/host/agents.js`；公开入口为 [DeepSeek-Bot](https://github.com/Fei2411/DeepSeek-Bot)。

项目通过 DSH 原生会话及 Cordis 服务实现 Bot、群组、私聊、角色和交接；本地文件状态与单写者锁不等于多人服务的授权、事务或数据库。它声明测试的 DSH 版本与本地 DSH 检出所声明的版本不一致，具体值见快照；组合尚未验证。DeepSeek-Bot 为 Apache 2.0 许可，复制时需要保留相应声明。

参考 Bot 的身份与会话关系，不把所有 Bot 合并成一个模型聊天包装层，也不读取用户默认 DSH 数据或账户配置。接入要求归属 [compatibility.md](compatibility.md)。

## Rakazo 与 Orca

2026-10-15（Asia/Hong_Kong）补查本地 `/data/code/references/upstream/elie222/rakazo` 与 `/data/code/references/upstream/stablyai/orca`。两者 tracked 工作树均无改动，所读版本和文件摘要归属 [参考快照](reference-snapshot.json)。只读查看文档与部分源码，未运行这些项目。

Rakazo 的 `packages/db/prisma/schema.prisma` 将长期 Bot、会话、记忆、例行任务和 Computer 分开；`packages/adapters/src/builtin-tools.ts` 明确区分持久 Bot 与短期 subagent。`docs/computer-runtime.md` 和 `apps/web/src/components/computer/ComputerWorkspace.tsx` 展示 Team/Private Computer、屏幕、文件、终端和人工控制边界。其 Agent 主要通过 Pi 使用模型，不能据此声称能直接替换独立编码 CLI。当前参考其产品关系和机器工作台交互，不引入其服务栈。

Orca 的 `docs/site/content/docs/ssh.mdx`、`remote-servers.mdx` 与 `mobile.mdx` 区分远程执行、客户端连接和手机接续；断开连接不等于远程任务已停止。`browser/design-mode.mdx`、`review/annotate-ai-diff.mdx` 与 `src/main/browser/browser-grab-payload.ts` 展示点选页面元素、收集样式及批注交回 Agent 的方向。当前静态演示仅对本地受控样例提供位置选择和版本反馈，不实现 Electron Chromium 抓取或真实源码定位。

Rakazo 本地 LICENSE 为 Apache-2.0，Orca 为 MIT。本次没有复制两者源码、品牌或媒体；长期 Bot 详情、机器工作台、待处理、任务批注与版本流由本项目重建，行为归属 [静态演示](demo.md)。视觉继续参考 Manus，后台和移动技术选择保持原有边界。

## eazo

本地演示参考目录为 `/data/code/personal/research/forma/deliveries/eazo-web-demo`。主要阅读 `README.md`、`mock/genui-demo.js` 与提取的 `assets/main-Bsb-Zb4V.js`；提取调查资料位于 Forma 的 `reports/eazo/eazo-analysis-plan.md`。

演示来自 APK 中嵌入的 Web 资源与本地 mock，覆盖有限入口。代码中的 `open_design_preview`、`canvas.preview.open`、`open_share_draft_from_chat`、`pushCode` 和 `finished` 等交互说明设计与实施预览、GenUI 更新和分享草稿的产品意图；字段中的部署地址或发布状态不是实际后端发布成功证据。

本项目借鉴“设计 → 实施预览 → 效果展示 → 分享”的用户链路，不承诺复刻完整 eazo 产品，也不复制提取资源作为自己的品牌或可再分发素材。资源许可尚未确认；后续界面重建与实际资源来源分别记录。功能设计归属 [artifacts.md](subsystems/artifacts.md)。

2026-10-16 补充核对 [Eazo 官方首次创建流程](https://eazo.ai/docs/zh-CN/getting-started/first-app)、[创作模式](https://eazo.ai/docs/zh-CN/create-and-edit/creation-modes)、[选定设计与构建页面](https://eazo.ai/docs/zh-CN/create-and-edit/choose-design-and-build-pages)及用户指定的 [演示文章](https://www.xmsumi.com/detail/4348) 第三节。参考其软件开发场景的阶段展示：对话内决策、多个视觉方向、同方向页面原型、开发预览与继续修改。原型不等于完整服务，软件开发流程不应强加到普通问答；本项目的工作台视觉仍以 Manus 为准，仅重建受控前端交互，未复制 Eazo 媒体进入产品。

## zk_pay_center

本地目录为 `/data/code/company/repos/platform/zk_pay_center`。阅读项目约定、`docs/context/01-engine-brief.md`、`docs/status/backend-module-maturity.md` 及资源、应用、部署、受限 Agent 动作的相关源码。

项目定位是内部应用与基础设施平台，涵盖身份、组织、资源绑定、构建、部署、队列、工作流、存储和观测；不能仅凭目录名称将其当成支付模块。成熟度文档中的 `runtime-ready` 不表示全部配置生效或生产验证完成。

所读 `internal/engine/agent/guarded_action.go` 的受限动作涉及 `runtime.deployment.reconcile`，要求 `runtime:write` 且限 dev/test；不证明存在通用生产 Agent 管理权限。对平台接入的设计归属 [infrastructure.md](subsystems/infrastructure.md)。

参考工作树包含未提交改动，HEAD 不足以代表当前源码。因此快照同时记录关键文件 SHA-256 和跟踪文件变更数量。未运行其检查、连接数据库、读取部署凭据或执行远程操作；内部源码没有获得对外再分发许可，默认只作只读参考。

## uni-app x 蒸汽模式

依据 DCloud 官方 [Vapor 说明](https://doc.dcloud.net.cn/uni-app-x/app-vapor.html)、[性能指南](https://doc.dcloud.net.cn/uni-app-x/performance.html)和 [list-view](https://doc.dcloud.net.cn/uni-app-x/component/list-view.html)资料核对方向。

Vapor 原生渲染与 Web/小程序的运行路径不同，Web 预览不能证明原生 Vapor 验收完成。原生长列表复用、组件层级、滚动与数据更新方式需按实际平台验证；不能直接移植 React DOM 或将桌面 CSS 当作原生可用样式。本项目尚未锁定 HBuilderX 与目标系统，见 [D05](decisions.md)；实施规范归属 [clients.md](subsystems/clients.md)。

## 对话与成果界面补充依据

2026-10-15（Asia/Hong_Kong）查阅 [Manus Projects](https://www.manus.im/features/projects)、[Claude Artifacts](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) 和 [Genspark Super Agent](https://www.genspark.ai/helpcenter/super-agent) 官方页面。Manus 将项目上下文与任务集中组织；Claude 描述在对话旁查看和编辑成果；Genspark 区分会话中的工作文件与交付卡片。本项目据此保留紧凑工作区，把本轮实际 Artifact 的名称、版本与审核操作组合为成果卡。这里属于交互设计参考，没有接入或复制这些产品的服务、品牌与媒体。

本地只读 DSH 的 `ui-chat/src/client/chat/TurnProcessNodeView.tsx`、`contract/turn-process.ts` 与 `ui-deliverables/src/client/PresentedFileCard.tsx` 提供更具体的结构依据：完成过程可折叠、未完成与失败过程保持诊断可见，成果信息与操作分离。Team Harness 在每轮消息内呈现步骤摘要，完成默认收起，运行、暂停、失败和停止默认展开；用户选择留在该轮 UI。状态仍由共享 mock 模型决定。Manus 4173 的 compact 几何和本地视觉资源继续作为原有外观基准。

## Manus Studio 4173 实机与提取源码

2026-10-24 补充核对提取 bundle 的 `getOptions` / `homeToolsVisible`、`Chat mode`、`Recent tasks` 和 `Add connectors`：添加菜单随首页和任务上下文组织材料与创作工具，Chat 属于按需场景；已保存任务页截图的输入区分别显示添加、连接器和 Cloud，没有底部常驻的自动／Agent／Chat 三档。连接器独立浮层只呈现应用与管理入口。当前实现据此拆分输入工具，保留本项目真实的机器名称与协调者能力；不把固定桌面版本当成所有线上版本的统一布局。

2026-10-20 以用户启动的 `http://10.0.0.100:4173/app?demo=0` 为最终视觉与交互参照，并只读核对本地提取源码 `/data/code/personal/research/forma/deliveries/manus-web-demo`。`serve.py` 将 Next.js 静态导出映射到 `/app`，`frontend/_next/static/chunks/2wd3hdzu035a6.css` 提供主题变量，`18psq1rb-2v38.css` 与 `3jt9vb80plx42.js` 提供外壳、首页和卡片实现；具体文件 SHA-256 记录在 [参考快照](reference-snapshot.json)的 `manus-web-demo` 条目。运行实机优先于此前派生的 `manus-desktop-harness` 重建，源码阅读用于确认不能只靠截图猜测的字体、层叠、尺寸和状态。

实测确认正文使用系统字体栈；应用有 40px 全宽窗口栏、48px 内容标题栏、240px 导航栏，首页舞台 768px、主视觉 2×2 卡片、Composer 22px 圆角并由浮层上下文条和编辑卡重叠组成。构建/设计/文件夹插画、Manus 标志和推广卡素材来自该私有演示提取，来源、SHA-256 和私有边界记录在 `packages/demo/visual/asset-sources.json`；不声称拥有公开再分发许可。Team Harness 保留自己的产品名称、业务导航、品牌词标和 mock 能力，没有把参考站的服务、账号或真实 Agent 运行时带入交付。

## open-claude-ui 的输入与交互经验

2026-10-17 重新核实该仓库的最新固定版本，并按用户要求完整克隆到 `/data/code/references/upstream/Caho1/open-claude-ui`。本轮 revision、许可、所读入口、[本地深入阅读](conversation-ui-after-reference.md#本地检出与进一步阅读)和限制统一记录于[阅读后分析](conversation-ui-after-reference.md)，选定文件摘要见[参考快照](reference-snapshot.json)；修订后的建议见[会话内容与交互设计](conversation-ui-design.md)。下文保留 2026-10-15 调查的版本与当时已采用经验，不把其固定链接当作最新版本。

2026-10-15（UTC）联网阅读 [open-claude-ui](https://github.com/Caho1/open-claude-ui) 的固定 revision `2834bc158a4849f21c97cbb2e0b10525f6e646f1`。该仓库提供独立组件示例，不作为本项目运行时依赖；README 对官方客户端逆向的表述属于作者说明，本项目只依据实际源码选择可用经验。

[ChatComposer](https://github.com/Caho1/open-claude-ui/blob/2834bc158a4849f21c97cbb2e0b10525f6e646f1/code-examples/ChatComposer.tsx) 展示整体输入表面、自适应文本域和单行附件；[RichComposerWithMentions](https://github.com/Caho1/open-claude-ui/blob/2834bc158a4849f21c97cbb2e0b10525f6e646f1/code-examples/RichComposerWithMentions.tsx) 补充 composition 生命周期、isComposing 与 keyCode 229 的输入法保护，以及模板选择后回到输入框。Team Harness 据此收紧双端续聊编辑器的边界、环境入口与附件排列，并由共享 Web 适配器统一键盘策略；不增加示例中的模拟模型、Token 估算和未接入命令。

[useClaudeScrollPinning](https://github.com/Caho1/open-claude-ui/blob/2834bc158a4849f21c97cbb2e0b10525f6e646f1/code-examples/useClaudeScrollPinning.ts)、[ScrollFadeContainer](https://github.com/Caho1/open-claude-ui/blob/2834bc158a4849f21c97cbb2e0b10525f6e646f1/code-examples/ScrollFadeContainer.tsx) 与 [useClaudeRovingFocus](https://github.com/Caho1/open-claude-ui/blob/2834bc158a4849f21c97cbb2e0b10525f6e646f1/code-examples/useClaudeRovingFocus.ts) 提供滚动与键盘组织的参考。现有跟随控制和 DSH Menu 已有对应职责，继续复用；没有叠加另一套滚动 hook、焦点引擎或正文渐隐遮罩。品牌、配色及动效保持当前主题。

仓库 [LICENSE](https://github.com/Caho1/open-claude-ui/blob/2834bc158a4849f21c97cbb2e0b10525f6e646f1/LICENSE) 为 MIT。本轮只参考交互方法，自行实现双端调整，没有引入其组件源码、图片、字体、音频或其他资源。

## 本地参考检出维护

2026-10-26（Asia/Hong_Kong）更新 ZCode、open-claude-ui、Multica、Rakazo、Orca 和 DeepSeek-Bot 的本地参考源码；当前检出以 [参考快照](reference-snapshot.json)各仓库的 `localCheckout` 为准，原有 `head` 与 `selectedFiles` 保留此前阅读证据，不表示新版已经完成重新阅读或兼容验证。ZCode 位于 `/data/code/references/upstream/zai-org/ZCode`，初次纳入快照时只核对 README 与许可声明；此后的具体源码阅读范围见本页核心对话补读，未引入源码。

DSH 已按本次直接升级要求更新至 0.2.1-rc.3，后台构建源码固定到新的 revision；当前构建版本由 `apps/desktop/scripts/reference.mjs` 拥有，旧版调查文件摘要继续保留。DeepSeek-Bot 的远端主分支发生强制更新，参考工作区以 detached HEAD 检出新版，旧本地 `main` 保留，未合并两段历史。其他参考仓库采用快进更新；未安装依赖或启动参考服务。内部项目 zk_pay_center 与提取演示 Manus、eazo 保持原状。

## 调查证据如何使用

实现前重新核对相关文件、许可和公开接口；不同检出或工作树变化可能使快照过期。快照只覆盖列出的文件，不宣称完整冻结整个参考仓库，也不允许检查器自动切换版本、改写工作树或连接服务。外部网页内容可能更新，版本结论以固定本地材料及后续真实兼容验证为准。


2026-10-16 只读查看同一 DSH 固定 revision 的 `TurnNavigator.tsx`、`TurnNavigator.module.css`、`turn-rail-items.ts`、`use-chat-navigation.ts` 及轮次导航测试，参考固定间距、窗口化、独立滚动、摘要和阅读所有权。Team Harness 自行实现共享 Web 滚动适配和双端导航组件，不导入上游内部组件。较新的本地 Claude 移动演示 `claude-web-static` 未发现轮次定位功能；手机定位列表参考 [Material 底部面板](https://github.com/material-components/material-components-android/blob/master/docs/components/BottomSheet.md) 与 [列表](https://m3.material.io/components/lists/overview)，不将其宣称为 Claude 原版功能。

Plugins 页的可见元素实测补充在 `reports/manus-compare-home/raw-plugins-detail.json` 与同目录 `raw-4173-plugins.png`、`raw-4173-manage-connectors.png`：内容舞台 768px 居中，推荐卡 280×114、间距 16px，搜索高 36px，分类按钮高 32px；Manage Connectors 打开带左侧栏的设置弹窗。该页没有可连接条目时显示 32px 空状态图标和 14px 文字，不伪造连接器卡片。

任务页在正常参考会话达到并发上限时无法新建。仅为了读取页面骨架，本轮在 `/tmp` 之外的独立只读服务中临时提高了副本 mock 的并发字段并清空会话列表，没有修改 4173 原服务或提取源码；截图与 DOM 几何保存在 `reports/manus-compare-home/raw-4173-task-clean2.png`、`raw-task-detail2.json`。实测任务顶栏 40px，对话画布 768px、内宽 736px；用户气泡右对齐、高 34px、圆角 12px/右下 4px、内边距 6px 10px；任务输入 768×115px。完成态和活动行使用派生任务截图作次要佐证，原始空任务骨架优先。

任务输入区的补充实测来自 `reports/manus-compare-home/raw-4173-task-clean2.png` 和 `raw-task-detail2.json`：桌面任务输入为 768×115px，左下有 28px 的加号与连接器圆形按钮，行内显示 Cloud；连接器按钮打开约 250×200px 的浮层，包含已连接应用和 Add connectors。产品使用实际的本地演示连接器集合、所选连接器 chips 与当前执行位置取代参考中的静态 Phone/Email 演示，保留“加号、连接器、环境、发送”的信息密度；协调者从会话参与者面板选择。文件选择、类型/大小信息与拖入覆盖反馈为本产品扩展。

任务下拉菜单的源码核对包含 Rename、Pin、Favorite、Mark read/unread/done、Copy task link 和移动到项目等会话级操作；Team Harness 只落地不改变任务与成果的标题、收藏、置顶和演示链接复制，未伪造项目移动或已读状态。

核心对话交互的源码核对还覆盖三类能力：Manus 输入队列在运行中保留待发送项，提供 Send now／Edit／Delete 与 `mod+enter` 入队语义；助手消息通过 `Continue in new task` 和 `SessionService.forkSession` 从指定轮次生成独立任务，原任务保持不变；顶栏模型与输入加号菜单区分 Chat mode、Agent/工具模式及 Library、Creations、Recent tasks、Other sources、Skills 等来源。助手消息核对包含反馈、复制与从 Chat 进入 Agent 的消息级入口；Team Harness 的“开始 Agent 执行”只准备可编辑草稿，不伪造后台直接启动。输入加号菜单的来源核对只采用最近任务与最近成果两项可验证本地投影，不伪造 Library、Creations、Skills 等尚无数据所有者的入口。2026-10-24 再核对提取版 Manus 2.0.6 的 getOptions/homeToolsVisible、Chat mode 与连接器菜单：普通输入区不常驻三档模式选择；首页按需提供构建和 Chat 场景，连接器与执行位置使用独立菜单。Team Harness 默认自动处理，显式 Chat/Agent 仅显示可取消标签，底层模式字段、持久化队列和“在新任务中继续”草稿分支契约保持有效。该组织方式依据本地提取版本，不代表所有线上版本；不伪造真实模型切换、云端 fork 或远程来源。当前验收见 输入组件对齐报告（本机证据 `reports/composer-manus-20261024/report.md`），此前队列证据保留在 reports/manus-ui 和 reports/chat-ui。

2026-10-25 继续只读核对提取版 Manus 2.0.6 的 `Thinking process`、`Take control`、`View all files in this task` 与 `All files` 组织，并沿用官方[接管说明](https://help.manus.im/en/articles/11711218-how-can-i-take-over-manus-browser-or-vs-code)、[提问事件契约](https://open.manus.im/docs/v2/webhooks-overview)和[任务文件说明](https://manus.im/blog/manus-sandbox)作为交互依据。本项目将工具、提问和会话文件贯通到现有工作区；详情布局与移动断点属于本项目适配，不宣称当前线上 Manus 的逐像素还原或真实工具兼容。

## ZCode 与 Manus 核心对话补读（2026-10-26）

本次只读阅读 ZCode `3c5b22764937` 的 `packages/ui/src/v4` 源码，未安装依赖或运行其客户端；文件摘要补入[参考快照](reference-snapshot.json)。Manus 依据仍是本地 `deliveries/manus-web-demo` 中提取自 2.0.6 的 `frontend/_next/static/chunks/3jt9vb80plx42.js`，不代表当前线上版本。下表是源码事实，面向本项目的取舍与优先级属于[对话优化建议](conversation-ui-design.md#核心对话优化2026-10-26已确认实施)，六项已按静态能力实施。

| 来源 | 本次核实的事实 | 适用边界 |
| --- | --- | --- |
| ZCode `useConversationTimelineFind.ts`、`conversationFindIndex.ts` | 按消息建立查找索引，维护命中数量与稳定命中身份，连接全局搜索高亮，并按需加载旧消息；自动加载有 1200 行上限 | 可借鉴历史数据索引与定位方式，不能把已加载范围的命中数当作无限历史的全量结果 |
| ZCode `ConversationSelectionTooltip.tsx`、`SelectionActionMenu.tsx` | 支持用户、助手、reasoning 和工具行中的受控文本选区，带来源会话与行身份，可加入当前任务或旁支讨论 | 本项目优先开放用户可见正文；引用范围、原文定位和发送保护需与现有引用 owner 贯通，不据参考暴露模型私有推理 |
| ZCode `composer/followupModeSettings.ts`、`ConversationPendingGuideList.tsx`、`ConversationComposer.tsx` | 区分 guide、queue 和 startNow 请求，显示等待引导的消息；最终是否引导或回落排队由命令层裁决 | 当前静态 mock 的停止后续聊不等于真实运行中引导，需执行层能力与明确接收状态 |
| ZCode `ConversationTurnGroup.tsx`、`ConversationFileSummaryPanel.tsx`、`ConversationWorkflowCompletion.tsx` | 区分 API 重试状态、轮次文件变更及有记录支持的工作流交付摘要；文件回退具备独立预览与应用入口 | 可借鉴恢复范围及完成证据的呈现，不能默认把所有执行步骤变成可重试断点，也不直接移植文件回退 |
| Manus `messageQuote`、来源定位逻辑 | 输入引用节点同时保存文字和来源；点击后按 eventId 等待消息挂载，尝试定位并高亮原文，无法精确匹配时可以只滚动到来源，定位失败提供提示 | 借鉴消息引用可回查，不能只保存一段脱离消息身份的文本 |
| Manus `SessionService.forkSession` 调用 | 传入 sessionUid 与 anchorEventUid，从选定事件分叉；界面说明原任务保留，另有工作区策略参数 | 这是原生会话级能力的调用证据；没有验证后端实现或各工作区策略效果，不能等同于复制几轮文字 |

当前项目的定点浏览器观察与具体差距记录在同一对话设计文档；未修改参考源码，也未引入参考组件或运行依赖。

## Manus 网页设计现场采集（2026-10-26）

本次通过旧 Forma 项目恢复的 BrowserSkill 独立 CLI，实际打开用户提供的 [Manus 任务页](https://manus.im/app/MQV2fqVqHTLsWyuMFiEb6L)，采集桌面已完成任务的对话、电脑历史、文件与画布、任务菜单与概览、分享与协作、技能管理和 Webhooks 界面。用户原始 10 张截图、现场截图、观察文本、来源摘要及当前源码对应关系集中在现场采集报告（本机证据 `reports/manus-web-design-20261026/report.md`），与上述本地提取版 Manus 2.0.6 的证据分开；线上页头的 Manus 2.0 Lite 是模型标签，不作为网站版本号。

实际核实的核心链路是：展开工作过程与动作列表，点击搜索动作查看对应结果，在电脑历史中回看较早页面，再通过“跳到实时”返回最后的编辑记录；任务始终保持已完成。另核实了资源页签、任务概览中的文件短路径、分享/协作分栏、技能的 GitHub 导入表单，以及设置中的三种运行中消息发送偏好。此次仅查看界面，没有执行分享、邀请、导入、设置变更或新任务发送；不据这些入口宣称后台权限、消息引导、技能安装和事件投递已验证。

采集报告中的优先级属于新一轮建议，尚未改变[已确认的对话方案](conversation-ui-design.md#核心对话优化2026-10-26已确认实施)或产品实现。BrowserSkill 的本轮专属窗口已关闭，原配对和恢复的共享 CLI/守护进程保留复用；版本、摘要和资源回读随报告记录。

同日结合该现场证据，补读本地编译 chunk `0ms898qvtk561.js`、`0h60ud0hds7z_.js` 与既有 `3jt9vb80plx42.js`。核实了按会话归属的资源页签、文件匹配与预览替换、Agent 自动打开时的阅读保护、基于事件的历史定位与分段加载，以及用量时钟和发送意图分派的客户端逻辑；新增文件摘要归入参考快照，22 个定位点与当前源码差距见报告的编译代码核对（本机证据 `reports/manus-web-design-20261026/report.md#编译代码核对与优化建议`）。这些是固定提取版的前端事实，不证明当前线上后台实现；新建议仍属于参考分析。

## Manus 网页小程序真实运行采集（2026-10-27）

本次经 BrowserSkill 0.3.3 操作用户已配对的 Edge，按用户确认使用当前登录账号，真实创建[专注清单任务](https://manus.im/app/p1nJIfxpSlWcsbs7Ik7bhx)并追加一次筛选计数修改，均未公开发布。首轮界面显示工作了 6m 18s，续改显示 1m 28s；独立点击核实任务增删、完成与恢复、筛选、番茄钟关联及启停重置、运行中刷新恢复和续改计数，另检查手机预览。阶段截图、原始观察、失败及恢复边界见真实运行报告（本机证据 `reports/manus-live-run-20261027/report.md`），不与本地提取版或 Team Harness mock 混用。

现场确认的对话组织是阶段性正文、按文件/命令/网页聚合的可展开过程、末尾当前动作、输入器上方状态带与独立资源区；完成后保留可折叠耗时、绿色完成行、反馈及后续问题，续改沿用同一任务与项目。侧栏以任务类型图标及运行环表达不同语义。短暂“需要你的输入”随后自行恢复，不能仅凭截图判断真正阻塞；Agent 打开文件曾切走正在使用的预览，属于需改进的现场行为。版本历史只读核实到一条初始化记录，不能把轮次完成等同于自动保存版本。报告优先级属于参考建议，本轮未修改产品实现。

本轮 UI 实现同时复核本地 Manus 2.0.6 编译 chunk 的过程组织：`Thinking process` 独立折叠，工具投影区分运行尾部与已完成记录，并结合 run 结束和最终答复决定折叠。字符偏移、文件摘要及适用边界见源码对照证据（本机证据 `reports/ui-manus-flow-20261027/source-evidence.json`）。本项目据此重写自身只读投影与双端组件，未复制编译组件或依赖；线上实测与本地提取版分开作为依据，交互和视觉复核见本轮报告（本机证据 `reports/ui-manus-flow-20261027/report.md`）。

## 可重复参考与组件验证方法

- [Playwright 视觉比较](https://playwright.dev/docs/test-snapshots)说明截图受系统、浏览器、硬件及运行模式影响；[可控时钟](https://playwright.dev/docs/clock)可复现时间相关状态。本项目参考其固定环境和时间的原则，正式像素口径仍由[复刻执行方案](manus-replication-execution.md)规定。
- [Storybook 组件交互测试](https://storybook.js.org/docs/writing-tests/interaction-testing)与 [XState 状态路径](https://stately.ai/docs/graph)提供隔离组件状态、验证交互与选择覆盖路径的方法；本项目复用现有组件、事件模型和测试入口，不因参考而引入第二套生产状态。
- [Pixelmatch](https://github.com/mapbox/pixelmatch)可生成图像差异，其感知阈值和默认抗锯齿处理不等同本项目的逐 RGB 通道验收；[rrweb 记录原理](https://github.com/rrweb-io/rrweb/blob/main/docs/observer.md)可辅助观察页面变化，DOM 回放不执行原页面脚本，不能代替真实操作。
- [Anthropic 的 Agent 工具设计](https://www.anthropic.com/engineering/writing-tools-for-agents)指出 Agent 在相同初始条件下可能有不同响应；因此复刻样本保存同一次参考任务实际观察到的内容，不以相同提示词再次生成的结果当作同一回答。

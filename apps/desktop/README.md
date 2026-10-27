---
kind: reference
status: implemented
---
# 后台工作台

真实复用只读 DSH 的浏览器框架，重建 Team Harness 业务界面，采用 Manus 实机的系统字体、暖灰导航底、白色窗口栏、768px 首页舞台和低对比入口卡片。React 18、TypeScript、Vite；样式使用 CSS Modules 和 DSH 语义变量映射。页面组件通过注册侧注入 props、Renderer 绑定和 Slots 获得状态，不自行访问 Cordis Context 或订阅业务服务。

轻量按钮通过 theme.css 映射共享交互填色，描边按钮默认透明；设置内容使用白色表面、导航使用页面浅灰，菜单与对话框使用共享的阴影及遮罩，避免把卡片底色当作悬停色。

会话目录入口默认透明，悬停与展开使用共享交互填色；白色表面和阴影仅用于展开的列表，吸顶区保持页面底色以遮住经过的消息。

## 源码入口

src/main.ts 使用原始 Modules、bootClient 和 mountClient 启动。scripts/reference.mjs 固定参考版本及显式源码解析，共享 React、Cordis 和 store 实例。scripts/build.mjs 输出 WebBootGraph 与五个本地动态 bundle：Renderer、mock、导航、UI 和审阅插件。缺失依赖、循环和资源加载失败会报告启动错误。

src/plugins/mock.ts 管理业务模型及销毁；navigation.ts 管理 hash；ui.tsx 注册 Slots、字典、主题和交互 store。src/ui/Workspace.tsx 组合页面外壳，src/ui/Experience.tsx 提供成员与机器详情、待处理、任务上下文和版本审核组件。它们通过 Renderer 绑定 hooks 和回调获取数据，继续组合独立基础组件。基础组件和 Dock 尺寸能力只解析已知源文件，不引入上游业务插件内部界面。预览宽度使用 DSH clampSizes 约束，首次打开占工作区 55%，两侧至少 320px；分隔条支持拖动、左右键及 Home/End。

入口为 /desktop/#/overview，另有 inbox、tasks、team、team/:id、machines、machines/:id、infrastructure、artifacts、activity（兼容入口）、settings、customize、task/:id、share/:id。详情可直接打开和刷新，不存在的对象显示返回入口。Ctrl/Cmd+K 打开任务搜索；Enter 提交，Shift+Enter 换行；Escape 关闭成果面板；预览关闭有过渡，焦点恢复到对应入口。重置使用 DSH Modal 和 Manus 主题，保留焦点约束与恢复。系统 UI 字体、Manus 灰阶 token、SVG 图标与动画参数由共享模块拥有。选择器复用 DSH Menu；设计、实施与审核使用独立页签。页面、任务缺失与分享失效有返回入口。

成果库的文档使用标题与摘要封面，网页成果保留页面微缩；打开后仍由原预览组件提供完整内容。已完成回复仅保留一个完成状态，执行耗时位于过程入口，普通问答直接显示耗时。应用未连接时提供单一发现主操作与自定义连接次要入口；搜索在发现或已有连接后出现。待处理、对话和成果共用列表页宽度与标题基准。

## 构建

从项目根目录执行 make build-demo。单独后台检查与构建可以在本目录执行：

```sh
node ../../scripts/build_visual_assets.mjs
node scripts/typecheck.mjs
node scripts/build.mjs
```

构建生成 public/boot-graph.json、public/plugins 与 dist；都是生成物，勿手改。当前 node_modules 指向已有缓存，禁止向该链接安装依赖。独立环境的安装规则见 [开发指南](../../docs/development.md)。最终静态运行不需要此链接。

模型与恢复语义见 [共享 mock](../../packages/demo/README.md)。后台本轮 strict 检查涵盖本项目及共享源码；不改变上游 53 条参考诊断。

Connections.tsx 提供运行环境列表、演示连接表单和复用的运行时列表；Bot 选择和任务派发按共享匹配规则确定执行位置，任务详情显示实际运行时与目录。Capabilities.tsx 在设置内容区统一呈现应用、成员和环境；ConnectorDirectory.tsx 默认以列表展示已连接应用，发现、详情与自定义表单沿用同一内容宽度。模拟连接失败集中在演示数据，详情提供错误与恢复操作。

首页围绕统一助手的目标输入组织，构建、设计、文件与示例帮助起步，示例追加草稿并聚焦；原有构建目录与网站面板仍在输入区上方打开。本轮运行环境和连接器分别从输入区进入，协调角色从会话参与者进入，设置中的助手能力在同一容器内管理应用、成员和运行环境。工作进展是一处折叠区，协作职责与运行记录按需展开；原生摘要和按钮均接入阅读位置保持。完成后的计划通过关联内容查看，最终回答、成果与修改链路独立于进展区。首页沿用既有主题和编辑器，参考插画资源仍供固定版本研究使用，不参与新的首页主布局。

Settings.tsx 以 DSH Modal 覆盖当前页面：遮罩压暗并模糊背景，弹窗宽 min(87vw,1271px)、高 min(96dvh,715px)，左侧 220px 账号、搜索与账户/设置/演示/更多分组，右侧 768px 居中单面板和统一点击区外的右上关闭；只有当前面板渲染，标题下有分隔线。搜索匹配设置名称和相关操作，唯一匹配自动选中；选中行唯一，悬浮与选中使用不同灰阶。Escape、关闭按钮和遮罩关闭后焦点回到设置入口，原页面和会话草稿保留；直接 #/settings 在 overview 回退上打开。重置仍由外壳的 DSH Modal 二次确认。设置打开状态存于既有视图 store，没有新增路由、业务服务或持久化模型。

折叠导航收敛为 68px 图标轨：所有行统一 44px 宽、40px 高并居中，标签、快捷键和计数不参与最小宽度；新对话、主导航和底部设置仍可直接操作。

菜单以 150ms 淡入、4px 位移和 0.98→1 缩放开启，继续由 DSH Menu 管理定位、键盘与关闭卸载。编辑器采用参考的 8% 静态、20% 聚焦黑色边框和 12px/32px 柔和阴影，深色对应独立语义变量；设置搜索在键盘聚焦时显示边框反馈。关闭菜单仍遵循 DSH 的条件卸载，没有增加另一套菜单生命周期实现。

features/conversation/Chat.tsx 用普通 props 展示共享 presentConversation 生成的轮次，TurnContent 将共享文本显示控制器接到 ChatMarkdown；正文使用 react-markdown、GFM 与数学扩展，代码复用 DSH 公开 CodeBlock 的高亮和复制；文档仍由 framework/Markdown.tsx 按需加载 DSH 正文组件；同一节点承载生成中、完成、停止和失败状态。回复逐步显示时跟随最新位置，用户上滚后暂停跟随，并提供回到最新消息。用户与回复都可复制，用户消息可编辑回草稿；停止按钮与任务服务共用，结束后通过底部输入继续对话。计划、文件、插件与运行详情由顶部上下文入口打开，历史讨论按作者插入统一时间线，新增留言与需求使用底部输入。ChatEditor 通过共享 Tiptap/ProseMirror 核心将结构化输入序列化到原 Markdown 草稿；输入法组合输入不提交，Shift+Enter 换行，运行中可编辑草稿、发送定向给人的留言，新的 Bot 请求可加入既有持久化队列。

长草稿的文本域按窗口高度限制为最多 28dvh；存在附件、引用或队列时，短窗口进一步收窄文本域，优先保留对话阅读空间。上下文与读取错误在独立的有界区域内滚动，工具栏保持可见。最近任务和成果选择器支持筛选、列表内滚动、键盘与焦点返回。

useChatFiles.ts 管理本地文件读取与卸载后不再发布；输入支持选择、拖放和文件粘贴，附件可查看文本摘录并移除。ComposerContext.tsx 分别通过 DSH Menu 提供连接器多选与执行位置选择，管理焦点及恢复。附件与回复契约由 [共享 mock](../../packages/demo/README.md#ai-对话与本地附件)拥有。交互参考只读 DSH 的 InputBar、AssistantNodeView、MessageIconActions 与 TurnProcessNodeView，不加载其真实 Session、模型、文件服务或其他业务插件内部组件。

MessageText 用有限 CommonMark/GFM 呈现用户输入，按实际排版超过 12 行时折叠，展开与收起使用 300ms 过渡并遵循减少动态设置；被裁切的链接退出键盘顺序。MarkdownResource 只打开当前轮次关联的附件和固定版本成果，沿用现有预览及焦点恢复；图片对象 URL 随组件释放，刷新后保留文件名入口。

Composer.tsx 与 Composer.module.css 独立拥有桌面输入、执行环境选择、附件和发送状态，Shell 提供 Ctrl/Cmd+K 全局搜索，全局搜索默认排除归档任务成果搜索按固定版本家族聚合最新一条并显示版本数；成果搜索按固定版本家族聚合最新一条并显示版本数；搜索支持 aria-activedescendant、上下键循环高亮、Enter 打开，并保留成果来源任务的固定版本选择；，提供“已归档”开关并在结果中标注归档；检索任务、成果、Bot 和机器的本地投影，支持键盘上下选择与 Enter 跳转；Shell 提供 Ctrl/Cmd+K 全局搜索，检索任务、成果、Bot 和机器的本地投影，支持键盘上下选择与 Enter 跳转；Workspace 只组合首页与任务页；Composer 新增构建目录：打开后列出网站、聊天机器人、桌面应用、桌面小组件、移动应用、Chrome/Safari 扩展、游戏开发、自动化和 Jupyter 笔记本；Studio-only 项在本演示不可选。选择后显示类型标签、模板、探索建议，网站额外显示导入入口，其他类型不显示；可再次打开目录切换类型，清除后模板/建议/导入消失且草稿保留。桌面用 Modal 网格，移动用项目自有 web 适配层生成原生可聚焦按钮；两端共享 packages/demo/build-types.ts 的目录、模板和建议数据。ComposerMenus.tsx 提供“添加内容”和“选择连接器”两个键盘可用的浮层：前者包含文件、连接器、最近任务、最近成果和本轮设置，最近任务通过共享 continueFromHistory 追加需求与附件，最近成果以固定版本引用加入草稿；后者支持按名称过滤并直接切换已安装应用，保留断开后的历史 chips。有草稿时显示 Markdown 格式菜单，支持粗体/斜体/行内代码/链接/项目列表和 Ctrl+B/I/K 选区编辑；顶栏模型菜单区分自动、Agent 与 Chat 模式；运行中的 Bot 请求进入持久化队列，提供立即发送、编辑回草稿和删除，当前任务结束时自动续发。页脚展示添加、连接器和执行位置，文件卡显示格式、大小和移除操作，拖入文件时出现覆盖提示；附件读取逐文件隔离失败并显示内联错误面板，支持重试失败文件和关闭提示；协调者在会话参与者中切换，长期成员与环境配置位于设置。任务页使用 40px 顶栏，参与者与关联内容放在顶栏右侧，任务操作菜单提供重命名、收藏、置顶、完成/未完成、已读/未读、归档/恢复和复制任务链接；对话页可按已归档筛选，不再叠加第二条任务标题；对话画布 768px，用户消息为右对齐 12px 气泡，助手首行展示 Bot、完成状态与任务目标，每轮 Chat 内由 TaskActivity 显示带状态行的执行摘要；所有完成助手轮次提供有帮助/没有帮助反馈，并可“在新任务中继续”生成草稿分支；纯对话轮次提供“开始 Agent 执行”，把回复摘要和 Agent 模式执行要求放入当前草稿而不直接提交；有执行过程的完成回合保留折叠摘要，完整执行详情使用现有工作面板；有真实事件时间时显示耗时与完成时间，最新完成轮次显示填入草稿的后续建议，最近一次带成果的轮次可展开固定来源摘要，会话计划卡片与输入区上方的目标条按需出现；右侧面板可切换计划、附件、演示插件和成果；计划面板提供待办完成度、进度条、可切换状态和“继续处理待办”草稿动作，会话计划链接只出现在最新轮次。分享页提供源浏览器本地访问次数、复制分享链接和撤销入口；分享元数据和主要操作位于完整成果预览之前；撤销分享需二次确认，取消保持原分享有效；成果标题栏支持版本选择、上一版/下一版快捷键、历史版本回到最新版成果库按版本家族聚合最新版本并显示版本数；有上一版时可从版本按钮直接切换内容 diff，状态用 aria-pressed 表示；可审核成果提供快捷审核按钮与快速通过按钮，操作后焦点回到预览工具栏；快捷审核按钮显示待处理反馈数量徽标；、分享、复制内容和 Markdown 下载，复制/下载提供本地反馈；TaskResult 从实际成果对象显示标题、版本、预览与审核入口。运行、等待、停止和失败的简要过程默认展开；执行结束、收到最终回答且正文展示完成后默认收起；手动选择不会被模型刷新覆盖。聊天活动文案和暂停语义来自共享 conversation/presentation.ts，不再由两端各自组合状态条件。

会话草稿、未发送附件和引用按任务父链的根 ID 保存在界面 store 中，并仅将 composers 同步到独立本地键，`new` 单独保存首页草稿；切换任务或轮次不会串入其他会话。features/conversation/ConversationPage.tsx 组合任务对话，features/artifacts/ArtifactWorkspace.tsx 作为 DSH 预览插槽入口拥有版本与通用操作，Workspace.tsx 保留页面路由、通用页面与布局。team.review 是独立 Cordis 插件，通过 teamConversationPanels 服务注册可撤销的演示面板；其他桌面插件可按同一前端契约贡献面板及消息内摘要。team.conversation.extension 由任务入口唯一声明，审阅插件通过真实 DSH keyed Slot 注册组件，ctx.effect 管理数据贡献撤销；resolver 异常与 React 展示异常分别隔离。Contribution 的 surfaces 控制 inline/panel 位置，actions 为带固定成果来源的受控 reference 意图。历史轮次按自身成果打开插件详情，后续请求不会替换旧卡片；面板只添加可见草稿建议及引用，没有真实 DSH Session 或插件执行。

续聊输入区使用单一 22px 圆角编辑表面。ComposerToolbar 分别呈现材料添加、连接器与执行位置入口，已有对话保留绑定环境；运行提示使用当前任务的实际执行 Bot，并区分排队、运行与等待接管；useComposerSubmission 管理提交锁与异步状态释放，Composer 组合附件读取及草稿，ChatEditor 拥有文本域与 composition 生命周期；添加菜单通过原生触发器引用打开，不依赖中文文案查询 DOM。待发送附件单行横向滚动；共享 composerShortcut 处理输入法确认回车、换行和 / 打开添加菜单，Ctrl/Alt/Meta 组合交给浏览器。

软件开发场景由 DevelopmentCard、DevelopmentWorkspace 和 DevelopmentApp 分别拥有消息内决策、阶段工作区与本地交互页面。三套设计方向、全部页面、交互预览、元素批注和版本选择沿用 Manus 紧凑灰阶外壳；样例应用内部可展示独立配色。阶段和变化来自 [共享模型](../../packages/demo/README.md#软件开发场景)，React 组件只管理当前页面、预览尺寸与尚未保存的输入。

对话采用唯一输入框、顶部上下文入口与主动打开的统一成果容器。历史轮次定位及窄屏行为见 [演示范围](../../docs/demo.md#对话布局与历史定位)，当前验证范围见 [验证记录](../../docs/verification.md)。

## 工作空间导航

窗口工具栏放大镜与 Ctrl/Cmd+K 打开全局搜索，侧栏不重复展示入口；历史区独立滚动、隐藏系统滚动条，账户区保持固定。全局搜索由 `GlobalSearch.tsx` 与同名样式模块拥有：680×440 的输入优先面板，默认显示新对话、3 条最近对话与成果，查询后展示匹配分组，保留归档筛选、键盘定位与成果版本信息。`WorkspaceMenu.tsx` 复用公共 Menu 的定位和退出生命周期，以 280px 浮层分开当前空间身份与空间信息操作；当前模型只有一个工作空间。

侧栏由独立导航组件消费共享导航描述；路由集合仍用于解析和 DSH Slots 注册，不直接生成菜单。自定义页组织 Bot、连接器和运行环境，资源通过运行环境的二级入口访问；旧详情地址继续可用，空间身份与设置归属见 [演示范围](../../docs/demo.md#工作空间导航)。搜索请求由现有视图 store 交给页面外壳，在列表挂载后聚焦；草稿仍由原会话 scope 拥有。

ConnectorDirectory.tsx 提供外部能力管理，ComposerConnections 提供本轮多选；目录组件按浏览、详情与创建表单组合，搜索、能力与服务标识来自共享 connectors.ts；模拟边界见 [连接器与运行环境](../../docs/demo.md#连接器与运行环境)。

ConversationParticipants.tsx 使用 DSH Modal 展示参与者、协调职责与本轮分工，TaskActivity 将演示分工与执行记录合并为单一折叠区。Composer 使用共享发送规则；旧 activity 地址归一为工作空间讨论的 task 路由，避免重复声明扩展插槽。协作能力与兼容边界见 [共享模型](../../packages/demo/README.md#统一会话与协作)。

## 对话前端组合

src/plugins 继续拥有 Cordis 服务与 Slots 注册，framework/ui-face.ts 绑定数据、动作和界面 store；src/ui/Workspace.tsx 负责页面路由、布局与通用页面组合。features/conversation 收拢消息、参与者、执行过程、轮次导航、上下文及输入组件；features/artifacts 收拢成果卡、成果容器与开发预览。普通子组件使用数据和回调；需要 Renderer hooks 的 ConversationPage、Composer、ArtifactWorkspace 保留在功能入口，Composer 仅声明所需服务能力。AttachmentList 独立于消息列表，输入组件不再导入聊天记录模块。

ResultPreview 仅根据成果数据呈现文档、旧版页面或开发内容，由成果工作区、全局成果列表和分享页复用。审核与开发能力读取共享 artifacts/presentation.ts；业务模型、固定版本关系和原 DSH 生命周期保持不变。Workspace.module.css 继续拥有共用页面布局，功能内 CSS Modules 随组件归属迁移，避免目录整理改变视觉规范。

## 关联内容与视图

Chat 消费共享有序 contents，ConversationContent 分派成果、插件、计划入口及重试，正文与过程仍由原组件展示；不再保留 ConversationTail 路径。ReferenceList 同时用于输入区与已发送消息，样式由自身模块拥有；消息通过 `presentation="message"` 显示透明细边标签，名称与弱化版本号分层，默认两项、`+N` 展开其余项，摘要和来源仍为独立操作。输入材料保留编辑密度，固定版本可以回看，输入区可移除；摘要可显式展开，来源打开按固定版本恢复页面和元素位置。ConversationPage 绑定 view/reference/submit；提交意图经模型校验，查看只修改界面选择。Composer 固定提交快照，完成时只清理已消费项，并检查原路由仍活跃；失败提供恢复入口，不覆盖新草稿。草稿格式和行为由[共享模块](../../packages/demo/README.md#固定引用与发送)拥有。

ArtifactWorkspace 负责固定版本及通用操作，DevelopmentWorkspace 组合受控视图；DevelopmentToolbar、DevelopmentStages 和 DevelopmentComment 分别负责工具栏、brief/design 内容与批注提交。已有 UI store 按成果 ID 保留轻量视图状态，关闭重开恢复未提交批注与应用页面；重置清空。批注草稿按元素保存，切换选区不会覆盖其他输入。工具栏按自身容器宽度收敛标签，将页面与设备选项移入显示菜单，引用与批注保持直接可用，不依赖横向滚动。重型内容只渲染所选版本；刷新不恢复预览展开。分栏拖动保留原 owner，Escape、pointercancel 或捕获意外丢失会撤销本次拖动并保留预览，键盘调整和减少动态效果继续有效。

## 关联内容阅读

ConversationContext 使用现有预览插槽显示计划、文件、插件和运行详情，context-tabs 只声明可用栏目；该区域不使用 Modal，不阻止继续对话，切回成果沿用此前选定版本。Shell 负责打开后的区域焦点、分层 Escape 与分隔条双击恢复 55%。弹窗由产品平台 Modal 管理进入与退出，焦点与键盘层级继续复用 DSH useModalLayer。

MessageText 折叠长用户输入；常规消息操作在悬停或键盘聚焦时显示。ComposerConnections 与 ComposerEnvironment 从独立工具入口打开，不再提供综合本轮设置；AttachmentPreview 由输入区和历史附件共用，避免将附件阅读和输入设置绑定。

DocumentPreview 显示实际 Markdown 段落，引用由共享固定来源契约创建，回看时定位原范围；可接受的精确选区边界见[共享模块](../../packages/demo/README.md#内容阅读与局部引用)。ReferenceList 同时承载逐处修改要求，在唯一主输入区编辑和发送。RelatedContent 由对话标题栏统一提供入口，在同一关联区域切换成果与上下文，reader 的位置由显式标记恢复；ContentBoundary 隔离内容渲染错误，支持重新挂载或将错误带回输入区，由用户编辑发送。ContentDiff 支持固定版本行引用，只比较明确前一版实际文档或软件配置；局部比较/审核显示不持久化，来源定位优先显示正文。ImagePreview 仅在存在本标签页原始 File 时创建可撤销的对象 URL；CSV 的 DataPreview 提供表格、数值图和排序，不修改摘录。DevelopmentHome 对网站案例、笔记阅读与亲子猜猜使用不同内容组合。

RelatedContent 复用产品平台 Menu 的定位、列表滚动和键盘行为，在标题栏入口下方靠右展开；成果与会话上下文分组，成果标记固定版本。ConversationOutline 拥有紧凑目录按钮、当前章节及开合箭头，共享 browser/conversation-outline 只管理目录关闭、当前项列表定位及可用高度，不接管正文滚动。消息来源与 ArtifactSources 使用一致的图标和数量徽标。ArtifactSources 拥有关联成果的默认折叠展示，版本来源由共享查询确定。ui/Markdown.module.css 统一 DSH MarkdownText 在消息与文档中的排版令牌；文档段落操作通过真实可聚焦段落进入，不为每段常驻工具栏。

连接器异常时本轮 chip 标注“连接异常”，发送按钮禁用并提示重新连接或移除；重连后保留草稿和本轮选择并恢复发送。

对话内 TaskResult 以标题和类型/版本组成紧凑成果入口，卡片主体打开预览；复制与 Markdown 下载归入“成果操作”，结果通过就地状态播报。需要审核的成果保留待审核标记，预览内审核主操作继续直接显示。

快速通过成果后仅在焦点已随按钮卸载丢失时回填预览工具栏；用户已移动焦点则不抢占。

预览内容区自身处理焦点态 Escape，避免依赖全局监听导致第二次 Escape 偶发不关闭。

全局提示 toast 4 秒后自动清除，保留手动关闭和 role=status。

进入任务页时自动把该会话标为已读；当前页手动标记未读不会被路由 effect 立刻覆盖。

窗口工具栏通过同一个搜索状态打开全局搜索，长期能力管理从设置进入；旧能力路由继续可访问。预览打开时窗口不足 1280px 才自动压缩导航，常见桌面宽度保留任务名称；正文可用宽度不足 760px 时独立显示成果，保留原对话 DOM 与草稿。发送后由共享 Web 动画适配器处理新增消息/过程/成果入场，过程折叠保留用户选择，已有流式正文不重播。

Settings.tsx 将三个能力栏目直接组织在设置导航中，Capabilities.tsx 只渲染所选正文。设置正文的唯一滚动区贴合弹窗右边缘，标题与关闭按钮在滚动区外；应用详情原位替换列表，返回恢复位置和焦点。助手能力保留当前对话的输入与阅读状态；未保存的成员配置、应用筛选及自定义表单由当前 Shell 的会话缓存拥有，重置演示数据会清空缓存。成员保存、取消和默认环境使用共享校验，应用必须显式加入当前对话。产品流程见 [连接器与运行环境](../../docs/demo.md#连接器与运行环境)。

Composer 默认显示添加、连接器、执行位置及发送/停止。文件、引用和连接能力合为可展开上下文摘要；队列先显示数量，暂停时直接显示恢复。添加菜单承载来源，首页另提供构建与 Chat 场景入口；文本格式跟随真实选区出现；协调者移至会话参与者，长期管理从设置进入。MessageActions 将反馈、分支及转入 Agent 放进更多；追问先显示两条。TaskActivity 简要层保留公开步骤，完整协作、依赖、事件与环境使用原工作详情面板，并绑定所选轮次。

设置通过共享栏目定义组织单一 Modal 的导航与正文，搜索可定位具体设置项。能力子页沿原 capabilitySection/capabilityId 导航，返回恢复列表位置；普通栏目切换正文归零。对话列表的分类、能力和归档位于筛选面板；成果卡主体打开固定版本，来源位于更多菜单。预览区将阅读、比较和审核分开，固定成果的内容组件在模式切换时保留，隐藏内容不参加焦点导航；更换成果后重新建立各模式内容。

设置宿主为 `src/ui/WorkspaceSettings.tsx`，正文按共享有限视图在 `SettingsContent.tsx` 组合。会话通过 `useChatHistory.ts` 等待 React 提交历史范围，滚动仍交给共享 Web 控制器；[历史窗口限制与恢复](../../packages/demo/README.md#历史窗口与阅读恢复)适用于本端。成果预览消费共享 `artifacts/workspace.ts` 的模式、版本与动作策略。

工具步骤通过既有 ConversationContext 打开 ToolDetail，不新增独立弹窗体系；ConversationFiles 聚合材料与成果版本，复用附件阅读、固定成果预览和引用。资源查询使用当前可见轮次标识，稳定的草稿作用域只用于输入保留，不能代替可见对话链。QuestionCard 承担消息内选项、自由文本与已回答摘要，业务校验与恢复归共享模型。ConversationActions 由顶栏和侧栏共用，重命名、置顶和归档始终绑定该入口对应的会话；引用、使用材料及定位来源后返回消息区并恢复编辑或阅读焦点。

问题草稿由 `features/conversation/question-drafts.ts` 适配共享浏览器 store，卡片与主输入按问题身份共用选项、文字和提交锁；等待回答时主输入调用原 `answerQuestion`，普通草稿、附件和引用独立保留。回答成功清理，失败保留，插件订阅负责过期清理与释放。补充说明和已回答详情按需展开。

文件库按会话保留筛选及版本展开状态，工具详情按工具身份隔离；生成成果支持行内 Markdown 下载与多选 ZIP，材料仅展示已有摘要。附件阅读复用安全 Markdown、固定标题关闭区及独立正文滚动。工具内容按 file／terminal／browser／team 分派，资源由记录中的身份关联，旧记录缺失输出时明确说明。终端与浏览器均为本地模拟记录。

通用 Select 的触发器、选项浮层和交互表面由 `ui/Select.module.css` 单独拥有；工作区通过 `className` 传入布局，不跨组件覆盖内部样式。轮次及导航入口使用透明底，悬停、展开/选中、按下分别复用共享 hover、surface3、pressed；历史行仅由外层绘制选中背景，更多菜单打开期间入口持续可见。


### 公共浮层与过程动效

平台 `framework/Menu.tsx` 使用 Floating UI 的自动观察、翻转、边界避让与可用高度约束；桌面窗口栏保留 40px。Select 默认向下，输入工具显式向上；菜单的退出节点立即 inert 并退出前景键盘判断。Menu 仅声明当前产品已使用的扁平选项、分组、组件行与选择契约，不承诺上游嵌套菜单或虚拟锚点。打开设置等下一面层时，焦点先回到稳定入口，再由新面层接管。Modal 保留视觉退出，逻辑关闭即释放 DSH 模态层；Settings 和附件预览持续挂载其 open 边界，关闭时不销毁退出所需内容。

设置采用同一 main 底色，桌面为 80vw、90dvh，受窗口栏和外边距约束；内容行按需使用 surface。WorkTrace 的稳定片段先退出再进入，手动展开继续优先，历史首次挂载不重播。组内动画和整轮收束借用同一阅读锁；参数来自共享 design.json。系统减少动态偏好在页面打开期间切换也生效。

插件构建保留 `build-analysis/*.json` 的 esbuild 模块占比。字体作为插件静态资源输出，CSS 仍随插件释放；不将字体编码进立即加载的模块。此变更保留现有 Loader、Renderer、Slots 和单一 React 实例。

对话现支持独立分支上下文、消息选段引用、全历史查找与精确来源跳转，重试保留可展开的旧尝试，长交付展示实际成果版本和验证边界。共享数据与 Web 阅读控制仍由[共享模块](../../packages/demo/README.md#固定引用与发送)拥有，双端入口由 conversation-tools 专项验收；当前不提供真实 Agent 的 fork、steer 或断点恢复。

右侧 WorkspaceResources 展示已打开的资源页签，复用现有成果和上下文动作；固定版本去重、关闭后选择相邻资源，方向键和 Home/End 切换。ToolHistory 按当前会话的任务/尝试/步骤导航，历史阅读不改执行状态；搜索结果与修改前后内容仅呈现实际保存的 ToolOutput。位置仍由共享 resource-scroll 管理。

任务导航统一使用“任务 / 新任务 / 全部任务”，图标由共享元数据投影。执行轮次以真实操作摘要、单一成果卡、展示结算后的完成栏与至多三条追问组织；等待、失败和停止保留唯一主动作。中断 Markdown 只修复显示，复制保留原文。详见[对话流设计](../../docs/conversation-ui-design.md#本轮实现约束)。

对话过程按共享投影呈现连续正文与工具摘要，用户手动展开的记录在完成后保留。输入框上沿 ComposerActivity 承载最新执行状态和记录入口，取代顶部接管横幅与输入框下方的忙碌提示；侧栏运行项用旋转环、等待项用虚线环，减少运动时停转。历史轮次的完成标记不会因续聊消失。

过程收起后仅显示工作耗时，计数保留在展开后的工具摘要及无障碍名称中。开发构建成果复用 TaskResult 的紧凑名称、版本与预览行，简报/设计/原型阶段保留决策操作；旧版本仍显示归档说明。状态栏可见操作高度为 44px，与输入框连接；输入框在重叠区域上层绘制，保留顶部圆角和点击区域。状态点样式不继承确认弹窗布局。

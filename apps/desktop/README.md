---
kind: reference
status: implemented
---
# 后台工作台

真实复用只读 DSH 的浏览器框架，重建 Team Harness 业务界面，采用 Manus 实机的系统字体、暖灰导航底、白色窗口栏、768px 首页舞台和低对比入口卡片。React 18、TypeScript、Vite；样式使用 CSS Modules 和 DSH 语义变量映射。页面组件通过注册侧注入 props、Renderer 绑定和 Slots 获得状态，不自行访问 Cordis Context 或订阅业务服务。

## 源码入口

src/main.ts 使用原始 Modules、bootClient 和 mountClient 启动。scripts/reference.mjs 固定参考版本及显式源码解析，共享 React、Cordis 和 store 实例。scripts/build.mjs 输出 WebBootGraph 与五个本地动态 bundle：Renderer、mock、导航、UI 和审阅插件。缺失依赖、循环和资源加载失败会报告启动错误。

src/plugins/mock.ts 管理业务模型及销毁；navigation.ts 管理 hash；ui.tsx 注册 Slots、字典、主题和交互 store。src/ui/Workspace.tsx 组合页面外壳，src/ui/Experience.tsx 提供成员与机器详情、待处理、任务上下文和版本审核组件。它们通过 Renderer 绑定 hooks 和回调获取数据，继续组合独立基础组件。基础组件和 Dock 尺寸能力只解析已知源文件，不引入上游业务插件内部界面。预览宽度使用 DSH clampSizes 约束，首次打开占工作区 55%，两侧至少 320px；分隔条支持拖动、左右键及 Home/End。

入口为 /desktop/#/overview，另有 inbox、tasks、team、team/:id、machines、machines/:id、infrastructure、artifacts、activity（兼容入口）、settings、customize、task/:id、share/:id。详情可直接打开和刷新，不存在的对象显示返回入口。Ctrl/Cmd+K 打开任务搜索；Enter 提交，Shift+Enter 换行；Escape 关闭成果面板；预览关闭有过渡，焦点恢复到对应入口。重置使用 DSH Modal 和 Manus 主题，保留焦点约束与恢复。系统 UI 字体、Manus 灰阶 token、SVG 图标与动画参数由共享模块拥有。选择器复用 DSH Menu；设计、实施与审核使用独立页签。页面、任务缺失与分享失效有返回入口。

## 构建

从项目根目录执行 make build-demo。单独后台检查与构建可以在本目录执行：

```sh
node ../../scripts/build_visual_assets.mjs
node scripts/typecheck.mjs
node scripts/build.mjs
```

构建生成 public/boot-graph.json、public/plugins 与 dist；都是生成物，勿手改。当前 node_modules 指向已有缓存，禁止向该链接安装依赖。独立环境的安装规则见 [开发指南](../../docs/development.md)。最终静态运行不需要此链接。

模型与恢复语义见 [共享 mock](../../packages/demo/README.md)。后台本轮 strict 检查涵盖本项目及共享源码；不改变上游 53 条参考诊断。

Connections.tsx 提供运行环境列表、演示连接表单和复用的运行时列表；Bot 选择和任务派发按共享匹配规则确定执行位置，任务详情显示实际运行时与目录。连接器详情支持模拟连接失败、错误态和重新连接，目录卡片同步显示连接异常；ConnectorDirectory.tsx 使用 768px 目录舞台：280×114 的横向推荐卡、36px 搜索、32px 分类筛选和紧凑三列连接器卡；详情页沿用同一舞台展示能力、使用方式与固定模拟连接。

首页以 Team Harness 衬线品牌字标、Manus 推广卡和 2×2 主区开场：构建、设计位于左列，本地文件占右列整高，三张卡片复用 home-art 本地插画；首页与对话共用 22px 浮层式编辑器，顶部展示环境/项目入口，底部提供添加内容、Bot 与发送；本轮执行位置及连接器从添加菜单的本轮设置进入。空输入时按 / 打开添加菜单；Bot 与运行环境选择器提供管理跳转。当前范围由工作空间提供，不展示单选项目菜单。成果通过卡片主动打开，功能导航使用侧栏，不再保留右侧启动器。

Settings.tsx 是仅接收数据与回调的展示组件，使用 Settings.module.css 的分栏窗口、设置搜索、分组行和主题缩略图。侧栏按分组定位，搜索同时匹配设置名称和相关操作；重置继续由外壳的 DSH Modal 确认。设置与工作区没有新增业务服务或持久化模型。

折叠导航收敛为 68px 图标轨：所有行统一 44px 宽、40px 高并居中，标签、快捷键和计数不参与最小宽度；新对话、主导航和底部设置仍可直接操作。

菜单以 150ms 淡入、4px 位移和 0.98→1 缩放开启，继续由 DSH Menu 管理定位、键盘与关闭卸载。编辑器采用参考的 8% 静态、20% 聚焦黑色边框和 12px/32px 柔和阴影，深色对应独立语义变量；设置搜索在键盘聚焦时显示边框反馈。关闭菜单仍遵循 DSH 的条件卸载，没有增加另一套菜单生命周期实现。

features/conversation/Chat.tsx 用普通 props 展示共享 presentConversation 生成的轮次，正文复用 DSH MarkdownText 的 CommonMark/GFM、增量解析、代码高亮与复制，framework/Markdown.tsx 在需要正文时才加载解析、公式和高亮依赖；同一节点承载生成中、完成、停止和失败状态。回复逐步显示时跟随最新位置，用户上滚后暂停跟随，并提供回到最新消息。用户与回复都可复制，用户消息可编辑回草稿；停止按钮与任务服务共用，结束后通过底部输入继续对话。计划、文件、插件与运行详情由顶部上下文入口打开，历史讨论按作者插入统一时间线，新增留言与需求使用底部输入。输入法组合输入不提交，Shift+Enter 换行，运行中可编辑草稿、发送定向给人的留言，新的 Bot 请求不排队发送。

useChatFiles.ts 管理本地文件读取与卸载后不再发布；输入支持选择、拖放和文件粘贴，附件可查看文本摘录并移除。ComposerContext.tsx 通过 DSH Modal 展示当前 Bot、执行位置和附件说明，管理焦点及恢复。附件与回复契约由 [共享 mock](../../packages/demo/README.md#ai-对话与本地附件)拥有。交互参考只读 DSH 的 InputBar、AssistantNodeView、MessageIconActions 与 TurnProcessNodeView，不加载其真实 Session、模型、文件服务或其他业务插件内部组件。

Composer.tsx 与 Composer.module.css 独立拥有桌面输入、执行环境选择、附件和发送状态，Shell 提供 Ctrl/Cmd+K 全局搜索，全局搜索默认排除归档任务成果搜索按固定版本家族聚合最新一条并显示版本数；成果搜索按固定版本家族聚合最新一条并显示版本数；搜索支持 aria-activedescendant、上下键循环高亮、Enter 打开，并保留成果来源任务的固定版本选择；，提供“已归档”开关并在结果中标注归档；检索任务、成果、Bot 和机器的本地投影，支持键盘上下选择与 Enter 跳转；Shell 提供 Ctrl/Cmd+K 全局搜索，检索任务、成果、Bot 和机器的本地投影，支持键盘上下选择与 Enter 跳转；Workspace 只组合首页与任务页；ComposerMenus.tsx 提供“添加内容”和“选择连接器”两个键盘可用的浮层：前者包含文件、连接器、最近任务、最近成果和本轮设置，最近任务通过共享 continueFromHistory 追加需求与附件，最近成果以固定版本引用加入草稿；后者支持按名称过滤并直接切换已安装应用，保留断开后的历史 chips。有草稿时显示 Markdown 格式菜单，支持粗体/斜体/行内代码/链接/项目列表和 Ctrl+B/I/K 选区编辑；顶栏模型菜单区分自动、Agent 与 Chat 模式；运行中的 Bot 请求进入持久化队列，提供立即发送、编辑回草稿和删除，当前任务结束时自动续发。页脚展示添加、连接器、执行位置与执行 Bot，文件卡显示格式、大小和移除操作，拖入文件时出现覆盖提示；附件读取逐文件隔离失败并显示内联错误面板，支持重试失败文件和关闭提示；ComposerContext 仍保留完整本轮设置。任务页使用 40px 顶栏，参与者与关联内容放在顶栏右侧，任务操作菜单提供重命名、收藏、置顶、完成/未完成、已读/未读、归档/恢复和复制任务链接；对话页可按已归档筛选，不再叠加第二条任务标题；对话画布 768px，用户消息为右对齐 12px 气泡，助手首行展示 Bot、完成状态与任务目标，每轮 Chat 内由 TaskActivity 显示带状态行的执行摘要；所有完成助手轮次提供有帮助/没有帮助反馈，并可“在新任务中继续”生成草稿分支；纯对话轮次提供“开始 Agent 执行”，把回复摘要和 Agent 模式执行要求放入当前草稿而不直接提交；所有完成回合保留折叠执行详情；有真实事件时间时显示耗时与完成时间，最新完成轮次显示填入草稿的后续建议，最近一次带成果的轮次可展开固定来源摘要，会话计划卡片与输入区上方的目标条按需出现；右侧面板可切换计划、附件、演示插件和成果；计划面板提供待办完成度、进度条、可切换状态和“继续处理待办”草稿动作，会话计划链接只出现在最新轮次。分享页提供源浏览器本地访问次数、复制分享链接和撤销入口；分享元数据和主要操作位于完整成果预览之前；撤销分享需二次确认，取消保持原分享有效；成果标题栏支持版本选择、上一版/下一版快捷键、历史版本回到最新版成果库按版本家族聚合最新版本并显示版本数；有上一版时可从版本按钮直接切换内容 diff，状态用 aria-pressed 表示；可审核成果提供快捷审核按钮与快速通过按钮，操作后焦点回到预览工具栏；快捷审核按钮显示待处理反馈数量徽标；、分享、复制内容和 Markdown 下载，复制/下载提供本地反馈；TaskResult 从实际成果对象显示标题、版本、预览与审核入口。失败详情默认展开，其余状态默认收起；手动选择不会被模型刷新覆盖。聊天活动文案和暂停语义来自共享 conversation/presentation.ts，不再由两端各自组合状态条件。

会话草稿、未发送附件和引用按任务父链的根 ID 保存在界面 store 中，并仅将 composers 同步到独立本地键，`new` 单独保存首页草稿；切换任务或轮次不会串入其他会话。features/conversation/ConversationPage.tsx 组合任务对话，features/artifacts/ArtifactWorkspace.tsx 作为 DSH 预览插槽入口拥有版本与通用操作，Workspace.tsx 保留页面路由、通用页面与布局。team.review 是独立 Cordis 插件，通过 teamConversationPanels 服务注册可撤销的演示面板；其他桌面插件可按同一前端契约贡献面板及消息内摘要。team.conversation.extension 由任务入口唯一声明，审阅插件通过真实 DSH keyed Slot 注册组件，ctx.effect 管理数据贡献撤销；resolver 异常与 React 展示异常分别隔离。Contribution 的 surfaces 控制 inline/panel 位置，actions 为带固定成果来源的受控 reference 意图。历史轮次按自身成果打开插件详情，后续请求不会替换旧卡片；面板只添加可见草稿建议及引用，没有真实 DSH Session 或插件执行。

续聊输入区使用单一 22px 圆角编辑表面与协调者选择，不再显示不可切换的首页选择器和语音入口。ComposerToolbar 管理工具布局，本轮执行位置与连接器从添加菜单进入；运行提示使用当前任务的实际执行 Bot，并区分排队、运行与等待接管；useComposerSubmission 管理提交锁与异步状态释放，Composer 组合附件读取及草稿，ChatEditor 拥有文本域与 composition 生命周期；添加菜单通过 Select 的原生触发器引用打开，不依赖中文文案查询 DOM。待发送附件单行横向滚动；共享 composerShortcut 处理输入法确认回车、换行和 / 打开添加菜单，Ctrl/Alt/Meta 组合交给浏览器。

软件开发场景由 DevelopmentCard、DevelopmentWorkspace 和 DevelopmentApp 分别拥有消息内决策、阶段工作区与本地交互页面。三套设计方向、全部页面、交互预览、元素批注和版本选择沿用 Manus 紧凑灰阶外壳；样例应用内部可展示独立配色。阶段和变化来自 [共享模型](../../packages/demo/README.md#软件开发场景)，React 组件只管理当前页面、预览尺寸与尚未保存的输入。

对话采用唯一输入框、顶部上下文入口与主动打开的统一成果容器。历史轮次定位及窄屏行为见 [演示范围](../../docs/demo.md#对话布局与历史定位)，当前验证范围见 [验证记录](../../docs/verification.md)。

## 工作空间导航

侧栏由独立导航组件消费共享导航描述；路由集合仍用于解析和 DSH Slots 注册，不直接生成菜单。自定义页组织 Bot、连接器和运行环境，资源通过运行环境的二级入口访问；旧详情地址继续可用，空间身份与设置归属见 [演示范围](../../docs/demo.md#工作空间导航)。搜索请求由现有视图 store 交给页面外壳，在列表挂载后聚焦；草稿仍由原会话 scope 拥有。

ConnectorDirectory.tsx 与 ConnectorPicker.tsx 分别提供外部能力管理和本轮选择，目录组件按浏览、详情与创建表单组合；搜索、能力与服务标识来自共享 connectors.ts，Picker 复用其模型操作；模拟边界见 [连接器与运行环境](../../docs/demo.md#连接器与运行环境)。

ConversationParticipants.tsx 使用 DSH Modal 展示参与者、协调职责与本轮分工，TaskActivity 将演示分工与执行记录合并为单一折叠区。Composer 使用共享发送规则；旧 activity 地址归一为工作空间讨论的 task 路由，避免重复声明扩展插槽。协作能力与兼容边界见 [共享模型](../../packages/demo/README.md#统一会话与协作)。

## 对话前端组合

src/plugins 继续拥有 Cordis 服务与 Slots 注册，framework/ui-face.ts 绑定数据、动作和界面 store；src/ui/Workspace.tsx 负责页面路由、布局与通用页面组合。features/conversation 收拢消息、参与者、执行过程、轮次导航、上下文及输入组件；features/artifacts 收拢成果卡、成果容器与开发预览。普通子组件使用数据和回调；需要 Renderer hooks 的 ConversationPage、Composer、ArtifactWorkspace 保留在功能入口，Composer 仅声明所需服务能力。AttachmentList 独立于消息列表，输入组件不再导入聊天记录模块。

ResultPreview 仅根据成果数据呈现文档、旧版页面或开发内容，由成果工作区、全局成果列表和分享页复用。审核与开发能力读取共享 artifacts/presentation.ts；业务模型、固定版本关系和原 DSH 生命周期保持不变。Workspace.module.css 继续拥有共用页面布局，功能内 CSS Modules 随组件归属迁移，避免目录整理改变视觉规范。

## 关联内容与视图

Chat 消费共享有序 contents，ConversationContent 分派成果、插件、计划入口及重试，正文与过程仍由原组件展示；不再保留 ConversationTail 路径。ReferenceList 同时用于输入区与已发送消息，固定版本可以回看，输入区可移除；摘要可显式展开，来源打开按固定版本恢复页面和元素位置。ConversationPage 绑定 view/reference/submit；提交意图经模型校验，查看只修改界面选择。Composer 固定提交快照，完成时只清理已消费项，并检查原路由仍活跃；失败提供恢复入口，不覆盖新草稿。草稿格式和行为由[共享模块](../../packages/demo/README.md#固定引用与发送)拥有。

ArtifactWorkspace 负责固定版本及通用操作，DevelopmentWorkspace 组合受控视图；DevelopmentToolbar、DevelopmentStages 和 DevelopmentComment 分别负责工具栏、brief/design 内容与批注提交。已有 UI store 按成果 ID 保留轻量视图状态，关闭重开恢复未提交批注与应用页面；重置清空。批注草稿按元素保存，切换选区不会覆盖其他输入。工具栏按自身容器宽度收敛标签，将页面与设备选项移入显示菜单，引用与批注保持直接可用，不依赖横向滚动。重型内容只渲染所选版本；刷新不恢复预览展开。分栏拖动保留原 owner，Escape、pointercancel 或捕获意外丢失会撤销本次拖动并保留预览，键盘调整和减少动态效果继续有效。

## 关联内容阅读

ConversationContext 使用现有预览插槽显示计划、文件、插件和运行详情，context-tabs 只声明可用栏目；该区域不使用 Modal，不阻止继续对话，切回成果沿用此前选定版本。Shell 负责打开后的区域焦点、分层 Escape 与分隔条双击恢复 55%。DSH 弹窗的第二层背景使用不透明 surface 变量。

MessageText 折叠长用户输入；常规消息操作在悬停或键盘聚焦时显示。ComposerContext 从添加菜单进入，编辑本轮执行位置及连接器选择；AttachmentPreview 由输入区和历史附件共用，避免将附件阅读和输入设置绑定。

DocumentPreview 显示实际 Markdown 段落，引用由共享固定来源契约创建，回看时定位原范围；可接受的精确选区边界见[共享模块](../../packages/demo/README.md#内容阅读与局部引用)。ReferenceList 同时承载逐处修改要求，在唯一主输入区编辑和发送。RelatedContent 由对话标题栏统一提供入口，在同一关联区域切换成果与上下文，reader 的位置由显式标记恢复；ContentBoundary 隔离内容渲染错误，支持重新挂载或将错误带回输入区，由用户编辑发送。ContentDiff 支持固定版本行引用，只比较明确前一版实际文档或软件配置；局部比较/审核显示不持久化，来源定位优先显示正文。ImagePreview 仅在存在本标签页原始 File 时创建可撤销的对象 URL；CSV 的 DataPreview 提供表格、数值图和排序，不修改摘录。DevelopmentHome 对网站案例、笔记阅读与亲子猜猜使用不同内容组合。

ConversationOutline 拥有目录标记与样式，共享 browser/conversation-outline 只管理目录关闭、当前项列表定位及可用高度，不接管正文滚动。ArtifactSources 拥有关联成果的默认折叠展示，版本来源由共享查询确定。ui/Markdown.module.css 统一 DSH MarkdownText 在消息与文档中的排版令牌；文档段落操作通过真实可聚焦段落进入，不为每段常驻工具栏。

连接器异常时本轮 chip 标注“连接异常”，发送按钮禁用并提示重新连接或移除；重连后保留草稿和本轮选择并恢复发送。

对话内 TaskResult 摘要卡增加快捷复制和 Markdown 下载，打开预览仍是独立按钮，复制成功后按钮切换为勾选状态。

快速通过成果后仅在焦点已随按钮卸载丢失时回填预览工具栏；用户已移动焦点则不抢占。

预览内容区自身处理焦点态 Escape，避免依赖全局监听导致第二次 Escape 偶发不关闭。

全局提示 toast 4 秒后自动清除，保留手动关闭和 role=status。

进入任务页时自动把该会话标为已读；当前页手动标记未读不会被路由 effect 立刻覆盖。

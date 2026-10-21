---
kind: reference
status: implemented
---
# 移动端 Web

启用 Vapor 的 uni-app x 工程，使用 .uvue、Composition API、内置组件和独立手机布局。后台 React 组件不进入移动源码。当前交付与验收为 Web；原生平台、Vapor 原生性能与 UTS 兼容检查尚未完成。

当前工具链的 Web 编译明确输出 VDOM。工程的 vapor 配置用于后续原生方向，不能据此宣称 Web 使用原生 Vapor。官方运行边界见 [客户端契约](../../docs/subsystems/clients.md)。

## 页面与生命周期

pages.json 注册十二个实际页面。主入口 /mobile/#/pages/index/index，其他页面为 inbox、tasks、team、machines、infrastructure、artifacts、activity、settings、task、share 和 customize。team 和 machines 使用 id 参数打开详情，inbox 聚合待审核、失败和等待接管事项。任务与分享通过 id 参数直接打开，分享可携带经过校验的 snapshot。

每个页面组合 components/Workspace.uvue，成果展示复用 components/artifacts/ResultCard.uvue；Experience.uvue 通过数据和操作回调提供 Bot 与机器详情、任务上下文及批注审核，不创建额外模型或订阅。ResultCard 在标注模式下回传选择的位置，反馈与修订由共享模型处理；页面包装只拥有路由参数；Web hash 查询参数变化由独立适配器同步当前缓存页面，详情不会依赖再次触发 onLoad。任务长列表使用 list-view、list-item、稳定 key 和 flatten。当前共享业务模块为 TypeScript Web 代码，原生迁移需校验 StoragePort、DOM 下载和浏览器事件边界。

App 持有一个 DemoModel，model.ts 提供同一实例；Workspace 挂载时订阅、卸载时释放自己的订阅，App 卸载时释放业务调度。uni-app 保留已访问页面，统一服务让可见与缓存页面的数据和主题同步。页面切换不会取消任务，刷新根据持久化时间戳恢复模拟进度。Bot 选择通过路由参数保留。点击、Enter 和 Space 支持按钮操作；左侧导航抽屉提供全部模块入口；选择器使用受控底部面板，成果使用全屏预览；三者提供 Escape、焦点约束及关闭后恢复。首页与任务输入区独立于内容滚动，提示条参与布局，避免遮挡操作。语义主题、系统字体栈与 SVG 图标由共享模块生成；Thinking.uvue 的播放器和浏览器观察器由组件释放，缓存页面不可见时暂停。此处 DOM 动画适配仅验收 Web，不声明原生兼容。

## 构建

根目录 make build-demo 构建并组合两端。单独编译：

```sh
node ../../scripts/build_visual_assets.mjs
bash build.sh
```

build.sh 默认使用 /opt/HBuilderX，输出 unpackage/dist/build/web。可以用 HBUILDER_DIR 指定已安装工具链路径；构建版本仍须记录。当前工具链已验证 5.26。构建关闭资源内联，图像和字体均使用可审计的本地 URL。无需在参考 uni-app 项目中安装依赖或修改源码。

完整静态交付位于根 dist/mobile；需以 /mobile/ 子路径服务。手机查看 [预览](http://10.0.0.100:3004/mobile/)。当前 320–430px 及短视口已经检查，Web visualViewport 负责键盘视口变化；原生安全区、软键盘和设备性能属于后续验收。

连接器目录详情支持模拟失败、错误态和重新连接，44px 操作按钮保持可用；Connections.uvue 在自身样式作用域中声明文字与按钮样式，使用工作台相同的主题变量，不依赖父组件样式穿透。它通过 props 展示连接表单和每台电脑的 Agent 运行时；Experience 复用其运行时列表，Workspace 统一处理操作回调。任务页面显示 Agent、主机与目录，选择 Bot 后优先使用可用的默认位置。

Composer.uvue 通过 props 与事件复用于首页和追问，采用共享系统字体栈、移动端 mark 标识、独立编辑器和圆形工具图标；所有操作保持 44px 触控区域。空输入按 / 打开添加面板，面板包含文件、连接器、最近任务、最近成果与本轮设置；最近任务追加原需求与附件，最近成果以固定版本来源进入本轮引用；页脚保留直接连接器入口和当前执行位置，直接连接器和本轮设置面板都支持按名称过滤；有草稿时显示文本格式选择器，支持粗体/斜体/行内代码/链接/项目列表和 Ctrl/Cmd+B/I/K；接近 2000 字上限时显示字数计数；选中连接器以可移除 chips 显示，附件卡展示格式与大小；读取中的文件显示进度计数，非法文件单独进入错误面板，可重试或关闭而不丢弃同批有效附件。运行中的 Bot 请求进入持久化队列并显示立即发送、编辑和删除；模型与模式在上下文面板中提供自动、Agent 与 Chat 三档；完成助手轮次可把最近上下文放入独立新任务草稿，原任务不变；助手动作提供反馈切换，纯对话轮次可把回复摘要与执行要求加入草稿并切换到 Agent 模式，确认后才发送。分享页提供源浏览器本地访问次数、复制分享链接和撤销入口；窄屏把访问状态与复制/撤销操作放在完整成果卡片之前；撤销分享使用确认面层并支持取消；成果标题栏支持版本切换、分享、复制内容和 Markdown 下载成果来源条提供上一版/下一版快捷切换成果库按版本家族聚合，仅列最新版本并标注版本数；360px 以下成果卡缩略图缩放到卡内并压缩为 130px 高；成果来源条也提供快捷比较按钮切换 diff/review；可审核成果在来源条提供快捷审核和快速通过按钮，审核后焦点回到预览层；快捷审核按钮显示待处理反馈数量徽标；，历史版本可一键回到最新版；，复制/下载完成后显示本地提示；计划面板显示待办完成度和进度条，44px 待办按钮可切换完成状态，并可将待办说明加入当前草稿；抽屉全局搜索支持“已归档”开关、归档任务结果和跳转；成果结果按版本家族聚合，仅显示最新版本并标注版本数；成果结果按版本家族聚合，仅显示最新版本并标注版本数；搜索面层在 320×568 内滚动且尊重 reduced-motion；任务页顶栏提供任务操作选择器360px 以下任务顶栏改为两行360px 以下成果预览头改为标题行与操作行；，标题、参与者和任务/关联操作分行显示；，可重命名、收藏、置顶、完成/未完成、已读/未读、归档/恢复和复制演示链接，置顶项在最近对话中优先展示；对话页提供已归档筛选，归档会话从最近对话隐藏但不删除原数据。运行提示使用实际执行 Bot 并区分排队、运行与等待接管，Bot 与机器仍由父组件按共享规则选择，界面不提供语音输入。Settings.uvue 独立声明外观缩略图、账户与演示数据设置行的样式，重置、失败场景与主题动作回传父组件；子组件不访问业务服务。Select 的底部面板使用实例 ID，避免缓存页面出现重复焦点目标。

Web 选择面板由 web/SheetTransition.vue 中的 Vue Transition 驱动 200ms 淡入及 24px 位移，关闭时完成退出动画再卸载。退出开始即设置 inert、移出可访问树并释放焦点约束，焦点立即返回触发按钮；路由变化关闭面板，异步挂载通过 watcher 清理避免关闭后新增监听器。减少动态效果时直接切换。此处的 DOM、焦点和 Transition 适配仅声明 Web 行为，平台范围见 [DCloud 内置组件兼容性](https://doc.dcloud.net.cn/uni-app-x/vue/built-in.html)。当前 HBuilderX 类型预检对该 Web 组件生成的 Transition 导入给出一条 runtime-core 未导出提示；实际 Web 编译与浏览器过渡检查通过，未屏蔽诊断或声明原生可用。

Chat.uvue 通过 props 呈现与后台相同的多轮对话、逐步回复、复制和编辑回草稿；任务上下文与审核使用可展开区域。Composer 在运行中保留草稿和停止操作，允许定向给人的留言，结束后继续同一对话；键盘处理属于当前输入组件，缓存页面不注册全局提交监听。文件选择由 web/ChatFileInput.vue 隔离浏览器 input，支持选择、拖入和文件粘贴；附件可移除，会话上下文居中弹层支持 Escape 和焦点恢复。附件限制、摘录和持久化由 [共享 mock](../../packages/demo/README.md#ai-对话与本地附件)拥有。这些 Web 文件、复制和滚动行为未声明原生 UTS 兼容。

任务详情将标题与状态放入固定页头，以对话为主体；Chat 使用共享只读消息投影，TaskActivity 按每轮任务拥有展开状态并呈现活动摘要与执行位置；所有完成回合保留折叠执行详情；有真实事件时间时显示耗时与完成时间，最新完成轮次显示填入草稿的后续建议，最近一次带成果的轮次可展开固定来源摘要，目标条位于输入区上方，计划、会话文件与演示插件使用全屏面板。TaskResult 通过 props 和事件展示各轮真实成果、版本、预览与审核，已被修订的版本保留预览并禁用审核。失败默认展开，其他状态默认收起；手动选择优先。新增组件保持独立样式与至少 44px 的操作区域，业务订阅和成果版本仍由现有模型拥有。

App 模块按任务父链根 ID 保存草稿、未发送附件与固定引用，页面重建和刷新后从独立本地键恢复对应会话输入；演示数据重置会清空这些输入。mobileConversationPanels 在移动端注册共享的示例面板数据，Workspace 订阅注册表并用 uni-app 页面组件呈现，桌面的 React 插件组件不会进入移动端。

会话详情隐藏全局底栏与工作区栏，固定页头、轻量目标条和紧凑输入区围绕正文布局。追问输入自动增高并限制最大高度，工具栏收敛为附件、环境、上下文和发送。目标详情与暂存/继续操作位于计划面板，普通问答不强制显示目标。

web/MarkdownBody.vue 与 MarkdownNodes.vue 使用共享 CommonMark/GFM AST 投影，支持嵌套列表、表格、引用、任务列表、围栏代码复制与安全绝对链接；代码、表格在局部横向滚动，HTML 作为文字显示，图片仅呈现替代文字。节点以源码位置保持 key，追加内容保留已有 DOM；当前每次解析完整正文，不声明桌面式增量解析或语法高亮。Chat 按共享 contents 顺序组合过程与正文，ConversationContent 呈现计划、成果、插件与重试，ConversationExtension 渲染受控数据，不加载桌面 React 组件或任意插件脚本。Web visualViewport 同时处理高度与可见区域偏移，跟随逻辑监听实际滚动回到末尾；真机软键盘仍需另行验证。

续聊编辑器保留单一外边界和 16px 输入字号；待发送附件单行横向滚动，不随数量堆叠工具区。web/ChatEditor.vue 直接管理原生文本域的 composition 事件、高度和焦点，避免 uni-app Web 事件转发遗漏；添加面板关闭后回到本实例的输入框，入口支持 Enter/Space 和关闭弹层后的焦点恢复；Select 暴露 show 供输入快捷键调用，组件不通过按钮中文名称互相查找。composition 生命周期与 keyCode 229 守卫通过共享 Web 键盘策略防止确认候选词时误发送。

DevelopmentCard、DevelopmentWorkspace 和 DevelopmentApp 独立渲染软件开发场景的决策卡、全屏工作区和可交互页面，使用同一 [共享规则](../../packages/demo/README.md#软件开发场景)。手机采用纵向设计画廊和页面总览，批注直接点选实际元素，底部保留阶段动作、开发成果下载及固定版本分享；版本切换沿用现有选择面板。未新增业务模型或桌面 React 组件依赖。

对话采用唯一输入框、顶部上下文入口与主动打开的统一成果容器。历史轮次定位及窄屏行为见 [演示范围](../../docs/demo.md#对话布局与历史定位)，当前验证范围见 [验证记录](../../docs/verification.md)。

## 工作空间导航

手机使用统一抽屉，无底部导航；新 customize 页面按 section 参数选择 Bot、连接器或运行环境；资源通过运行环境中的二级入口访问，旧列表和详情入口复用同一内容。查询参数变化由现有 Web 路由适配器观察，关闭抽屉恢复焦点；空间身份及数据边界见 [演示范围](../../docs/demo.md#工作空间导航)。

ConnectorDirectory 与 ConnectorPicker 使用独立 uni-app 组件呈现同一共享连接器语义，目录在详情与添加页切换时定位顶部，返回目录恢复列表位置；选择面板通过现有 Web 焦点适配器管理退出与恢复。范围见 [连接器与运行环境](../../docs/demo.md#连接器与运行环境)。

ConversationParticipants.uvue 以安全区底部面板显示参与者、协调职责和演示分工，TaskActivity.uvue 将分工与执行事件合并为一个折叠摘要。Chat 使用共享时间线展示人的消息和 Bot 轮次；旧 activity 页面接入同一对话外壳，不再提供独立讨论输入。发送和兼容规则由 [共享模型](../../packages/demo/README.md#统一会话与协作)拥有，参与者面板复用已有焦点约束与释放。

静态 Web 的页面导航直接写入标准 hash URL，与 observeWebRoute 使用同一查询编码规则；不再交给 uni.reLaunch 二次序列化。原生路由不在此适配范围，Web 的跨页、同页查询、刷新与前进后退由现有浏览器验收验证。

## 对话前端组合

components/Workspace.uvue 保留页面路由、唯一模型订阅、导航抽屉与全局操作；components/conversation/ConversationPage.uvue 仅组合消息和执行提示，ConversationContext.uvue 展示上下文，components/artifacts/ArtifactWorkspace.uvue 组合版本操作与成果内容。消息、输入、执行活动和轮次导航归 conversation，成果卡及开发预览归 artifacts；各自保持 uni-app x 组件和样式，不导入 React。

composables/useConversationController.ts 拥有会话投影、输入路由、草稿恢复及发送锁；useConversationContext.ts 拥有上下文选择、插入草稿和焦点约束；useArtifactPreview.ts 拥有主动打开、固定/生成版本选择及预览焦点约束。它们复用 App 的唯一 DemoModel 和原草稿 owner 与独立客户端草稿本地键，不建立后台服务；组件卸载释放监听，路由适配器继续关闭离开的成果预览。审核及开发能力由共享 artifacts/presentation.ts 计算，组件只保存展示与尚未提交的交互状态。页面布局由 Workspace 拥有；按钮与文字工具样式来自 web/workspace-controls.css，成果和上下文布局来自 web/workspace-overlay.css。相关组件显式导入，适配 HBuilderX 对 .uvue 样式的组件隔离，不依赖父组件样式穿透。

## 固定上下文与视图恢复

ReferenceList 使用原生按钮展示固定版本、选区与摘要；输入区支持移除，已发送消息支持回看；摘要通过独立按钮展开，查看来源会定位固定版本中的页面和元素，不依赖悬停提示。成果全屏中选择引用后关闭预览并聚焦唯一主输入，不清空草稿。useConversationController 使用共享提交快照、条件消费及失败恢复；缓存页面失活或会话变化后旧回调不导航当前页面。结构、持久化键及 mock 修改规则由[共享模块](../../packages/demo/README.md#固定引用与发送)拥有。

useArtifactPreview 按成果 ID 保存轻量 DevelopmentViewState；DevelopmentToolbar 是受控叶子视图，页面、模式、选区及未提交批注在关闭重开后恢复，刷新仍保持预览关闭。批注按元素保存，切换选区不清空；工具栏将页面切换收进显示选项，引用与批注直接显示，目标至少 44px，不依赖横向滑动。不复制桌面组件，不缓存所有历史页面实例。Web 短视口和按钮焦点验收不能代替原生 UTS 或真机软键盘验证。

## 关联内容阅读

成果仍由唯一全屏 ArtifactWorkspace 展示。关联内容选择器复用现有预览与上下文 owner；上下文覆盖成果时暂停下层焦点约束，返回后恢复原成果。显式阅读标记按对象与模式保存内存滚动位置，正文滚动仍由原控制器拥有。ContentBoundary 隔离阅读组件异常，可重新挂载或将错误加入待发送修改。Web DocumentPreview 支持符合共享校验规则的精确文本选区与实际 Markdown 段落引用，固定版本来源回看可定位原段；ContentDiff 使用共享的有界差异数据，切换版本或查看来源恢复正文。useArtifactPreview 先通过 Escape 结束局部选区/批注模式，再退出全屏，保留未提交草稿。

ReferenceList 在唯一主输入区编辑逐处修改要求，复用引用快照和失败恢复；空正文也可发送非空修改要求。长用户消息可展开折叠，开发设计方向统一在画廊选择。Composer 和历史消息的附件名称均可打开阅读层；Web ImagePreview 只读取本标签页的原始 File，关闭或替换时撤销对象 URL；CSV DataPreview 使用附件的有界摘录显示数据表或数值图。刷新后原图不可用时显示重选说明，不持久化图片内容。DevelopmentHome 独立拥有应用内容与方向样式，网站、笔记和亲子应用共享外壳，内容结构各自呈现。


Chat 组合独立 ConversationOutline、阅读控制器与轮次导航；ConversationTurn 只渲染已有任务或人工消息并向上传递意图。明确分工的连续 Bot 贡献使用共享分组投影，定位折叠记录由原控制器展开。上下文文件与输入、历史附件共用 AttachmentReader；来源定位和用于下一轮先退出全屏阅读，避免焦点落入被遮挡输入区。共享 trapDialog 只允许最上层面板处理键盘退出。

ConversationOutline 复用共享浏览器目录适配器限制展开高度及处理退出，正文仍由原控制器滚动。ArtifactSources 默认只展示关联数量，展开后提供固定来源跳转；文档与上下文使用独立标题层级，段落操作由点选或键盘聚焦触发。上述 DOM 行为仅作为当前 Web 适配，不声明原生支持。

连接器异常时本轮 chip 标注“连接异常”，发送按钮禁用并提示重新连接或移除；重连后保留草稿和本轮选择并恢复发送。

对话内移动 TaskResult 保留整卡打开预览，并在右侧提供 44px 复制与 Markdown 下载按钮，操作通过隐藏 live region 反馈。

快速通过成果后仅在焦点丢失时聚焦预览层，用户已移动焦点则不抢占。

Web 软键盘通过 visualViewport 收缩宿主高度，并在键盘打开时隐藏输入工具栏左侧工具、将发送键保持右对齐；关闭键盘后恢复完整工具栏。

手机 toast 同样 4 秒后自动清除，路由切换仍会立即清除。

打开任务页自动标记已读；手动标记未读在当前会话保持，重新进入时再清除。

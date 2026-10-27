---
kind: reference
status: implemented
---
# 共享 mock 业务模型

model.ts 是两端唯一业务实现，experience.ts 提供跨端动作类型、待处理计数和只读文件样例，i18n.ts 拥有类型化简体中文文案。后台由 Cordis 提供服务，移动 App 持有相同模型；UI store 只保存选择、草稿、搜索和面板状态。icons.ts 是统一 SVG 路径的唯一来源，保留业务 IconName，桌面内联渲染，手机生成深浅主题与语义颜色资源；Team Harness 标识独立维护。常规图标采用 Lucide（ISC）；项目符号从参考 SVG 按 18→24 坐标归一化，源路径、SHA-256 与私有演示许可记录在 visual/asset-sources.json，不声明其公开再分发权。visual/design.json 拥有系统 UI 字体栈、Manus 灰阶主题和动画规格，visual.css 由 scripts/build_visual_assets.mjs 生成；首页起步示例由 assistant-home.ts 共享，home-art.ts 保留固定版本参考插画适配；客户端副本不可手改。typing.ts 管理本地 lottie-web 三点加载播放器。web-ui.ts 隔离 Web 视口、焦点与缓存路由适配，不表示这些 DOM 能力已通过原生 UTS 验证。

artifacts/presentation.ts 为双端成果库提供文档摘要投影，完整预览与版本数据不受封面影响。conversation/presentation.ts 将已完成过程命名为“执行详情”，客户端分别呈现完成状态与执行耗时。

浅色表面保留现有页面底色；`hover`、`pressed` 和 `control-border` 区分轻量控件的交互层，`surface` 用于白色浮层，`menu-shadow`、`dialog-shadow` 与 `dialog-mask` 统一两端悬浮层的层次；深色使用同名语义，不复用浅色透明黑值。

## 操作和状态

DemoModel 提供异步 create、converse、answerQuestion、queue、removeQueued、sendQueuedNow、stop、retry、followup、approve、bot、machine、connectionFailure、addConnection、prepareRuntime、control、feedback、revise、deploy、message、share、revoke、theme、reset。输入非空且最长 2000 字符；创建任务要求 Bot 已启用、机器已连接且存在匹配并已准备的运行时。相同内容、Bot 与机器的活跃任务重复创建返回同一身份。会话模式 auto／agent／chat 只影响本地 mock 的任务规划和成果生成；运行中的 Bot 请求写入可选的 queuedTurns，当前任务终止后按顺序转为 followup，立即发送会停止当前任务，并以会话最新轮次和最近可用成果继续；原子消费继续校验队列身份、会话和输入。自动发送失败会持久暂停该会话的队列，其他会话继续执行；恢复执行条件后可显式重发。排队与普通发送使用同一协调者路由，并在入队前展开引用中的修改要求和校验总长度。队列 prompt 保存实际执行文本，可选 draft 保存可编辑的原输入，编辑回草稿不会重复展开引用请求；旧项缺少 draft 时按原 prompt 恢复。

正常轮次按时间戳约 8 秒完成，也可失败或停止；仅明确要求审核的成果进入审核队列，旧成果的已审核记录继续保留；软件开发阶段完成显示已准备好。首次失败场景确定在中间步骤失败，重试递增 attempt 后成功。结果按 task/attempt 固定身份去重，审核不修改已创建的分享快照。历史讨论通过 taskId 保留关联；主输入框的 @Bot 进入同一 mock 回复流程，不触发真实 Agent 调用。

批注绑定 artifactId 和受控位置；revise 批量提交并返回唯一修订任务，完成后关联上一成果、生成递增版本、处理对应反馈。预览变化来自本地确定性样例，不执行输入代码。旧版内容和已生成分享快照保持不变，审核限定当前成果，已被修订的版本不再进入待处理列表。

runtimes 是“机器 + Agent 工具”的唯一运行时集合，机器连接与工具准备状态分别保存；runtimeFor、executionBlock 和 preferredMachine 统一拥有匹配和选择规则，UI 与业务操作共用。添加连接按主机和目录复用 Machine，同款工具不重复创建 Runtime；增加另一款工具复用该机器。输入只接受演示元数据，不执行安装或连接命令。任务保存 runtimeId，旧 schema 1 数据根据原机器与 Bot 提供方推导已有种子运行时，不重置原任务。

机器 connected 与任务 status 分别保存。连接失败不取消任务；control 请求记录暂停时间，接管后交还时扣除暂停时长，防止在人工处理期间提前完成。创建和重试要求机器连接且未被接管。

ConversationWork.todos 由 toggleTodo 本地切换 active/donesetConversationDone 完成会话时将 goal 置为 complete 并把全部 todos 置为 done，恢复时重新激活 goal 但保留 todos；，计划对象作为最新轮次的内联内容投影；Task 可追加 reaction（up/down）并由 reactTask 本地切换；纯对话到 Agent 的转移只准备带回复摘要的草稿并切换 UI 模式，不创建隐藏任务。会话记录可追加 pinned、favorite、archived、done、unread 和 title；renameConversation、pinConversation、favoriteConversation、archiveConversation、setConversationDone、setConversationUnread 只修改当前工作空间的会话元数据，不改变任务、草稿、成果或分享；归档会话从最近列表隐藏，可在对话页已归档筛选恢复。AppConnection 可追加 status（connected/error）与 lastError；connectorFailure 和 reconnectAppConnection 只改变本地连接状态，不删除选择或历史。业务键为 team-harness.demo.v1，包含 schema 与 revision；旧 schema 1 数据缺少本次新增字段时按默认值补齐，不清空任务和分享。浏览器 localStorage 是当前演示数据权威；同源 storage 事件同步标签页。每个客户端 App 持有一个模型，页面只管理自己的订阅，切页不中断业务调度；刷新根据时间戳恢复，所有页面关闭后没有后台任务执行进程。模型本身支持可控时钟及禁用自动定时器，供确定性测试使用。

openShare 只在源浏览器本地增加 views 与 lastOpenedAt，访客读取 portable snapshot 不持久化源分享；分享携带校验过的纯数据快照，渲染不会执行输入代码；接收浏览器没有源浏览器数据库。撤销仅影响创建它的本地数据，不提供跨设备撤销、到期或身份授权。任务成果下载为实际 Markdown 文件，临时对象 URL 在下载后释放。

## 软件开发场景

development.ts 拥有软件创建意图识别、可选阶段、设计方向、受控页面和元素批注的纯数据规则；model.ts 唯一执行阶段选择、续聊、修订与持久化。普通对话不强制进入该场景。创建软件时可从范围说明、设计探索、交互原型或直接开发进入；设计方向确认后延续到原型及开发预览。先前阶段已完成不等于整体目标完成，只有开发预览交付才完成本地目标；继续修订会重新激活目标。

Task 与 Artifact 的可选 development 字段保存阶段、应用名、方向和文字变化。缺少该字段的现有成果继续由原有渲染器展示，没有复制到另一套存储。初始样例按用途选用亲子、官网或灵感内容，均由本地规则映射，不宣称模型生成实际应用。三个方向与三个页面为受控交互样例；页面内浏览、选择与最近记录只存在于该预览实例，重开版本会重置这些临时操作。

运行中沿父链保留最近可用成果，开发中的页面与可交付版本分别提示；停止或失败不替换旧成果，可重试或直接续聊；续聊沿用尚未交付的修改及批注关联，已有后续消息的旧轮次不可重试，以免并行生成冲突版本。artifactVersions 拥有两端版本家族查询，历史版本可以返回最新版本。批注 anchor 同时校验 page 和 element，保存时绑定 artifactId；修订复制既有方向与变化，只更新新版本。旧成果及已创建分享保持内容快照，不能通过输入任意脚本执行。开发后的普通问题保留预览且不创建成果，随后明确修改仍延续当前软件上下文。

## 对话与成果模块边界

model.ts 拥有持久化、业务动作和模拟调度，依赖 attachments.ts 的附件约束、conversation/queries.ts 的会话查询、mock/replies.ts 的确定性回复及 artifacts/queries.ts 的版本关系；这些模块只通过 type import 引用模型类型，不反向导入模型运行时。浏览器 File 读取单独归 browser/files.ts，消息与活动展示投影归 conversation/presentation.ts，模型不依赖这两层。原 chat.ts 的使用方已经迁移，不保留第二套实现。model.ts 继续导出原有版本查询 API，实际实现只有 artifacts/queries.ts 一份。

artifacts/presentation.ts 为双端提供成果审核能力及开发工作区投影：生成状态、固定版本、可继续阶段、可批注与已提交反馈。React 和 uni-app x 只拥有当前视图、设备、批注草稿与各自焦点生命周期。该投影不新增业务状态或存储字段。scripts/test_artifact_views.ts 覆盖生成与固定版本、历史成果、审核及失败修订；test_model.mjs 还检查实际打包后的模型依赖图，阻止运行时循环及浏览器/消息展示依赖回流。

## AI 对话与本地附件

conversation/presentation.ts 的 presentConversation 从任务父链与同会话的 Message 只读投影统一时间线、逐步回复，以及每轮有稳定 ID、schema 和来源的 contents：collaboration、activity、text、artifact、plugin、retry；旧轮成果保留，计划归属上下文面板，重试仅属于当前轮。taskActivity 只呈现本轮实际发生的创建、运行、接管、停止、失败与完成事件，不把调度器内部四个时间刻度伪装成计划；产生成果的完成回合保留紧凑执行摘要和耗时，presentChatTurn 同时给出该回合的固定来源与记录提供的后续建议，客户端仅展示最近成果回合的来源，建议只供填入草稿。model.ts 的 conversationWork 保存可选目标、计划修订版和待办：演示规则根据较复杂请求生成，简单问答不生成目标、计划或成果卡片；后续同一链的请求可修订计划，成果完成后对应待办完成。目标可暂存与继续；这只改变目标展示状态，不暂停底层演示调度。双端读取同一份本地状态，旧 schema 1 数据缺少该字段时为预置对话补上示例目标，其余会话保持无计划，不重置原任务和成果。每轮用户消息仍为 Task.prompt，后续消息通过 parentTaskId 接续前文；Task.answer 由同一 mock 定时器逐步显示，停止和失败保留当前内容，重试清空后重新生成。文本附件摘录与元数据留在当前浏览器，文件面板聚合会话附件；插件面板是前端演示视图，通过 reference 意图把固定成果引用及建议加入输入框，用户决定是否发送。这里没有真实模型、插件运行时或 DSH Backend Session，也不表示模型执行了输入指令。

附件最多 5 个、单个 20 MB，支持 TXT、Markdown、CSV、JSON、日志、图片和 PDF；文本最多读入 4000 字，图片和 PDF 只保存名称、大小和类型，不识别内容。附件信息及文本摘录与对应 Task 在当前浏览器保存，原始文件、图片字节和对象 URL 不进入持久化。browser/files.ts 的 readChatFilesPartial 逐文件读取与校验，保留有效文件并返回每个失败文件的名称、原因和原始 File 句柄；readChatFiles 仍为严格整批接口，供模型边界测试使用。重复文件去重，未发送附件属于 UI 草稿。正文不执行原始 HTML 或脚本，安全 HTTP(S)/mailto 绝对链接可由用户打开。桌面对话使用 react-markdown 的 CommonMark/GFM 与数学渲染，并通过公开 DSH CodeBlock 保留代码高亮、复制和列宽；文档预览继续使用 DSH MarkdownText。移动 Web 使用 markdown.ts 的 CommonMark/GFM 纯数据树，引用链接收集嵌套定义并采用首个同名定义；对话中的远程图片仅显示替代文字，附件沿现有预览入口打开。两端复用相同读取、校验和回复规则；浏览器复制适配在 web-ui.ts，兼容局域网 HTTP 的本地选择复制，并在不可用时提供明确提示。

conversationKey 将同一任务父链映射到稳定的草稿作用域，未开始的对话使用 `new`；草稿与未发送附件由客户端各自保存，切换会话时不带入另一会话，重置演示数据时清空。conversation-panels.ts 定义平台无关的对话贡献数据及可撤销注册表，surfaces 指定 inline/panel，actions 仅允许携带固定资源的 reference 意图；每个 resolver 抛错时返回 notice，其他贡献仍可呈现。注册表统一拥有 resolve 与失败诊断；失败按插件与轮次保留在所属注册表的内存中，不受其他注册表的解析或卸载影响，可由 getFailure(pluginId, taskId) 取得原始原因；控制台只记录错误码及插件/轮次 ID，同一持续失败不重复刷屏。异常正文不进入展示、持久化或控制台；对应轮次恢复或贡献卸载后清理诊断。示例审阅贡献只生成展示文字、固定资源引用和可插入的草稿建议，不运行插件动作。桌面 Cordis 插件注册该贡献，移动端在 App 作用域注册同一贡献并各自渲染。

## 消息内回答与工具工作区

Task.question 是 schema 1 的可选记录，包含稳定问题身份、单选或多选选项、可选自由文本及已提交答案。当前 mock 仅在请求明确包含“先确认”“先询问”或“让我选择”时生成提问；包含“多选”或“自由回答”可体验对应样例。等待回答时调度器不推进、不生成成果，刷新保留等待；answerQuestion 校验选项和最长 1000 字的文本，相同回答重放不重复恢复，不同回答、旧身份及已停止问题被拒绝。提交后记录 executionStartedAt 恢复执行，不改变原始消息时间；机器接管与问题等待独立，停止终止提问，重试创建新身份。

conversation/tool-detail.ts 只在当前会话的实际 workTrace 中按 taskId、attempt 与 itemId 解析工具记录（含已保存的历史尝试），详情显示单条工具的状态、本轮关联材料与成果；不存在的输出不会生成模拟终端日志。conversationResources 聚合会话上传材料与成果版本家族，客户端复用原附件阅读器和固定版本引用，搜索与分类只改变视图。conversationActionOptions 拥有顶栏和侧栏共用的动作定义，操作限定目标会话，不改变当前草稿。已完成协作贡献默认收拢；待选择、待审核、运行或失败贡献仍默认可见，技术记录按需展开。

资源页签由 conversation/workspace-resources.ts 提供固定身份与开关顺序；客户端只保存打开的阅读器历史，现有 preview/context 选择仍是唯一当前视图。相同成果版本复用页签，不同版本独立；工具页签在当前会话内复用，通过上一条、下一条和返回最新记录查看已保存步骤。followLatest 只跟随新的可见记录，不恢复或重新运行任务；刷新恢复沿用原有视图规则，不持久化打开页签。工具滚动位置按任务、尝试与步骤隔离，成果按固定版本隔离。

ToolOutput.browser 可带 query、url 和至多 50 条保存的搜索结果，链接只接受无凭据的 http/https URL；file 写入记录可带 before，通过修改前/后阅读实际保存内容。缺少记录时不推造网页、搜索内容或文件差异。双端复用同一记录导航、资源身份与 Web 键盘处理，移动原生端未验证。

## 固定引用与发送

conversation/context.ts 拥有 ContextReference、view/reference/submit 意图和来源校验。引用携带 schema、会话、来源轮次及内容 ID、固定版本与有界摘要。成果引用继续携带成果 ID 与可选页面元素锚点（旧数据缺省 kind 仍表示成果）；kind=message 保存 user/assistant、attempt 与规范纯文本的 UTF-16 范围。消息摘要必须与该尝试原文精确一致，运行中的助手回答不可冻结；单条摘要最多 600 字、一次最多 8 项。不保存组件、任意 props 或执行函数。提交时重新验证对象存在、实际产出轮次、版本、锚点和会话归属；插件建议引用实际成果内容，不将自由插件 ID 视为已存在的来源；失效或只读目标修改失败，不改投最新版本。Task、Message、Artifact 的 references 为可选字段，旧数据保持可读；分享冻结已发送引用及其摘要，不复制整个来源资源。独立分享缺少原对话时只读展示摘要，不能执行引用动作。

引用可选 request 保存最多 1000 字的逐处修改要求；它复用原引用数组，不建立第二套提交队列。主输入区可编辑、移除并发送这些要求，正文可以为空；发送前编译为可重建的提示，总长度仍受 2000 字限制。一次修改针对同一固定成果的多处元素，不能混合修改多个成果或将过期引用自动迁移到最新版。已保存批注由用户主动加入输入区；加入并不等于提交或处理完批注。

当前 mock 用确定性规则区分引用问答和修改：带引用的解释、讨论只生成回复；明确修改绑定一个成果，支持开发元素修改并创建 previousArtifactId 版本链。历史成果可查看和讨论，过期或已通过版本的修改被拒绝。没有真实模型意图识别或跨服务并发保证。

添加内容来源只从现有 conversationList/recentConversations 与 visibleArtifacts 投影选择；任务来源复用 continueFromHistory；同会话成果生成 fixedArtifactReference，其他会话成果由 addArtifactSource 导入带标题和版本的 Markdown 摘要附件，最多 4000 字，沿用上传附件的数量、大小及持久化边界，不改写来源成果。跨会话历史中的引用转成可读文字，不携带旧作用域操作。browser/chat-editor.ts 拥有双端 Web 共用的 Tiptap/ProseMirror 编辑器，使用 Markdown 扩展统一解析和序列化，事务过滤校验 2000 字上限；React/Vue 包装只负责生命周期、焦点和事件。格式工具条随真实非空选区浮动出现，快捷键直接操作结构化选区；定位跟随滚动与可视窗口，卸载释放 DOM、监听和待处理帧，手机按钮保持 44px。链接在原生模态对话框中编辑；原生输入法组合期间不提交。普通批注与逐处修改要求仍为纯文本字段。composer-suggestion.ts 通过 ProseMirror 事务映射记录建议插入范围，再次选择同一建议只选中其原插入位置，命中范围的编辑使该身份失效。browser/composers.ts 拥有草稿快照、引用加入、条件消费、失败恢复、新任务分支草稿和读取校验；forkComposer 将截至选中轮次的全部 Task/attempt 与人工消息身份保存为独立 BranchContext，原轮次记录拥有完整回答、附件和固定成果；不截断历史、不占用 2000 字的新指令预算、不覆盖已有新任务草稿。conversation/branch.ts 在提交时核对顺序、作用域、来源存在及终态，断链明确失败；仅新任务允许 branch，发送成功后按快照条件消费，失败保留。当前 mock 回答可回读继承目标；真实原生 Session fork 仍待 Backend 接入。提交成功仅移除仍与提交一致的文字、附件、引用；后续新编辑保留。失败快照与新草稿并存，恢复合并时超出输入或附件上限会报错并保留两份内容。手机缓存页面重新激活时从所属草稿 owner 回读，避免在其他页面发起分支后显示旧输入。双端沿各自原 UI owner 保存会话草稿，分别持久化到 team-harness.composers.desktop.v1 和 team-harness.composers.mobile.v1；这些键只存文本、附件元数据/有界摘录、连接器 ID、引用与分支身份，不存原始文件或预览展开状态。存储失败提示用户保留输入，重置清除草稿。artifacts/view-state.ts 只定义按固定成果保存的页面、模式、设备、选区和按元素隔离的未提交批注等轻量状态；切换选区保留各自草稿，异步保存仅消费对应元素且内容仍相同的草稿。显式查看来源切回实际页面，由 browser/artifact-focus.ts 在挂载后滚动并短暂高亮原元素；调用端在来源或组件变化时释放定位资源。当前只在客户端内存恢复，不持久化活页面或 iframe。

conversation/search.ts 对全部已保存的用户/助手正文、人工留言及历史尝试建立规范纯文本匹配，返回原始 UTF-16 范围；不搜索工具输出或隐藏推理。browser/conversation-tools.ts 由双端挂载到专属 DOM 容器，拥有查找、上一/下一处、精确高亮与消息选段入口；范围限于当前已加载快照，历史窗口由现有 followChatTranscript 按需挂载。滚动、阅读书签和退出查找后的恢复仍只有 web-ui.ts 一个 owner；命中按实际文本范围滚入可见区域，查询变更、清空、无匹配、退出或卸载会取消待处理定位，避免旧异步结果覆盖当前查找。全局搜索和来源跳转携带准确的消息/attempt/范围，缺失来源明确提示。选段最多 600 字，只在同一正文内定位；重复或格式内容无法无歧义映射时不创建引用。消息正文显式启用文字选择，覆盖移动 Web 的全局禁选；引用按钮挂到所属主题容器，避免手机深色主题失去颜色变量。监听、悬浮按钮和高亮在卸载时释放；缓存页或同作用域消息链更新后重放待定位请求，只有成功定位到可见目标后才消费；会话目录从自身样式消费查找栏高度，避免移动 scoped 样式覆盖偏移。

conversation/attempts.ts 在重试前冻结旧 attempt 的状态、事件、完整回答块、公开过程及成果 ID，新尝试保持原轮次身份并独立结算。旧存储不带 attemptHistory 时按空历史读取；新历史经过相同的回答/过程/事件校验，关联成果必须由该轮次产出。双端显示可展开历史，明确“重新执行本轮”，不声明断点恢复；草稿保留。队列动作明确为“停止当前执行并发送”，不表示向当前执行注入指令。长交付的 completion 投影链接实际成果与 previousArtifactId 版本变化，标明静态演示验证边界；普通问答保持轻量，建议仍由真实保存的 suggestion.commands 提供。目录版本 6 仅替换完整项目最后一轮逐项完全匹配的旧默认建议，保留用户修改及其他历史内容。

scripts/test_conversation_tools.ts 与 conversation-tools 浏览器专项覆盖完整分支身份、历史尝试、消息引用、字面匹配及双端实际入口；不会调用真实 Agent、外部 fork/steer/resume 服务。

scripts/test_context.ts 覆盖引用校验、固定版本修改、重复请求、旧版与跨会话拒绝、读取和分享、内容顺序、草稿条件消费及失败合并；scripts/verify_context.py 通过现有浏览器入口验证双端实际操作。模型运行时不导入 browser/composers 或展示投影。

## 边界与检查

参考资源保留 `home-art.ts` 的分层插画和 Manus 推广卡素材，当前统一助手首页以目标输入与共享起步示例组织；构建校验每个参考资源的 SHA-256 并复制到双端静态产物。设计变量维护编辑器静态/聚焦边框、柔和阴影和菜单阴影。

远程机器、Agent、应用、存储、队列和发布全部模拟；不需要真实凭据、API Key、网络业务接口或其他进程。没有多用户数据库、锁或事务，当前重复处理不构成生产并发证明。

```sh
node scripts/test_model.mjs
```

在项目根目录执行，测试使用本项目后台工具链中的 esbuild，不安装测试服务。前端行为另由 scripts/verify_demo.py 验证，范围见 [验证策略](../../docs/testing.md)。

## 成果与导航投影

`mock/work-trace.ts` 根据现有 Task 调度器的阶段生成成果任务的公开过程，不启动工具或第二套执行循环；`conversation/work-trace.ts` 统一投影逐组状态、正文与连续工具批次：阶段正文保持阅读顺序，已完成操作按真实类型计数并默认收起，当前或失败操作独立保留；双端只持有用户展开选择。完成且最终回答就绪时默认折叠；执行已结束却尚无最终答复时，末尾操作保持可见。主动展开的选择不被完成事件覆盖；等待、中断和失败保留最后活动，未完成的工具不会被标为成功。重试更换过程身份，并清除上一轮结构化回答、建议和结果门禁；旧 schema 1 可省略过程与结果类型。相关模型检查见 `scripts/test_work_trace.ts`，双端浏览器回归见 `scripts/verify_work_trace.py`。

Task.output 与 Artifact.kind 为可选的 document/website 标记，reviewRequired 为可选审核要求；未标记审核要求的历史成果不自动进入待审核。规划与成果判断独立，简单输入和分析讨论不因为回复完成而生成成果。共享读取器校验新增字段并保留旧数据，分享快照携带这些可选标记。turn-navigation.ts 提供纯文本轮次摘要和固定间距窗口计算；web-ui.ts 的 followChatTranscript 统一拥有尾部跟随、navigateToTurn、refresh、当前轮次通知与 dispose，不将阅读位置写入业务快照。

## 工作空间导航投影

`workspace-navigation.ts` 拥有完整页面集合、主导航、自定义栏目归属和只读会话列表投影。会话按根轮次聚合，最近分支作为默认入口，旧轮次引用保持有效；搜索投影包含会话标题及已保存消息的纯文本命中，不进入持久化快照。当前空间为单空间展示，不新增项目实体；schema 1 的可选协作字段采用追加读取兼容。

## 外部连接器

connectors.ts 拥有目录定义、展示投影、演示地址校验和有效选择计算；模型通过 appConnections 保存已添加连接，Task.connectors 冻结本轮名称与引用。旧 schema 1 缺少连接器字段时读取为空，不重置数据。输入框选择属于草稿作用域，发送时显式传入模型并参与重复请求判断；断开保留历史，自动续轮仅继承仍可用项。真实认证、凭据与外部调用均未接入，见 [演示范围](../../docs/demo.md#连接器与运行环境)。

## 统一会话与协作

collaboration.ts 拥有任务到会话的稳定归属、作者、参与者、收件人解析和演示分工；workspace-navigation.ts 复用该归属投影统一列表。旧根任务 ID 保持不变，conversations 只保存独立留言会话及覆盖默认推导的协调者配置；Task.conversationId 将执行关联到独立对话，Message 的可选 conversationId、authorRef、recipient 和 attachments 保存产品消息。旧 taskId 消息归入原链，未关联记录归入 workspace-discussion，不根据时间推断。审核提交已同时生成 Task.prompt 的记录仍保存源消息，时间线避免重复展示。原生 Backend 历史不复制到产品存储。

DemoModel.converse 是两端主输入框的发送入口；开头的精确提及决定收件人，普通文本交给对话协调者。人的消息不创建 Task，Bot 的消息复用 create/followup；未知或停用的响应者报错。composer.ts 统一两端的响应提示、运行位置、阻塞和忙碌状态；其 composerActivity 从当前快照与任务只读投影输入框上沿状态，独立于草稿收件人，并与正文共用 answerFor 的旧答复补全和交付判定。等待接管时定位原机器，其余状态查看对应轮次记录；普通问答仅在接管或待回答时显示恢复状态，正常运行与完成不虚构执行卡。定向给人的留言可以在 Bot 运行时发送。协调者只影响后续默认路由，不修改历史 Task。显式协作请求的 Task.delegations 保存演示分工，展示状态由该 Task 推导，没有真实子智能体执行或成员消息投递。

## 展示对话样例

`showcase-catalog.ts` 拥有任务类别、展示能力与5条默认长会话的发现元数据；`showcase.ts` 只装配目录，`showcases/knowledge.ts`、`business.ts`、`release.ts`、`login.ts` 分别拥有四条连贯案例，`showcases/complete-project.ts` 保留32条任务记录的开发案例。共同使用 `showcase-types.ts` 和 `showcases/assemble.ts`；装配器统一生成任务、固定来源、独立成果版本、依赖与按轮次定位的人类留言，不维护第二套执行状态机。`workspace-navigation.ts` 将元数据投影到会话列表，`filterConversations` 统一组合搜索、类别与展示能力；用户历史未可靠分类时保留“未分类”。

DemoModel 按稳定 `example-*` 根ID增补缺失案例，目录版本为5；旧 `showcaseInitialized` 继续兼容，明确空数据不填充。普通重置显示5条会话、102条任务记录，重开不追加、不改写。`seed.ts` 拥有基础配置与早期兼容记录，model.ts 继续导出 `seed()`；隔离测试可用构造器第四参数false禁用历史。

`showcase-legacy.ts` 仅保存v2/v3目录以识别旧预置记录和验证升级，不参与新默认目录。`showcase-visibility.ts` 比较旧会话的任务、成果、工作记录、消息、批注和分享；仅统一夹具时钟偏移，不忽略正文、关系、未知字段或用户操作。完全相同的退役预置（含早期基础样例）退出发现列表、默认成果库和待处理；不会删除落盘记录、重组原链或阻断旧地址。比较结果按只读快照缓存，实际续聊或编辑后重新计算。v1等无法证明未修改的记录保守保留；只有未来明确结束相应schema 1历史支持时才能移除该兼容目录。

`browser/showcase-drafts.ts` 读取同源双端草稿键，保护有文字、附件、引用、连接器选择或失败快照的旧会话；无法读取时保守保留旧会话，草稿owner继续报告读取错误。草稿不进入业务模型，也不被目录升级改写。发现过滤只控制入口，直接成果、旧轮次、版本、批注和固定分享仍读取原对象。`workspace-navigation.ts` 的 `recentConversations` 单独过滤退役演示：桌面侧栏和手机抽屉只保留现行5条长演示及用户新建会话；有草稿或续聊的旧演示仍可从完整历史查找，但不会恢复为最近入口。

## 内容阅读与局部引用

artifacts/content.ts 拥有 Markdown 段落范围、600 字符范围校验与最多每侧 400 行的实际版本差异计算；比较只跟随 previousArtifactId。conversation/context.ts 的既有 schema 1 引用支持可选文档 range 或开发配置 codeRange（均与元素 anchor 互斥），提交时验证固定来源原文与摘要一致；旧引用与分享保持可读。browser/composers.ts 固定提交快照同时复制范围。差异删除行引用前一版，新增与未变行引用当前固定版；开发配置是本地配置文本，不表示真实仓库 Git diff。

browser/document-selection.ts 只接受同段内能唯一匹配源文的非空选区，最多 600 字；跨段、格式化后不能连续匹配原文或重复文本时提示改用段落引用，不猜测位置。browser/resource-scroll.ts 仅记录显式标记的关联阅读区域，按内容与模式在当前客户端内存恢复，显式来源定位优先；消息正文继续由已有滚动控制器拥有。关联内容列表复用 conversation/queries.ts，只列当前会话分支的成果版本链头与实际可用上下文，不把旧版本重复列成新对象。

conversation/data-view.ts 解析第一个 CSV 附件摘录，保留引号内逗号/换行，拒绝未闭合引号或不齐的列，展示最多 20 行、5 列并标明截取；第二列为非负有限数值时提供柱状图与不可变排序。数据展示作为关联对象投影到已完成轮次，双端组件只消费纯数据。

browser/image-files.ts 只在当前标签页有界保存最多五个原始图片 File，未将字节、对象 URL 或浏览器权限写入业务存储、草稿和分享。预览组件创建并释放各自 URL；刷新或释放页面后保留附件元数据和可见重选说明。

### 完整项目案例

`showcases/complete-project.ts` 通过 `showcase-types.ts` 的同一fixture契约组织含32条任务记录的亲子应用项目；旧预置数据按上述兼容规则保留。`Task.initiator` 标明Bot发起者，`dependsOn` 引用同会话任务并在读取时校验无环；依赖不复用 `parentTaskId` 的会话追问语义，状态仍由Task拥有。`milestone` 保存阶段标题、摘要与当时计划，当前 `ConversationWork` 保持最新投影；双端阶段入口和依赖按钮交由既有正文滚动控制器定位。

fixture的 `deliverable.key` 只在生成时区分成果版本族；落盘继续使用既有 `previousArtifactId`，不新增运行时成果实体。需求、原型、应用及报告互不串链；来源引用保留固定成果及版本。跨成果的阶段选择通过来源引用识别，已采用的历史决策不重复提供推进操作。

`DevelopmentTurn.familyRelease` 是可选的固定预览行为版本：1保留旧版记录覆盖问题，2修复累积，3加入跳过及回顾；缺失字段沿用既有行为。`artifacts/family-game.ts` 统一双端结果计算，轮次记录只属于已有预览UI状态；本地与便携分享读取均校验新增字段。交付说明之后继续开发时优先定位最近应用，纯文档会话仍保留原成果回退。

### 长历史展示与恢复关系

`conversation/presentation.ts`拥有按内容显示过程、分类导航、纯文本摘要、章节及明确依赖的协作结果投影；用户发起轮次与人工留言、Bot贡献分开计数，但每项均保留原锚点。`recoveryOf`是可选的祖先任务引用；读取校验拒绝跨会话、后代或不存在的目标，待处理只隐藏被明确后续接替的失败，不按最后一轮或共有依赖猜测接替。目录版本5只补齐已知登录样例中需求文字仍匹配的关系，旧数据缺省保持独立失败。

浏览器草稿的`continueFromHistory`在既有草稿后加入有来源提示的需求，合并附件及固定引用并校验限额；不会重放旧选区的修改要求或覆盖已有输入。`artifacts/content.ts`的`diffRows`只控制可见上下文，保留原始新旧行号。成果来源定位经`web-ui.ts`交给原正文控制器，监听随其释放。


长历史的 `conversationEntries` 只折叠同一用户请求中、由明确分工和依赖关联的连续 Bot 贡献；人工留言和阶段标题保持独立，失败、运行、待审核、待选设计及最新贡献保持展开。被折叠内容保留稳定锚点，正文控制器跳转时先展开所属分组，再执行定位，不创建第二套消息或导航状态。

`artifactSources` 从成果快照的有效固定引用投影交付来源，旧成果缺少引用快照时读取生成任务，核对实际成果、版本及会话，不从标题或文档文字推测链接。客户端的来源返回栈仅保存当前阅读链，返回后复用原阅读位置，关闭预览清空。`conversationFileOrigin` 定位当前分支实际保存附件的消息；`addStoredAttachment` 复用既有附件限额，保留文本与引用草稿。文件原图与摘录的可用边界保持不变。

`browser/scrollport.ts` 统一识别正文与目录实际使用的 Web 滚动祖先；`browser/conversation-outline.ts` 仅拥有展开列表的尺寸、列表内部定位、外部关闭及 Escape 焦点恢复，调用方负责卸载。它不改变正文跟随与历史定位的权威。

`conversation/text-stream.ts` 只拥有正文显示进度，传输正文与业务状态继续由模型拥有；活动内容按帧追赶，终止后补齐尾部，历史与减少动态效果即时显示，重试按 attempt 隔离并保护 UTF-16 字符边界。`conversation/markdown-stream.ts` 提供稳定顶层块和保守的流式尾部补全，复制与导出仍读取原文；`conversation/delivery.ts` 集中判断运行结束与最终回答，两者同时满足且展示补尾完成后默认收束过程。`browser/process-motion.ts` 以 Motion 管理过程高度与透明度，动画期间与阅读控制器协调跟随，显式上滑或展开选择优先，观察器和动画随组件释放。`browser/chat-motion.ts` 仅观察新增 Web 内容并管理入场动画的释放，`visual/visual.css` 拥有对话等待、流式末端、工具忙碌及折叠节奏；已有历史不重播，减少动态偏好即时取消动画。`taskActivity` 投影统一进展标题，`workspace-navigation` 统一精简入口；这些展示适配不拥有执行状态。

`capabilities.ts` 拥有能力分类、汇总、成员配置校验、环境状态投影与明确应用名称的本地建议；UI 会话缓存不写回业务快照。`configureBot` 只保存角色、职责和兼容的默认环境，失败不写入，历史执行记录保持原样。运行时缺失的持久化读取继续使用既有错误语义。

依赖分发缺失的许可文件及固定版本来源见 [本地许可副本](licenses/README.md)。

settings.ts 统一双端设置的栏目分组、图标、能力入口和可检索的具体选项；不持有业务或 UI store。browser/settings-navigation.ts 仅实现 Web 的设置项定位与同根子页过渡，前进／返回使用 8px、250ms 位移，减少动态时跳过，取消与卸载由调用端清理。能力草稿和返回位置继续由 CapabilitySession 保存。

## 历史窗口与阅读恢复

`conversation/history.ts` 将完整时间线投影为最多 60 个顶层条目的本地历史窗口；协作分组作为原子条目，成员定位落到所属窗口。初始展示最近内容，用户通过“加载更早的消息 / 加载后续消息”每次移动 20 个条目；完整目录和轮次摘要保持可用。当前 mock 仍持有全部数据，此机制限制正文挂载量，不代表远程历史 API 或动态高度虚拟列表。

`web-ui.ts` 的既有滚动控制器独占跟随、窗口提交、锚点恢复与来源定位。目录或固定成果来源指向未挂载轮次时，先等待 React 提交或 Vue nextTick，再展开协作容器并滚动。窗口变更保留可见轮次的偏移，历史重挂载不重播入场动画；阅读历史期间新轮次保持当前窗口，回到最新后重新加载尾部并跟随。返回同一消息链恢复最近阅读窗口和偏移；刷新、重置清除，最多缓存 100 个消息链位置。

`conversation/disclosure.ts` 在内存中按轮次与 attempt 的 delivery key 保留手动过程、步骤分组选择，最多 1000 个记录；被窗口卸载后重挂恢复，刷新和演示重置清除。业务执行状态仍属于原模型，历史窗口不取消运行。

`settings.ts` 拥有有限设置视图、父级关系和搜索目标；端内宿主只协调弹窗、焦点与能力会话缓存。`artifacts/workspace.ts` 统一固定成果的内容类型、阅读/比较/审核模式、版本导航及允许操作；执行仍由现有命令验证，未知或不可用操作不会触发审核。两端的审核面板在模式切换时保持挂载，未提交草稿由既有 owner 保留。

conversation/markdown-resources.ts 定义正文内部地址：attachment: 加编码文件 ID，以及 artifact: 加编码成果 ID 与 ?version=N；message: 加编码引用 ID 与 ?version=N 指向固定消息尝试。解析只匹配调用方提供的当前消息附件和固定版本引用；缺失、无效或版本不符时显示文字，不查全局最新版本。mock/replies.ts 在附件摘要和问答引用中输出这些地址。markdown.ts 默认保留有限用户 Markdown，AI/文档按需启用公式；远程图片与原始 HTML 均不执行。browser/message-collapse.ts 由消息组件挂载并释放，按实际行高的 12 倍测量、维护过渡高度与裁切内容的键盘顺序；browser/code-highlight.ts 为移动 Web 按需载入受支持语法，库生成的转义 HTML 以外不进入 v-html。移动代码块生成期间保持源码连续显示，当前块稳定后再加载高亮，避免逐帧重新解析。

`browser/question-drafts.ts` 只管理客户端回答草稿与同页提交锁，按包含 attempt 的问题身份隔离，成功或结束后清理；业务恢复、幂等与校验仍由 DemoModel.answerQuestion 拥有。`browser/file-library.ts` 为卸载后的会话文件列表保留查询、类型与展开状态（最多 80 个视图）；不写入业务快照。`browser/download.ts` 从固定生成成果导出 Markdown，批量导出使用 UTF-8、CRC32、中央目录的 ZIP 存储格式；不从摘要重建上传原件。

WorkTrace 工具记录可追加类型匹配的 `output` 和明确的材料／成果资源身份。入口校验类型、内容上限及资源集合；查询仅关联当前可见会话对应轮次的资源。旧记录缺少字段时继续可读，详情说明缺失输出，不把整轮成果推断为每次工具的结果。mock 只产生明确标识的模拟读取、构建与预览记录。


公共 Web 浮层的定位策略由 `browser/floating.ts` 拥有，供桌面 Menu、移动平板 Select 和编辑器选区工具栏使用；打开期间自动观察锚点与内容，关闭、断点改变和卸载时释放。手机 Select 保留底部面板。`visual/design.json` 是动效数值的权威来源，生成器输出 CSS 变量，`visual/motion.ts` 向 JS 提供同源参数。`browser/layout-lock.ts` 只把组内动效接到现有 transcript 阅读锁，不拥有滚动状态；整轮收束仍由 process-motion 管理。失败工具即使处于较早组也保持默认可见，完整历史继续由展开入口访问。

`workTraceSummary` 仅汇总当前尝试成功的实际工具操作，无语义的旧记录使用通用计数；`toolIcon`、`artifactIcon` 和 `taskListIcon` 统一双端图标。taskActivity 提供阶段标题及真实时长，呈现完成仍由 Web 展示结算控制。新成果与输入来源分别投影，previousVersion 只来自真实前版本关联。详见[对话流约束](../../docs/conversation-ui-design.md#本轮实现约束)。

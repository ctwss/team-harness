---
kind: reference
status: implemented
---
# 后台工作台

真实复用只读 DSH 的浏览器框架，重建 Team Harness 业务界面，采用 Manus 风格的留白、暖灰、黑色按钮和浅色入口卡片。React 18、TypeScript、Vite；样式使用 CSS Modules 和 DSH 语义变量映射。页面组件通过注册侧注入 props、Renderer 绑定和 Slots 获得状态，不自行访问 Cordis Context 或订阅业务服务。

## 源码入口

src/main.ts 使用原始 Modules、bootClient 和 mountClient 启动。scripts/reference.mjs 固定参考版本及显式源码解析，共享 React、Cordis 和 store 实例。scripts/build.mjs 输出 WebBootGraph 与五个本地动态 bundle：Renderer、mock、导航、UI 和审阅插件。缺失依赖、循环和资源加载失败会报告启动错误。

src/plugins/mock.ts 管理业务模型及销毁；navigation.ts 管理 hash；ui.tsx 注册 Slots、字典、主题和交互 store。src/ui/Workspace.tsx 组合页面外壳，src/ui/Experience.tsx 提供成员与机器详情、待处理、任务上下文和版本审核组件。它们通过 Renderer 绑定 hooks 和回调获取数据，继续组合独立基础组件。基础组件和 Dock 尺寸能力只解析已知源文件，不引入上游业务插件内部界面。预览宽度使用 DSH clampSizes 约束，默认占工作区 45%，两侧至少 320px；分隔条支持拖动、左右键及 Home/End。

入口为 /desktop/#/overview，另有 inbox、tasks、team、team/:id、machines、machines/:id、infrastructure、artifacts、activity、settings、task/:id、share/:id。详情可直接打开和刷新，不存在的对象显示返回入口。Ctrl/Cmd+K 打开任务搜索；Enter 提交，Shift+Enter 换行；Escape 关闭成果面板；预览关闭有过渡，焦点恢复到对应入口。重置使用 DSH Modal 和 Manus 主题，保留焦点约束与恢复。系统字体、SVG 图标与动画参数由共享模块拥有。选择器复用 DSH Menu；设计、实施与审核使用独立页签。页面、任务缺失与分享失效有返回入口。

## 构建

从项目根目录执行 make build-demo。单独后台检查与构建可以在本目录执行：

```sh
node ../../scripts/build_visual_assets.mjs
node scripts/typecheck.mjs
node scripts/build.mjs
```

构建生成 public/boot-graph.json、public/plugins 与 dist；都是生成物，勿手改。当前 node_modules 指向已有缓存，禁止向该链接安装依赖。独立环境的安装规则见 [开发指南](../../docs/development.md)。最终静态运行不需要此链接。

模型与恢复语义见 [共享 mock](../../packages/demo/README.md)。后台本轮 strict 检查涵盖本项目及共享源码；不改变上游 53 条参考诊断。

Connections.tsx 提供 Agent 连接列表、演示连接表单和复用的运行时列表；Bot 选择和任务派发按共享匹配规则确定执行位置，任务详情显示实际运行时与目录。

首页输入区分为执行环境栏和白色编辑器：上层选择机器及当前项目，下层以圆形按钮提供附件/模板、Bot、会话上下文和发送。空输入时按 / 打开模板菜单；语音入口明确禁用，未连接麦克风。项目菜单只列当前演示项目，不创建额外项目数据。右上“打开工作区”显示带标签栏的启动面板，入口跳转现有成果、Agent 连接、基础设施和讨论；任务预览沿用同一标签栏、Dock 和审核逻辑。

Settings.tsx 是仅接收数据与回调的展示组件，使用 Settings.module.css 的分栏窗口、设置搜索、分组行和主题缩略图。侧栏按分组定位，搜索同时匹配设置名称和相关操作；重置继续由外壳的 DSH Modal 确认。设置与工作区没有新增业务服务或持久化模型。

菜单以 150ms 淡入、4px 位移和 0.98→1 缩放开启，继续由 DSH Menu 管理定位、键盘与关闭卸载。编辑器采用参考的 8% 静态、20% 聚焦黑色边框和 12px/32px 柔和阴影，深色对应独立语义变量；设置搜索在键盘聚焦时显示边框反馈。关闭菜单仍遵循 DSH 的条件卸载，没有增加另一套菜单生命周期实现。

Chat.tsx 用普通 props 展示共享 presentConversation 生成的轮次，正文复用 DSH MarkdownText 的 CommonMark/GFM、增量解析、代码高亮与复制，framework/Markdown.tsx 在需要正文时才加载解析、公式和高亮依赖；同一节点承载生成中、完成、停止和失败状态。回复逐步显示时跟随最新位置，用户上滚后暂停跟随，并提供回到最新消息。用户与回复都可复制，用户消息可编辑回草稿；停止按钮与任务服务共用，结束后通过底部输入继续对话。原任务讨论、变更和成果标签收进“任务上下文与审核”，保留原业务。输入法组合输入不提交，Shift+Enter 换行，运行中可编辑草稿但不排队发送。

useChatFiles.ts 管理本地文件读取与卸载后不再发布；输入支持选择、拖放和文件粘贴，附件可查看文本摘录并移除。ComposerContext.tsx 通过 DSH Modal 展示当前 Bot、执行位置和附件说明，管理焦点及恢复。附件与回复契约由 [共享 mock](../../packages/demo/README.md#ai-对话与本地附件)拥有。交互参考只读 DSH 的 InputBar、AssistantNodeView、MessageIconActions 与 TurnProcessNodeView，不加载其真实 Session、模型、文件服务或其他业务插件内部组件。

Composer.tsx 与 Composer.module.css 独立拥有桌面输入、执行环境选择、附件和发送状态，Workspace 只组合首页与任务页；ComposerContext 使用同一输入区样式。任务页使用固定紧凑标题和居中的阅读栏，每轮 Chat 内由 TaskActivity 显示活动摘要与可展开的执行位置，会话计划卡片与输入区上方的目标条按需出现；右侧面板可切换计划、附件、演示插件和成果。TaskResult 从实际成果对象显示标题、版本、预览与审核入口。失败详情默认展开，其余状态默认收起；手动选择不会被模型刷新覆盖。聊天活动文案和暂停语义来自共享 chat.ts，不再由两端各自组合状态条件。

会话草稿和未发送附件按任务父链的根 ID 保存在界面 store 中，`new` 单独保存首页草稿；切换任务或轮次不会串入其他会话。ConversationWorkspace.tsx 拥有任务对话和右侧预览，Workspace.tsx 保留页面路由、通用页面与布局。team.review 是独立 Cordis 插件，通过 teamConversationPanels 服务注册可撤销的演示面板；其他桌面插件可按同一前端契约贡献面板及消息内摘要。team.conversation.extension 由任务入口唯一声明，审阅插件通过真实 DSH keyed Slot 注册组件，ctx.effect 管理数据贡献撤销；resolver 异常与 React 展示异常分别隔离。Contribution 的 surfaces 控制 inline/panel 位置，actions 为受控草稿动作。历史轮次按自身成果打开插件详情，后续请求不会替换旧卡片；面板只有草稿建议，没有真实 DSH Session 或插件执行。

续聊输入区使用单一 20px 圆角编辑表面与紧凑环境入口，不再显示不可切换的首页选择器和禁用语音按钮。ComposerEnvironment 和 ComposerToolbar 分别拥有环境栏和工具布局，useComposerSubmission 管理提交锁与异步状态释放，Composer 组合附件读取及草稿，ChatEditor 拥有文本域与 composition 生命周期；模板通过 Select 的原生触发器引用打开，不依赖中文文案查询 DOM。待发送附件单行横向滚动；共享 composerShortcut 处理输入法确认回车、换行和 / 模板入口，Ctrl/Alt/Meta 组合交给浏览器。

---
kind: reference
status: docs-only
---
# 对话组件与 Claude 的比较

本文件保留优化前的只读审查；后续实施结果见[历史验证记录](archive/verification-history.md#2026-10-17-对话关联阅读组件优化)，当前状态见[验证记录](verification.md#当前状态2026-11-02)。截图属于本地生成证据，保存在 `reports/claude-comparison/`，不作为仓库文档依赖。

调查日期：2026-10-17。本次只读调查，没有修改产品源码、提交或推送。

## 证据边界

- 当前项目：HEAD `246a2e74fbf53bba1dd810ea6f3ff09cdc4c1eee` 加已有未提交改动；阅读当前源码，在已有 3004 静态服务中检查桌面 1440×1000 和手机 390×844。未重新构建，也没有把既有服务当作未构建源码的逐字证明；关键行为另与源码交叉核对。
- 本地参考：`/data/code/references/upstream/Caho1/open-claude-ui`，HEAD `ddf3aea1711db62fd6d24343bbab500a5ae69f64`，工作树无修改。运行其 HTML 组件展示页，没有安装依赖。它是第三方组件复刻，不是 Claude 官方前端源码；其展示页的 Open in Artifacts 按钮本身没有绑定打开回调，不能拿此页证明完整产品的分栏交互。
- Claude 产品能力：查阅 [Artifacts 官方帮助](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them)、[交互式可视化官方说明](https://claude.com/resources/articles/claude-builds-visuals)、[面板键盘交互](https://support.claude.com/en/articles/17457950-use-artifacts-with-a-keyboard-or-screen-reader)、[Claude Design](https://support.claude.com/en/articles/14604416-get-started-with-claude-design)。没有登录实际 Claude 账户执行完整产品对照，不能给出像素级一致性结论。
- 旧引用会话的 read_thread 请求未返回并已停止；本次结论基于当前文件、页面与公开资料，不依赖该会话未读内容。

## 结论

当前已有正确的基本组成：单一输入、连续消息流、按需展开成果、共用成果外壳、固定版本、引用回传、移动全屏预览。主要差距集中在展示位置与操作的连续性、各内容类型的专项阅读能力和演示内容的丰富程度。软件开发的澄清、选稿、原型与构建阶段属于本产品的工作流程，不能要求所有内容都经过这些阶段。

## 组件逐项比较

| 范围 | Claude 官方或参考项目的证据 | 当前实现与差异 | 判断 |
| --- | --- | --- | --- |
| 左侧导航 | 第三方 `DraggableSessionList.tsx` 有固定/最近分组、固定切换、拖拽及 Alt+方向键重排 | 当前支持工作空间、最近会话、折叠图标栏与手机抽屉；历史行主要是标题和跳转，没有上述组织操作。24 个演示历史已全部纳入最近，不能再通过隐藏历史减少拥挤 | 一级导航已收敛；下一步是历史组织与截断标题识别，而不是继续加一级菜单 |
| 右侧成果打开 | 官方说明：成果在对话旁独立面板；从消息按 Enter 打开时焦点进入面板 | 当前点击后分栏、默认成果 55%、可拖动、关闭回到入口；但键盘打开后焦点仍停在消息按钮 | 存在可复现的键盘交互缺口 |
| Escape 退出 | 官方规定先退出菜单、编辑或评论状态，再回到面板，最后关闭面板 | 当前 shell 在没有 dialog、事件未被阻止时直接关闭成果。没有为成果内编辑建立同样的逐层退出路径 | 需要明确编辑、模式、面板之间的退出优先级 |
| 分栏细节 | 第三方 `ArtifactsSplitPaneResizer.tsx` 有双击重置和边缘折叠逻辑；不能将源码注释中的所有参数与宣称当作实际保证 | 当前有最小宽度、指针捕获、取消回滚与方向键/Home/End；没有该示例的双击归位和边缘折叠 | 已有基本能力；可借鉴双击恢复，边缘折叠属于可选产品取舍 |
| 展开连续性 | 第三方 `useClaudeSharedElementTransition.ts` 关联来源元素与展开目标，支持减少动态效果降级 | 当前使用面板宽度/透明度过渡及关闭后焦点返回，没有卡片至展开内容的来源转场 | 当前打开更像切换容器，来源关联可以加强；动画只是增强 |
| 计划、文件、插件 | 不能据现有证据断言 Claude 将这些全部装进同一个右栏 | 当前通过 Select 进入居中 Modal，成果仍在背后；查看计划时遮罩阻断对话与成果。文件主要显示名称、类型与节选，插件面板显示说明与动作 | 当前产品的上下文查看与成果操作采用两种空间模式，协同查看不顺畅 |
| 消息内交互 | Claude 官方区分临时的内联图表与可持续编辑分享的成果 | 当前有文字、执行过程、计划、成果与 DSH 插件槽；通用插件默认展示说明/打开入口，没有现成的内联交互图表、图示或数据探索视图 | 缺少可直接在回复中体验的轻量内容类别；不应把所有视图都做成果卡 |
| 设计选稿、原型 | 官方 Claude Design 支持设计、原型等；第三方示例不构成其完整实现 | 当前三种方向和页面概览已可用，但共用同一应用模板，主要改变色彩、形状和字体；开发页面固定为 home/topics/history | 工作流程比较完整，内容覆盖仍较窄；优先让样例在信息结构和交互上真正不同 |
| 应用和网站演示 | 官方有独立网页/交互工具成果；参考 `EpitaxyIframeBridge` 展示 iframe、消息与错误回调边界 | 当前直接用可信 React/uvue `DevelopmentApp` 渲染本地固定数据，适合静态演示；不是任意代码运行宿主 | 这是实现范围差异；静态阶段无需为此立即引入运行沙箱 |
| 代码及版本比较 | 第三方有专用 `CodeBlock`、`StreamingDiffViewer`，后者有行号及统一/分栏视图 | 消息 Markdown 复用 DSH；成果的“页面描述”调用 `developmentSource` 输出配置对象，没有提供实际页面源码或代码行差异阅读。版本选择和变更说明不能等同完整 diff | 若继续保持静态范围，应诚实区分页面描述、源码、变更摘要三者 |
| 文档 | 官方支持直接编辑文档，以及选中文本后 Edit with Claude | 当前非开发成果显示实际 Markdown，属于只读阅读；引用以成果/预设锚点为主，没有文档任意文本范围的定位与编辑请求 | 应补充段落、标题或文本范围的上下文，而不是把文档套入开发预览 |
| 图片和附件 | 第三方 `MediaLightboxViewer` 有平移、缩放与来源转场示例；不等于当前官方完整媒体规范 | 当前附件卡提供文件识别，预览通过 Modal 显示节选/元信息，没有图片专项画廊与 PDF 文档阅读表面 | 阅读体验存在差距，尤其数据/图像样例仍以文字解释为主 |
| 批注与引用 | 官方文档支持选中文本修改；设计/幻灯片有对象评论、评论标记与列表 | 当前固定版本引用、摘要、返回页面/元素、短暂高亮、按元素保存批注草稿均已具备；开发锚点仅四个预设元素 | 闭环已有，选择粒度较粗；需拓展选中范围和已有批注的定位表达 |
| 错误与恢复 | 官方提供将成果错误带回消息的 Try fixing with Claude | 当前有任务失败、重试、生成提示及插件异常边界；未提供演示应用自身发生运行错误时的专门内容视图与错误引用入口 | 应区分任务执行失败、内容加载失败和预览运行错误，不能都用一个全局提示 |
| 手机 | 官方资料说明移动端可查看和编辑成果；本次没有实测官方移动界面 | 当前抽屉与全屏成果在 390px 下可用，操作不再套桌面分栏；不能据此断言和官方原生端等价 | 保留现有总体形式，补充分层退出与不同内容阅读；软键盘、原生手势仍待真机 |

## 两项可复现的问题

### 1. 上下文弹窗背景透出底层正文

打开应用成果，再从顶部会话上下文选择计划。弹窗背景 computed style 为 `rgba(55, 53, 47, 0.04)`，opacity 为 1；下方对话与应用透出，文字相互干扰。这不是截图截在动画中的推断，采集前已等待页面动画结束。

根因证据：`apps/desktop/src/theme.css:13` 将 `--dsw-alias-bg-layer-2` 映射到半透明的 `--surface2`；上游 `Modal.module.css:45` 直接用该变量作为对话框背景。悬停叠层颜色被用于需要遮挡底层内容的承载面。

### 2. 键盘打开成果没有移交焦点

进入 `#/task/showcase-document`，聚焦“打开预览”，按 Enter，等待面板动画结束。成果已打开，但 `document.activeElement` 仍是 `button[data-preview-open="artifact-showcase-document"]`。源码 `framework/ui-face.ts:20` 负责打开与引用定位，没有相应的面板焦点交接。关闭路径有 `ui/preview-focus.ts`，两者不对称。

## 结构评价与建议顺序

现有 `ConversationPage → ChatTranscript → ConversationContentView`、`ArtifactWorkspace → DevelopmentWorkspace/ResultPreview` 和共享 `ContextReference` 已经把页面绑定、消息内容、成果容器和业务上下文分开。这是可以继续完善的结构，不需要为接近 Claude 重建一套会话引擎。

1. 先修正弹窗承载面及焦点进入/退出；属于已有能力的正确性和可读性。
2. 明确三种展示空间：回复内轻量交互、右侧深度查看、必要时的阻断确认。计划/文件应方便与对话并排查看；这是一项针对本产品的设计建议，不是宣称 Claude 所有功能都这样实现。
3. 扩充内容专项组件：文档段落引用、图片查看、代码/差异、表格/图示。继续共用成果标题与固定版本，但工具栏只暴露实际内容支持的动作。
4. 让演示内容真正多样：信息架构、页面数、交互目标和内容状态不同，而不只是同一模板换主题。保留 24 条最近会话。
5. 最后完善来源转场、分栏恢复与视觉密度；不照抄未经独立核验的物理常数，不为静态演示提前增加沙箱或新协议。

## 截图索引

- 当前对话（`reports/claude-comparison/01-conversation.png`）、右侧应用成果（`reports/claude-comparison/02-artifact.png`）、上下文弹窗（`reports/claude-comparison/03-context.png`）、左栏折叠（`reports/claude-comparison/04-nav-collapsed.png`）
- 设计方向（`reports/claude-comparison/05-design-gallery.png`）、文档成果（`reports/claude-comparison/06-document.png`）、页面描述（`reports/claude-comparison/09-page-description.png`）、引用回到输入区（`reports/claude-comparison/11-reference-return.png`）
- 手机对话（`reports/claude-comparison/07-mobile-conversation.png`）、手机全屏成果（`reports/claude-comparison/08-mobile-artifact.png`）、手机抽屉（`reports/claude-comparison/10-mobile-drawer.png`）
- 第三方组件展示页：会话组件（`reports/claude-comparison/claude-reference-chat.png`）、成果卡/代码（`reports/claude-comparison/claude-reference-artifacts.png`）、侧栏示例（`reports/claude-comparison/claude-reference-sidebar.png`）。这些图片不是 Claude 官方产品截图。

## 验证与限制

本次运行了只读源码检索、页面打开/关闭/模式切换、键盘打开成果与焦点检查、computed style 检查，并采集截图。没有发送新会话、采用设计方案、修改业务数据或执行提交操作；仅在隔离浏览器中添加了一条未发送的引用。未运行构建及回归套件，因为没有修改源码。深浅主题全矩阵、预览任意代码、真实模型流式输出、官方登录态和真机软键盘不在本次验证范围。

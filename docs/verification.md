---
kind: reference
status: implemented
---
# 静态演示验证记录

本记录对应 2026-10-15 的 AI 对话前端交付及任务页显示与结构复核，保留此前 Manus compact 主题、设置和动画成果。源码位于 apps/desktop、apps/mobile 与 packages/demo，独立静态输出位于 dist。本次审查与交付以 Git 9bc6156 为基准。DSH 固定为 d743267388641bc76f17c45ce8b4c231aed1d32c，参考目录保持只读。

下文既有统计保留前次交付记录；本轮 AI 对话结构的最终结果见末节。

## 源码与基准

实施前源码摘要和模型基线为 reports/chat-ui/before.json 与 model-before.log。InputBar、AssistantNodeView、MessageIconActions 和 TurnProcessNodeView 的只读参考版本与摘要记录在 reference.json。当前源码与交付目录摘要为 source-after.json；文件均位于 reports/chat-ui。新前端只参考 DSH 的交互职责，不接入真实 Session、模型、Agent 或文件服务；后台仍通过原有动态模块、Cordis 注入、Renderer、Slots 与 store 装配。

共享模型以 schema 1 可选字段增加 Task.answer 和 Task.attachments，原任务、成果版本和固定分享契约不变。用户消息沿原任务链接续；回复由同一 mock 调度器推进，停止保留内容，重试重新生成，接管暂停。原任务讨论、变更和审核移入显式展开区域，相关回归先展开入口后执行原断言，没有删除原业务检查。附件原始字节不持久化；文本摘录和图片/PDF 元信息的边界由 [共享 mock](../packages/demo/README.md#ai-对话与本地附件)拥有。

此前视觉与动画依据保留在 reports/manus-ui、reports/ui-detail 和 reports/motion-ui；参考编译源哈希和浏览器环境由 packages/demo/visual/reference.json 拥有。本次只在完整截图比较前审阅并冻结四张任务页截图，原因及前后哈希在 reports/chat-ui/baseline-review.json，旧图和清单保留在 baseline-before；其余二十张基线不变。检查器仍只读，不在失败时更新基线。新任务图包含连续对话、布局后跟随、固定输入和消息区成果操作；首页、设置和卡片插画规格继续沿用原基准。

上一轮任务页复核曾将对话置于主体，桌面输入区抽到 Composer，双端执行步骤与成果卡片分别由当时的 TaskProgress 和 TaskResult 展示；共享 chat.ts 负责状态投影。用户展开后保留阅读位置；跟随逻辑由实际滚轮、触摸、键盘或展开操作暂停，点击“回到最新消息”恢复。相对复核前的 28 个源码、测试和文档文件摘要见 reports/ui-refinement/source-after.json。四张当时更新的任务页截图及旧图、哈希见 reports/ui-refinement/baseline-review.json 和 baseline-before；其余二十张基线保持不变。本轮已用 TaskActivity 取代固定步骤，当前契约见 [共享 mock](../packages/demo/README.md#ai-对话与本地附件)。

## 检查结果

make docs-check、make test-demo、make build-demo 和 make verify-demo 均通过。最终浏览器结论由 reports/browser.json 拥有，共 38 组检查、4542 个本地请求和 46 张截图；正常流程没有外联、资源失败、控制台错误或未捕获异常。此前交付的命令日志位于 reports/chat-ui；本轮脱敏后的构建与验证日志位于 reports/ui-refinement。

模型检查覆盖原有任务、成果、审核、修订、运行时和分享契约，新增逐步回复、暂停/停止保留、重试、前文关联、附件去重与输入边界、安全文本及旧数据恢复。浏览器检查新增真实文件选择、文本预览、移除、拖放/粘贴、附件单独发送、连续追问、复制、编辑回草稿、Enter/换行/组合输入和刷新。手机另验证 Bot 控件按 Enter 不误发；斜杠菜单按 uni-app 转换后的输入目标处理。任务成果仍只生成一次，已有分享固定版本继续通过。

已额外使用真实局域网 http://10.0.0.100:3004 的浏览器入口验证复制：isSecureContext 为 false，navigator.clipboard 不可用，点击回复复制后通过本地选择复制成功并恢复按钮焦点，记录为 lan-clipboard.json。自动化回归使用独立临时静态服务和浏览器配置，不修改用户预览数据。所有等待以具体状态、字体、图片、有限动画或几何条件收敛，不以固定延时判定成功。

96 个页面/主题/视口组合及 24 张冻结完整截图比较通过，当前最大完整截图差异比例为 0.003949%。独立 Manus 比较仍为三张首页卡片、两种主题，六个区域几何差异为 0px，像素差异均低于 1%；13 条插画轨道在两种主题、六个时间点共 156 个样本继续通过。报告为 reports/manus-ui/matrix.json、baseline-comparison.json 和 reference-comparison.json。此结论不表示 Team Harness 业务页面与 Manus 全部像素相同。

严格类型检查覆盖 29 个本项目及共享源码文件；DSH 原有 53 条诊断单独记录，没有降低本项目断言。手机编译保留五条共享源码位于 rootDir 之外的提示，其中 chat.ts 是本次新增的同类提示；原有一条 Web Transition 导入预检提示仍在。没有屏蔽这些诊断，Web 构建成功。React Doctor 对 Workspace、Chat、ChatEditor、ComposerContext 和 useChatFiles 五个文件复核，无问题，日志为 react-doctor-final.log；此前 Experience 两条复杂度提示不属于本次修改范围。

本轮 React Doctor 0.9.18 再查时，src 下仍仅有 Experience.tsx 原有两条提示；public 生成文件使全目录诊断从实施前的 45 条变为 74 条、分数从 44 变为 43，不作为手写源码新增问题。汇总见 reports/ui-refinement/doctor-resume-summary.json；未依据生成文件诊断修改源码。

## 运行与限制

用户预览继续监听 0.0.0.0:3004，桌面与手机入口见 [项目 README](../README.md)。本轮没有改动防火墙或接管其他服务；只读 Manus 参考预览保留在 4173。验证入口释放自身临时服务器和浏览器，用户预览保留运行。dist/desktop 与 dist/mobile 包含本地资源和第三方声明，可用普通静态服务独立运行，不需要 Node 应用服务器、参考源码、API Key 或后端。

AI 回复、运行时、连接、基础设施、账户和发布均为 mock。运行中可编辑下一轮草稿，但不排队发送；语音未接入，图片和 PDF 未进行内容识别。不同浏览器没有共享业务数据库，分享撤销仍只在创建它的浏览器生效，没有生产权限、并发事务或跨设备同步证明。

uni-app x 已配置 Vapor，当前 HBuilderX Web 输出明确为 VDOM。本次文件、复制、滚动和键盘适配仅验收 Web，不声明原生 UTS、原生 Vapor 性能或真机软键盘已验证。提取 Manus 素材仍仅用于私有演示，来源与许可由 [参考资料](references.md)及共享模块维护。

## 本轮 AI 对话结构验收

对话现在是主入口。共享 mock 根据请求按需维护目标、可修订计划与待办；简短问答保持纯对话且不生成成果。活动摘要只呈现实际发生的轮次事件，不再展示固定四步进度。桌面右侧与手机全屏面板呈现计划、会话文件和演示插件；插件建议只填入草稿，发送由用户决定。手机面板快速关闭会把焦点还给触发按钮，成果预览仍返回对应成果卡片。

该轮 `make docs-check`、`make test-demo`、`make build-demo`、`make verify-demo` 均通过，构建、完整回归和专项日志保存在 `reports/ai-chat`。当轮构建严格类型检查覆盖 33 个交付源码；原有 53 条上游诊断单独记录，手机 Web 编译保留原有 rootDir 和 Transition 等提示。当轮交付目录包含启动图引用的 4 个插件包。该轮 `reports/browser.json` 为 PASS，共 39 组检查、4197 个本地请求、46 张截图；正常流程没有外联、资源失败或未捕获异常。96 个页面、主题和视口组合及 24 张完整截图比较通过，最大差异比例为 0.001146，低于 1% 阈值。四张任务页基线的旧图、前后哈希和审阅原因保存在 `reports/ai-chat/baseline-before` 与 `reports/ai-chat/baseline-review.json`；其余二十张基线未改，比较器仍只读。

新增回归覆盖可选计划、修订、纯问答、活动事件、附件、插件草稿插入与保留、移动端面板快速关闭后的焦点恢复。当前仍是纯前端静态演示：计划来自本地演示规则，插件是界面示例，不接入真实模型、插件运行时或后端；手机仅验收 Web。

## 会话作用域与插件结构修复验收

草稿和未发送附件按任务父链根 ID 隔离，桌面切换首页与已有会话、手机离开任务页后返回均可恢复各自输入；插件面板由可撤销贡献表驱动，桌面新增独立 `team.review` Cordis 插件，移动端使用相同的面板数据契约。任务对话与预览组件已从桌面 Workspace 分离，业务 mock 和既有成果契约未改。当前仍只交付前端演示，不执行真实插件动作。

此前 `make docs-check`、`make test-demo`、`make build-demo`、`make verify-demo` 均通过。严格类型检查覆盖 38 个交付源码；上游 53 条诊断仍单独记录，手机 Web 编译沿用已记录的共享源码 rootDir、DOM 与 Transition 提示。启动图包含 5 个动态 Cordis 插件。当轮 `reports/browser.json` 为 PASS，共 39 组检查、4551 个本地请求和 46 张截图；对话专项增加桌面草稿隔离与手机导航后草稿恢复检查。96 个页面、主题和视口组合、24 张完整截图及参考动画比较均通过。React Doctor 在本次修改的 6 个 TSX 文件中仅报告 2 条既有复杂度警告；由于项目没有 Git HEAD，`--scope changed` 无法运行，改用定向源码扫描。

React Doctor 0.9.18 的全目录扫描得分 43，包含生成的 `public/plugins` 诊断；手写 `src` 中有 Experience.tsx 的原有两条复杂度提示，以及本轮 Workspace.tsx 的两条复杂度提示，没有错误。当前仓库没有 Git HEAD，无法运行依赖 Git diff 的 scoped 模式；此结果是质量提示，不影响上述构建和浏览器验收。

## 对话排版与轮次贡献验收

本轮基于 Git 9bc6156 实施。presentConversation 统一拥有双端轮次顺序、按需计划、历史成果、插件和重试的投影；成果审核继续复用 isCurrentArtifact。桌面由任务 Slot 唯一声明消息扩展入口，插件 resolver 与 React 展示异常分别隔离；打开历史插件或成果时保留轮次归属，进入新轮次默认显示当前成果。移动端使用独立布局与受控贡献数据，未引入 React 或真实插件执行。

桌面正文复用 DSH MarkdownText，解析、公式与高亮按需加载，主入口 JavaScript 未压缩大小由约 6.32 MB 降至 264 KB；这不表示正文依赖被移除。移动 Web 使用 CommonMark/GFM 数据树与递归展示组件，HTML 不执行，危险链接不成为导航。标题、引用、列表、代码、表格与任务列表已检查；代码复制、局部滚动、追加内容时保持已有节点、目标暂存/继续、回到末尾恢复跟随，以及 160px 长输入限制都有浏览器断言。手机详情隐藏全局导航和工作区栏，目标保留 44px 触控区域；真机软键盘和原生编译仍未验收。

四张任务页完整截图逐张审阅后更新，旧图、前后 SHA-256 和原因保存在 reports/conversation-polish/baseline-before 与 baseline-review.json；其他二十张基线未修改，比较器仍只读。共享模型测试同时覆盖历史成果、可选计划、无目标问答、贡献撤销与 resolver 失败隔离。新增根依赖锁和运行依赖许可由构建维护，没有改写只读 DSH 参考及后台依赖缓存。

最终 `make docs-check`、`make test-demo`、`make build-demo`、`make verify-demo` 均通过。严格类型检查覆盖 42 个交付源码，上游 53 条诊断仍单独记录；HBuilderX 保留共享源码 rootDir、DOM 和 Transition 的既有提示，新增 Markdown 的定义节点类型提示已修复。`reports/browser.json` 为 PASS，共 40 组检查、48 张截图；96 个页面/主题/视口组合、24 张完整截图、156 个参考动画样本及 Cordis 卸载通过。正常流程只有本地资源且无资源失败、控制台错误或未捕获异常。完整截图最大差异比例为 0.000959104938271605，低于 1% 阈值。React Doctor 的 changed 扫描得分 91，无新增问题；日志分别保存在 reports/conversation-build.log、conversation-verify.log、conversation-target.log 与 doctor-after.log。该轮验收时尚未提交，既有预览服务保留，测试浏览器和临时服务已退出。

## open-claude-ui 输入区优化验收

在既有未提交对话改动上继续实施，参考版本与选择归属 [参考依据](references.md#open-claude-ui-的输入与交互经验)。双端续聊改为单一编辑表面和紧凑环境入口，待发送附件保持单行横向滚动。桌面将环境栏、工具栏、提示与提交生命周期分开；移动 Web 由独立 ChatEditor 直接管理原生文本域，修复 uni-app 外层 composition 事件未到达守卫的问题。两端使用共享键盘策略，不按中文按钮名称互相查找。

专项浏览器检查已覆盖 composition 生命周期中 isComposing=false 的回车、keyCode 229、模板插入后焦点恢复、五个长文件名附件的局部滚动，以及环境入口的键盘访问。共享测试覆盖普通 Enter、Shift/Ctrl/Alt/Meta、输入法与 / 触发边界。手机长草稿保持 160px 高度上限、44px 操作区域和 16px 续聊字号；当前是 Web 事件验证，尚未进行真机输入法、软键盘或原生端验收。

四张任务页深浅主题截图已逐张审阅并更新，旧图、前后哈希和原因保存在 reports/open-claude-ui/baseline-before 与 baseline-review.json。其他二十张基线保留，比较器未修改。React Doctor changed 扫描为 91 分，无新增诊断；构建沿用 42 个交付源码的严格检查和单独记录的 53 条上游诊断，没有引入新的运行依赖。

最终 `make docs-check`、`make test-demo`、`make build-demo`、`make verify-demo` 均通过；reports/browser.json 为 PASS，共 42 组检查、48 张截图和 4415 个本地请求。96 个页面/主题/视口组合、24 张完整截图、156 个参考动画样本及框架卸载检查通过；截图最大差异比例为 0.0031139871187264552，低于 1% 阈值。正常流程无外部请求、资源失败或未捕获错误。构建、浏览器与结构检查日志位于 reports/open-claude-build.log、open-claude-verify.log 和 open-claude-doctor.log；该轮验收时尚未提交。

## 提交前审查与修复

本次审查覆盖相对 9bc6156 的全部已跟踪及新增源码、依赖锁、许可证、文档与视觉基线。使用 codex review，显式指定 review_model=gpt-6-sol、model=gpt-6-sol、medium；实际审查头部与完整输出保存在 reports/precommit-review.log。专用审查期间未编辑源码，模型测试、双端构建与完整浏览器回归通过。

审查指出 resolver 异常降级后缺少可诊断原因，现已由各注册表统一解析，并按插件与轮次保留所属内存诊断，并只向控制台记录错误码及关联 ID；不输出原始异常正文。另经最小样例复现并修复移动 Markdown 的嵌套引用定义遗漏及重复定义后项覆盖问题，补充解析与插件诊断隔离、恢复和日志边界的自动化断言。

修复后 make test-demo、make docs-check 和 make build-demo 均通过；严格类型仍覆盖 42 个交付源码，53 条上游诊断单独保留。最终 Sol medium 针对性复核未发现可操作问题，见 reports/precommit-final-review.log；React Doctor changed 为 91 分，无新增问题。最终编译产物复用原有 verify_chat 专项执行双端对话回归，7 组检查通过，288 个请求全部为本地且无资源失败、控制台错误或未捕获异常，报告为 reports/precommit-chat.json；专项浏览器与临时服务已退出。完整审查时 make verify-demo 为 PASS，42 组检查、48 张截图、4595 个本地请求，24 张视觉基线最大差异为 0.0031139871187264552；此次修复没有修改截图或动画行为，沿用该完整比较。

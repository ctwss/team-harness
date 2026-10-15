---
kind: reference
status: implemented
---
# 静态演示验证记录

本记录对应 2026-10-15 的 AI 对话前端交付及任务页显示与结构复核，保留此前 Manus compact 主题、设置和动画成果。源码位于 apps/desktop、apps/mobile 与 packages/demo，独立静态输出位于 dist。项目没有初始化 Git，没有提交、推送、发布或部署。DSH 固定为 d743267388641bc76f17c45ce8b4c231aed1d32c，参考目录保持只读。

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

最新 `make docs-check`、`make test-demo`、`make build-demo`、`make verify-demo` 均通过。严格类型检查覆盖 38 个交付源码；上游 53 条诊断仍单独记录，手机 Web 编译沿用已记录的共享源码 rootDir、DOM 与 Transition 提示。启动图包含 5 个动态 Cordis 插件。最新 `reports/browser.json` 为 PASS，共 39 组检查、4551 个本地请求和 46 张截图；对话专项增加桌面草稿隔离与手机导航后草稿恢复检查。96 个页面、主题和视口组合、24 张完整截图及参考动画比较均通过。React Doctor 在本次修改的 6 个 TSX 文件中仅报告 2 条既有复杂度警告；由于项目没有 Git HEAD，`--scope changed` 无法运行，改用定向源码扫描。

React Doctor 0.9.18 的全目录扫描得分 43，包含生成的 `public/plugins` 诊断；手写 `src` 中有 Experience.tsx 的原有两条复杂度提示，以及本轮 Workspace.tsx 的两条复杂度提示，没有错误。当前仓库没有 Git HEAD，无法运行依赖 Git diff 的 scoped 模式；此结果是质量提示，不影响上述构建和浏览器验收。

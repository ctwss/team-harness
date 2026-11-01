---
kind: reference
status: design
---
# 对话内容与交互设计：open-claude-ui 阅读后分析

调查日期：2026-10-17。本文是针对固定上游版本的阅读记录与方案修正，比较对象为[阅读前方案](conversation-ui-before-reference.md)；后续建议以[合并设计](conversation-ui-design.md)为入口。本文没有把第三方观察提升为 Claude 官方契约。

## 版本与证据边界

本轮通过 GitHub API 核实 `main` 为 `ddf3aea1711db62fd6d24343bbab500a5ae69f64`，提交时间为 2026-10-16 15:12:54 UTC。相对此项目此前调查的 `2834bc158a4849f21c97cbb2e0b10525f6e646f1`，GitHub compare 显示新增 18 个提交，文档整理为 v1、v2，两组内容仍须分别理解。[固定版本仓库](https://github.com/Caho1/open-claude-ui/tree/ddf3aea1711db62fd6d24343bbab500a5ae69f64)、[版本比较](https://github.com/Caho1/open-claude-ui/compare/2834bc158a4849f21c97cbb2e0b10525f6e646f1...ddf3aea1711db62fd6d24343bbab500a5ae69f64)

该项目由 Caho1 维护，README 和源码将其描述为 Claude Desktop 的第三方逆向还原与独立组件示例；MIT 许可已读取。这里能够直接核实的是公开仓库自己的实现。文档对桌面安装包版本、压缩模块、内部架构和精确参数的说明属于作者取证结论，本轮没有取得对应原始安装包独立复核，不能用来证明 Claude Code Web 的内部实现。[项目介绍](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/README.md)、[许可](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/LICENSE)

本轮选择性读取了消息、输入框、过程折叠、工具决策、差异视图、iframe 桥接、分栏、滚动与容器自适应代码，并对照 v1 会话、成果、桌面架构与 v2 版本边界、架构分析。固定源码下载和 SHA-256 清单保存在本地忽略目录 `reports/open-claude-ui-review`，用于本次调查复核；没有安装依赖、执行下载代码或宣称其构建与安全验证通过。

## 可以吸收的经验

| 观察 | 直接依据 | 对本项目的启发 |
| --- | --- | --- |
| 消息表面围绕文字、附件、成果、建议与过程组合 | [ChatMessageBubbles](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/ChatMessageBubbles.tsx) | 保持连续阅读，并让复杂内容拥有独立视图；示例本身仍是固定 props 组合，不能据此推断存在通用消息协议 |
| 工具操作展示输入、用户决议、执行结果和错误 | [McpToolDecisionCard](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/McpToolDecisionCard.tsx) | 将“需要用户决定什么”做成明确卡片；实际执行状态由现有业务 owner 提供 |
| 过程折叠同时考虑运行状态与用户展开偏好 | [ThinkingAccordion](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/ThinkingAccordion.tsx) | 状态提示和详细内容可以分别控制；尊重当前产品允许的折叠与恢复行为，不照搬强制展开规则；只展示实际提供的过程信息 |
| 差异视图接收内容与流式标记，自己管理阅读模式 | [StreamingDiffViewer](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/StreamingDiffViewer.tsx) | 分开业务结果与本地查看状态，差异可以成为会话中的内容视图 |
| 分栏与工具栏依据所属容器宽度适配 | [ArtifactsSplitPaneResizer](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/ArtifactsSplitPaneResizer.tsx)、[ContainerResponsiveBar](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/ContainerResponsiveBar.tsx) | 桌面打开成果后，对话栏虽在宽屏窗口中也可能很窄；内容应消费实际可用宽度 |
| 滚动区分用户阅读与尾部跟随 | [useClaudeScrollPinning](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/useClaudeScrollPinning.ts) | 继续完善现有共享滚动 owner，测试交互卡增高、加载与收起，避免新增第二套滚动 hook |
| 可执行成果与宿主间通过受限桥接通信 | [EpitaxyIframeBridge](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/EpitaxyIframeBridge.tsx) | 普通可信组件和外部可执行页面采用不同加载边界，但可共享来源与用户意图的产品语义 |

输入法保护、附件排列、自适应输入和焦点组织此前已在本项目使用或部分实现；本轮不把这些重新列为全新能力。新参考的价值主要是将稳定的内容组件、动作边界、容器尺寸与阅读行为放在同一个设计里考虑。

## 示例不能直接承担的职责

### 工具状态应受控

`McpToolDecisionCard` 在点击允许后用 `setTimeout(..., 1200)` 把本地状态置为成功，组件 props 没有外部执行状态。这是可核实的演示行为。直接复用会让工具真实失败或组件重建时的显示与业务事实分离。本项目应由现有模型提供状态、错误与操作能力，组件仅派发决议并管理展开等本地状态；即使业务暂时为 mock，也继续保持这个归属。

### iframe 示例不是完整的能力授权协议

`EpitaxyIframeBridge` 检查 `event.source` 和来源，但将消息 payload 以宽泛类型转交，示例还回退使用 `navigator.userActivation.hasBeenActive`。该属性表示页面加载后曾经发生过用户交互，不能证明当前这条消息得到用户批准。因此，参考它的隔离思路即可；真实集成需校验消息结构、活实例、会话作用域、具体操作和能力，并使用正式 MCP Apps 协议适配。[MDN 属性语义](https://developer.mozilla.org/en-US/docs/Web/API/UserActivation/hasBeenActive)、[MCP Apps 官方说明](https://modelcontextprotocol.io/extensions/apps/overview)

### 文档宣称与可运行示例分别评价

v2 文档描述了 IndexedDB 待发送消息和桌面多窗口架构。当前所读输入组件没有直接实现所描述的完整待发送队列；本轮也没有验证原始桌面内部协议。可以采用“输入不丢失”“业务状态只有一个 owner”的原则，当前静态 Web 无须因此引入 Electron IPC、主从窗口、离线调度或第二个持久化库。[v2 新特性说明](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/docs/v2/02-新增特性深度逆向.md)

### 当前证据不支持直接选定 OpenUI

读取的 package.json 未声明 OpenUI/A2UI 依赖，核心消息示例使用显式 React props，iframe 示例使用自定义 channel。上述证据支持“独立组件组合、受控交互与隔离视图”，没有证明 Claude Code Web 采用 OpenUI。本项目可以评估 OpenUI 的局部用途，不能从这个仓库推导出必须更换会话引擎。[依赖清单](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/package.json)

## 对阅读前方案的修正

| 阅读前判断 | 阅读后的收敛 |
| --- | --- |
| 建立有顺序的内容块 | 保留；先从现有会话投影产生只读块描述，满足真正需要穿插的内容，普通叶子组件继续 props 组合 |
| 统一交互回传 | 提升为第一优先级；明确来源轮次、目标资源、固定版本与选择范围，展示组件不得决定执行成功 |
| 同一内容可在不同位置展示 | 保留；对象身份、视图状态和活页面生命周期分别管理，避免仅靠复制渲染导致编辑状态分叉 |
| 引用、查看与提交分别处理 | 保留；引用先进入可见的输入区，明确按钮可走现有命令，权限与前置条件在业务 owner 再校验 |
| 使用 OpenUI 或 A2UI 扩展动态内容 | 降为有具体用例再评估的可选适配；第一阶段沿用 DSH Renderer/Slots 和双端原生组件 |
| 重点整理结构 | 补充容器宽度、流式高度变化、操作中断与草稿恢复的体验验收；视觉仍沿现有 Manus compact 主题 |

## 阅读后的建议

先用“选中成果中的具体部分并继续修改”贯通会话引用、组件动作和版本更新；接着把同一契约用于方案选择、表单和工具结果。优先让现有组件受控、可恢复、能准确回到上下文，再根据真实动态组合需求接入生成式渲染。完整的边界、源码归属与验收见[合并设计](conversation-ui-design.md)。

## 本地检出与进一步阅读

根据用户后续要求，将完整仓库克隆到参考目录 `/data/code/references/upstream/Caho1/open-claude-ui`，核实 HEAD 仍为 `ddf3aea1711db62fd6d24343bbab500a5ae69f64`，工作树无修改。本节补充本地阅读所得，不改写[阅读前记录](conversation-ui-before-reference.md)。选定文件与 SHA-256 纳入[参考快照](reference-snapshot.json)，原有选择性下载证据继续保留。未安装依赖或运行该仓库的组件、故事书和构建；以下是源码及文档分析，不是视觉或运行验收。

进一步交叉阅读了 v1 的视觉令牌、会话排版与文档宿主说明，v2 的系统底座分析，以及输入栏、按钮、消息、协作画布和展开过渡等示例。对公开目录 `src`、`code-examples`、`docs`、根 README 与 package.json 检索 `OpenUI`、`A2UI` 未发现匹配，结合前述依赖和组件接口，仍没有证据断言它使用这两个标准。

| 本地阅读证据 | 核实到的实现或说明 | 采纳方式 |
| --- | --- | --- |
| [ChatComposerChin](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/ChatComposerChin.tsx) | 接收失败计数与重试回调，将提示和底部操作分开；源码本身没有实现提示文字所称的本地队列，附件和发送按钮也未绑定业务回调 | 借鉴输入表面的职责划分，扩展现有草稿 owner；输入保留、发送快照与失败恢复由本项目实际实现和验证，不照搬提示文字 |
| [CdsButton](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/CdsButton.tsx) | 类型化尺寸和变体集中声明；外层 button 拥有交互，内层 `aria-hidden` span 绘制背景，加载由 props 提供 | 延续语义控件与受控状态，通过现有 DSH primitives 和主题统一层级，不复制另一套按钮库 |
| [v1 会话流说明](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/docs/v1/03-%E4%BC%9A%E8%AF%9D%E6%A0%B8%E5%BF%83%E6%B5%81%E4%B8%8E%E6%8C%87%E4%BB%A4%E4%BA%A4%E4%BA%92%E5%BC%95%E6%93%8E.md) | 作者区分透明正文与结构化内容，并给出卡片取消正文缩进的规则；这是作者文档，不是本轮独立核验的官方 CSS | 正文保持阅读宽度，结构化内容按容器布局，减少层层缩进；不把示例数值当成我们必须采用的尺寸 |
| [ThinkingAccordion](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/ThinkingAccordion.tsx) | 业务输入与本地展开分开，但 `isThinkingLive || userExpanded` 会强制运行时展开，标题使用点击 div | 采纳状态摘要与详情分离，保留本项目的用户折叠选择；通过真实按钮提供键盘和无障碍语义，不复制强制展开与点击 div |
| [useClaudeSharedElementTransition](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/useClaudeSharedElementTransition.ts) | 关联打开前后的来源元素和目标元素，对 API 不支持或减少动态效果提供直接切换 | 来源与焦点恢复属于基本交互，形变动画只是增强；不能依赖动画保存业务内容或编辑器状态 |
| [ArtifactsSplitPaneResizer](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/ArtifactsSplitPaneResizer.tsx) | 有容器尺寸约束、指针捕获与 Escape 回滚；源码的折叠与最小宽度处理有特定假设，不构成本项目完整规范 | 复用现有分栏 owner，补验窄容器、取消拖动与 iframe 区域；不直接采用其比例、自动折叠门限和行为承诺 |
| [CoworkAgentCanvas](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/code-examples/CoworkAgentCanvas.tsx) | 展示成员与共享成果关系，组件用硬编码默认数据及本地状态，并非接好的多 Agent 执行系统 | 贡献标明作者、成果回到同一会话；按真实协作数据展示，不新增强制看板或虚构成员运行态 |
| [v1 工程与文档说明](https://github.com/Caho1/open-claude-ui/blob/ddf3aea1711db62fd6d24343bbab500a5ae69f64/docs/v1/07-%E5%B7%A5%E7%A8%8B%E9%85%8D%E7%BD%AE%E4%B8%8E%E8%B5%84%E4%BA%A7%E4%BB%A3%E7%A0%81%E5%BA%93%E6%80%BB%E8%A7%88.md) | 作者描述文档宿主与不同展示位置，并讨论自有文档格式；没有因此提供可直接替换本项目的完整编辑器 | 同一文档内容与视图位置分开，稳定引用由现有成果模型拥有；不引入未核验的专有格式、WASM 编译器或空的文档宿主层 |

### 对合并方案的具体修正

1. **补充身份边界。** 消息中的内容 ID、成果加固定版本、视图恢复位置分别表达。同一成果可被多轮引用，不能用成果 ID 充当每条内容的唯一 key。这是结合本项目多轮数据关系作出的设计推论，并非该仓库已提供的通用协议。
2. **补充发送期间的输入保护。** 当前桌面输入已有重复提交锁，手机控制器已有提交 scope；接受后清理草稿的逻辑仍需验证等待期间的新编辑。首期在原 owner 中加入提交快照及条件清理，覆盖延迟返回与跨会话情形，不创建离线队列。
3. **补充单一编辑实例和资源上限。** 内联摘要与展开视图共享资源引用；未保存编辑由一个活实例拥有，纯查看状态可以恢复。不把“保留状态”实现为永久挂载所有历史 iframe。
4. **补充组合与视觉职责。** 页面负责绑定，流负责顺序，叶子视图展示内容并发出动作，输入区承接可见引用。轻量正文、结构化卡片和深度编辑使用不同空间层级；动作与可用能力保持一致，不因参考组件存在就增加模型参数、Token 圆环或未接入按钮。
5. **补充增量与失败语义。** 稳定内容身份贯穿流式更新；不完整交互数据不可提交，展示异常只影响相应内容。上下文与版本必须通过行为断言验证，不能只凭截图判断正确。

最终建议是先完成现有组件之间的闭合工作链路，再根据真实用例选择生成式渲染。文档中新增的类型、组件职责和发送约束均为待确认设计；没有修改业务源码或宣称已实现这些能力。

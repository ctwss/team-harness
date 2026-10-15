---
kind: reference
status: implemented
---
# 共享 mock 业务模型

model.ts 是两端唯一业务实现，experience.ts 提供跨端动作类型、待处理计数和只读文件样例，i18n.ts 拥有类型化简体中文文案。后台由 Cordis 提供服务，移动 App 持有相同模型；UI store 只保存选择、草稿、搜索和面板状态。icons.ts 是统一 SVG 路径的唯一来源，保留业务 IconName，桌面内联渲染，手机生成深浅主题与语义颜色资源；Team Harness 标识独立维护。常规图标采用 Lucide（ISC）；项目符号从参考 SVG 按 18→24 坐标归一化，源路径、SHA-256 与私有演示许可记录在 visual/asset-sources.json，不声明其公开再分发权。visual/design.json 拥有主题、系统字体和动画规格，visual.css 由 scripts/build_visual_assets.mjs 生成；客户端副本不可手改。home-art.ts 仅适配 Web，复用本地插画层与核实的几何和时间轴，负责可逆播放、页面隐藏、减少动效及销毁。typing.ts 管理本地 lottie-web 三点加载播放器。web-ui.ts 隔离 Web 视口、焦点与缓存路由适配，不表示这些 DOM 能力已通过原生 UTS 验证。

## 操作和状态

DemoModel 提供异步 create、stop、retry、followup、approve、bot、machine、connectionFailure、addConnection、prepareRuntime、control、feedback、revise、deploy、message、share、revoke、theme、reset。输入非空且最长 2000 字符；创建任务要求 Bot 已启用、机器已连接且存在匹配并已准备的运行时。相同内容、Bot 与机器的活跃任务重复创建返回同一身份。

正常任务按时间戳约 8 秒完成，分为等待、执行、待审核和已审核，也可失败或停止。首次失败场景确定在中间步骤失败，重试递增 attempt 后成功。结果按 task/attempt 固定身份去重，审核不修改已创建的分享快照。任务讨论通过 taskId 关联，团队讨论中的 @Bot 为文字交接展示，不触发真实 Agent 调用。

批注绑定 artifactId 和受控位置；revise 批量提交并返回唯一修订任务，完成后关联上一成果、生成递增版本、处理对应反馈。预览变化来自本地确定性样例，不执行输入代码。旧版内容和已生成分享快照保持不变，审核限定当前成果，已被修订的版本不再进入待处理列表。

runtimes 是“机器 + Agent 工具”的唯一运行时集合，机器连接与工具准备状态分别保存；runtimeFor、executionBlock 和 preferredMachine 统一拥有匹配和选择规则，UI 与业务操作共用。添加连接按主机和目录复用 Machine，同款工具不重复创建 Runtime；增加另一款工具复用该机器。输入只接受演示元数据，不执行安装或连接命令。任务保存 runtimeId，旧 schema 1 数据根据原机器与 Bot 提供方推导已有种子运行时，不重置原任务。

机器 connected 与任务 status 分别保存。连接失败不取消任务；control 请求记录暂停时间，接管后交还时扣除暂停时长，防止在人工处理期间提前完成。创建和重试要求机器连接且未被接管。

业务键为 team-harness.demo.v1，包含 schema 与 revision；旧 schema 1 数据缺少本次新增字段时按默认值补齐，不清空任务和分享。浏览器 localStorage 是当前演示数据权威；同源 storage 事件同步标签页。每个客户端 App 持有一个模型，页面只管理自己的订阅，切页不中断业务调度；刷新根据时间戳恢复，所有页面关闭后没有后台任务执行进程。模型本身支持可控时钟及禁用自动定时器，供确定性测试使用。

分享携带校验过的纯数据快照，渲染不会执行输入代码；接收浏览器没有源浏览器数据库。撤销仅影响创建它的本地数据，不提供跨设备撤销、到期或身份授权。任务成果下载为实际 Markdown 文件，临时对象 URL 在下载后释放。

## AI 对话与本地附件

chat.ts 的 presentConversation 从任务父链只读投影连续轮次、逐步回复，以及每轮有序的 plan/artifact/plugin/retry 尾部贡献；旧轮成果保留，计划与重试仅属于当前轮。taskActivity 只呈现本轮实际发生的创建、运行、接管、停止、失败与完成事件，不把调度器内部四个时间刻度伪装成计划。model.ts 的 conversationWork 保存可选目标、计划修订版和待办：演示规则根据较复杂请求生成，简单问答不生成目标、计划或成果卡片；后续同一链的请求可修订计划，成果完成后对应待办完成。目标可暂存与继续；这只改变目标展示状态，不暂停底层演示调度。双端读取同一份本地状态，旧 schema 1 数据缺少该字段时为预置对话补上示例目标，其余会话保持无计划，不重置原任务和成果。每轮用户消息仍为 Task.prompt，后续消息通过 parentTaskId 接续前文；Task.answer 由同一 mock 定时器逐步显示，停止和失败保留当前内容，重试清空后重新生成。文本附件摘录与元数据留在当前浏览器，文件面板聚合会话附件；插件面板是前端演示视图，只将建议填入输入框，用户决定是否发送。这里没有真实模型、插件运行时或 DSH Backend Session，也不表示模型执行了输入指令。

附件最多 5 个、单个 20 MB，支持 TXT、Markdown、CSV、JSON、日志、图片和 PDF；文本最多读入 4000 字，图片和 PDF 只保存名称、大小和类型，不识别内容。附件信息及文本摘录与对应 Task 在当前浏览器保存，原始文件、图片字节和对象 URL 不进入持久化。readChatFiles 先完成整批验证再返回结果，重复文件去重；未发送附件属于 UI 草稿。正文不执行原始 HTML 或脚本，安全 HTTP(S)/mailto 绝对链接可由用户打开。桌面复用 DSH MarkdownText，移动 Web 使用 markdown.ts 的 CommonMark/GFM 纯数据树，引用链接收集嵌套定义并采用首个同名定义；移动图片仅显示替代文字，桌面保留 DSH 的标准 Markdown 图片行为。两端复用相同读取、校验和回复规则；浏览器复制适配在 web-ui.ts，兼容局域网 HTTP 的本地选择复制，并在不可用时提供明确提示。

conversationKey 将同一任务父链映射到稳定的草稿作用域，未开始的对话使用 `new`；草稿与未发送附件由客户端各自保存，切换会话时不带入另一会话，重置演示数据时清空。conversation-panels.ts 定义平台无关的对话贡献数据及可撤销注册表，surfaces 指定 inline/panel，actions 仅允许 draft；每个 resolver 抛错时返回 notice，其他贡献仍可呈现。注册表统一拥有 resolve 与失败诊断；失败按插件与轮次保留在所属注册表的内存中，不受其他注册表的解析或卸载影响，可由 getFailure(pluginId, taskId) 取得原始原因；控制台只记录错误码及插件/轮次 ID，同一持续失败不重复刷屏。异常正文不进入展示、持久化或控制台；对应轮次恢复或贡献卸载后清理诊断。示例审阅贡献只生成展示文字和可插入的草稿建议，不运行插件动作。桌面 Cordis 插件注册该贡献，移动端在 App 作用域注册同一贡献并各自渲染。

## 边界与检查

home-art.ts 共享参考的 2000ms 归一时间轴和 13 条图层轨道。鼠标悬停与键盘焦点共同决定目标，移出鼠标时仍保留键盘焦点的展开状态；反复进出从当前进度继续。触摸 pointerenter 不触发悬停动画，减少动态效果变化、可见性暂停和卸载均释放或恢复所属动画。设计变量另维护编辑器静态/聚焦边框、柔和阴影和菜单阴影，避免与普通输入或卡片边框混用。

远程机器、Agent、应用、存储、队列和发布全部模拟；不需要真实凭据、API Key、网络业务接口或其他进程。没有多用户数据库、锁或事务，当前重复处理不构成生产并发证明。

```sh
node scripts/test_model.mjs
```

在项目根目录执行，测试使用本项目后台工具链中的 esbuild，不安装测试服务。前端行为另由 scripts/verify_demo.py 验证，范围见 [验证策略](../../docs/testing.md)。

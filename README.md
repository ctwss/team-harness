---
kind: reference
status: implemented
---
# Team Harness

以统一助手为入口的多 Agent 工作空间：直接提出目标，按需查看分工与执行过程，在同一对话中预览、修改和交付成果。

当前交付为两端静态 Web 演示。交互参照本地 Manus 固定版本源码，采用统一助手首页、按需展开的协作过程和独立成果预览：系统 UI 字体、展开时 300px 侧栏与 48px 标题栏、折叠时 68px 侧栏与 40px 窗口栏、768px 主内容和 22px Composer；保留 Team Harness 品牌与业务能力，本轮配置与长期能力管理分别可达。后台运行真实 DSH 的 React、Cordis、动态 Modules、Renderer、Slots 和 store；手机由启用 Vapor 的 uni-app x 工程编译，当前 Web 输出为 VDOM。全部业务由共享浏览器 mock 模型提供，没有业务后端、模型、SSH 或基础设施接入。

## 打开演示

后台：[局域网工作台](http://10.0.0.100:3004/desktop/)。移动端：[局域网移动演示](http://10.0.0.100:3004/mobile/)。服务监听 0.0.0.0:3004，端口占用时直接报错。

从工作空间侧栏或手机抽屉访问对话、成果、自定义与设置；待处理显示需要人工处理的事项。输入需求或添加本地附件后进入人与 Bot 共用的连续对话，回复逐步显示；简单问答保持纯对话，较复杂请求按需展示演示目标、可修订计划和待办。桌面侧栏与手机全屏面板可查看计划、会话文件和演示插件，插件建议先进入输入框由用户发送。底层 mock 的执行约 8 秒完成，可停止、重试、继续完善、审核、预览和下载。成员详情展示分工与协作关系；运行环境展示本机与远程机器上的独立运行时，可添加演示连接、准备 Agent 环境并从指定位置派发任务；文件、日志、屏幕及人工接管保留在环境详情。对话通过唯一输入框续聊，顶部可查上下文、参与成员与协作分工，成果主动点击后预览并批注，交回 Bot 后生成关联新版本，保留旧版内容；待处理入口聚合审核、失败与接管事项。团队 Bot 可启停，运行时按机器和 Agent 工具区分，连接可模拟断开与恢复，基础设施可模拟发布；分享链接携带固定成果，可在独立浏览器展示。自定义中的连接器展示外部应用与 MCP/API 样例，输入框可选择本轮启用项；所有连接均为本地模拟。设置提供深浅主题、失败及空数据场景和重置。

数据只存于当前浏览器；同源标签页共享本地数据，不同设备没有实时共享数据库。分享撤销仅在创建它的浏览器生效。关闭所有页面后没有后台执行进程，重新打开时按时间戳计算模拟进度。

当前 HBuilderX Web 编译输出 VDOM；开启 Vapor 不等于 Web 使用原生 Vapor 渲染。原生构建、性能和生产权限尚未验证。范围与限制见 [演示范围](docs/demo.md)。

## 构建与验证

在本目录运行：

```sh
make check-fast
make verify-changed
make build-demo
make serve-demo
make verify-smoke
make verify-demo
```

构建依赖固定只读的本地 DSH 检出、宿主 Node 工具链、后台依赖和现有 HBuilderX；版本要求和独立安装说明见 [开发指南](docs/development.md)。当前后台复用既有依赖缓存，未修改参考仓库。

生成目录为 dist/desktop 和 dist/mobile；两者均包含本地资源和第三方许可，可复制整个 dist 到普通静态服务器运行，无需 Node 应用服务器、API Key 或后端。当前预览使用 Python 标准库静态服务。源码构建仍需参考检出；最终运行不需要。

浏览器验证使用独立临时端口与独立浏览器会话，不修改用户预览数据。日常先运行 `make check-fast`（文档、模型、UI 契约和严格类型检查）；`make verify-changed` 根据改动选择专项；完整回归只在合并、夜间或发布前运行。检查结果和截图位于 reports，范围见 [验证记录](docs/verification.md)。

## 源码与文档

- [后台客户端](apps/desktop/README.md)：DSH 启动、插件、主题与展示组件。
- [移动客户端](apps/mobile/README.md)：uni-app x 页面、列表与生命周期。
- [共享 mock](packages/demo/README.md)：业务数据、异步操作、确定性场景与字典。
- [复刻度推进循环](docs/loop/fidelity-loop.md)：按组件族逐轮推进的定时任务设计、提示词结构与运行方式。
- [产品需求](docs/product.md) → [架构](docs/architecture.md) → [实施路线](docs/roadmap.md)。
- [文档索引](docs/README.md) → [参考依据](docs/references.md) → [兼容边界](docs/compatibility.md)。

开发规则见 [AGENTS.md](AGENTS.md)，许可见 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)。其余标为 design 的契约描述后续真实平台目标，不表示已接入服务。


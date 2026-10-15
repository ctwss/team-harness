---
kind: reference
status: design
---
# 架构

本页描述目标系统的职责与组合关系。Team Harness 的业务由团队服务拥有，DSH 提供智能体内核，执行适配器连接远程环境，基础设施适配器连接已有平台，客户端以同一授权边界访问业务。

## 当前静态阶段

后台浏览器运行真实 DSH Modules、Loader、Renderer、Slots 与 store，业务服务由本地 mock 插件提供；移动浏览器运行 uni-app x 的 Web 构建，通过独立适配入口使用同一 mock 业务实现。两端不启动真实 Host/Agent 或平台服务。页面与本地状态要求归属 [demo.md](demo.md)，以下系统组合是后续接入目标。

## 系统组合

```mermaid
flowchart LR
  Web["Web 工作台：DSH Client 插件"] --> Team["团队服务：项目、Bot、Task、Run"]
  Mobile["uni-app x 原生移动端"] --> API["团队 API 与事件适配"]
  API --> Team
  Team --> Exec["执行适配：DSH / 外部 Agent"]
  Exec --> Machine["远程 Runtime"]
  Team --> Infra["基础设施适配器"]
  Infra --> Platform["已有基础设施平台"]
  Exec --> Delivery["成果、预览与分享服务"]
  Delivery --> Web
  Delivery --> API
```

这是逻辑职责图，不是进程数量或部署声明。团队服务是否与 DSH Host 同进程、持久化实现以及公开认证方式属于 [待定决策](decisions.md)。基础设施已有的资源治理继续由其服务拥有。

## 数据权威

| 数据 | 唯一权威 | 其他模块持有的内容 |
| --- | --- | --- |
| 成员授权、项目、Bot、Task、Run、讨论 | 团队服务及其持久化 | 受限查询投影和引用 |
| DSH 或外部 Agent 的原生会话 | 对应 Backend | 与 Run 关联的不透明会话引用 |
| Machine 身份、Runtime 登记、执行绑定 | 机器与执行服务 | 能力快照、版本及授权引用 |
| Artifact Revision 内容 | 成果存储与成果服务 | 固定版本和内容摘要 |
| Preview 与 Share Grant | 成果服务 | 经授权的访问结果 |
| 基础设施组织、资源、部署及 Operation | 基础设施服务 | 显式映射和版本化安全投影 |
| 草稿、过滤器、面板、导航 | 各客户端 | 本地交互状态 |

客户端不复制服务端业务实体为另一套长期真相。缓存失效和断线恢复重新读取权威快照。原生会话完整历史保留在 Backend 中，团队讨论只保存产品讨论及显式导入的交付信息；需要原始证据时通过授权引用获取。

## DSH 扩展

沿用 DSH 的 profile、Cordis Loader、服务注入、声明式 store、Host/Client API 和 Slots。团队、机器、基础设施与成果作为拥有明确生命周期的插件或服务接入；普通组件通过 props 和绑定 hooks 获取数据，不持有 Host Context。

DSH 自带实验性 Agent Teams 与产出物机制。实施前先评价它们的复用范围：单次 Root Session 的团队与任务不自动等同于长期工作区 Bot；产出物路径声明不自动等同于已经冻结的成果字节。调查依据见 [参考资料](references.md)，类型细节由相应上游子系统文档负责。

新增行为使用公开扩展接口，不重写 agent loop、模块引擎、Renderer 或基础框架。注册、监听、流、定时器、对象 URL 与进程句柄有明确 owner；卸载撤回贡献并等待必要的执行收尾。业务 Run 的停止与 UI 插件卸载分别由 [执行契约](subsystems/execution.md)定义。

## 跨模块流转

团队服务接受用户任务，验证项目、Bot、Runtime 和当前权限，创建 Run 后调度执行。执行适配器保存原生会话引用并提交带 Run 身份的有序事件。成果服务读取受控交付内容，冻结 Revision，再准备 Preview。审核固定 Revision，展示与分享读取该版本。基础设施操作通过自身授权和 Operation 接口推进，不由 UI 或模型直接修改资源状态。

团队 API 与 DSH 内部 Typert API 是两种边界：内部插件可以使用已验证的 DSH Remote；移动端和公共集成使用版本化、可生成客户端的团队契约。共享 schema 与作用域映射由 [接口约定](contracts.md)负责，不暴露内部 Context 或任意 RPC。

## 阅读下一层

[团队](subsystems/teams.md)、[执行](subsystems/execution.md)、[机器](subsystems/machines.md)、[基础设施](subsystems/infrastructure.md)、[成果](subsystems/artifacts.md)和[客户端](subsystems/clients.md)分别定义自己的语义。[安全](security.md)定义跨领域授权，[兼容](compatibility.md)定义组合验证。


---
kind: reference
status: design
---
# 子系统契约索引

子系统文档定义对象归属、操作、状态、失败与清理责任；不重复架构图或上游 API 目录。术语先查 [glossary.md](../glossary.md)，跨模块组合查 [architecture.md](../architecture.md)。

| 子系统 | 拥有的语义 | 不拥有的语义 |
| --- | --- | --- |
| [teams.md](teams.md) | Workspace、Project、Bot、Squad、讨论、审核与记忆授权 | 原生会话执行和基础设施管理权限 |
| [execution.md](execution.md) | Task、Run、调度、会话引用、事件顺序、取消与恢复 | 模型内部会话格式、基础设施 Operation |
| [machines.md](machines.md) | Machine、Runtime、身份、绑定、工作目录、执行位置 | 租户身份提供方和应用部署生命周期 |
| [infrastructure.md](infrastructure.md) | 平台适配、组织映射、资源引用及 Operation 关联 | 已有平台内部状态机或 SDK 细节 |
| [artifacts.md](artifacts.md) | 成果版本、Preview、审核输入、展示与 Share Grant | 任意 Host 插件执行权限 |
| [clients.md](clients.md) | Web 插件组合、移动端呈现、交互状态与恢复策略 | 业务持久化和副作用授权 |

[接口约定](../contracts.md)拥有请求和事件传输；[安全边界](../security.md)拥有跨领域授权规则。源码产生后，每个模块 README 记录真实入口、配置、限制和已验证操作；本索引只导航到该 owner。


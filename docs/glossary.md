---
kind: reference
status: design
---
# 术语

本文定义 Team Harness 的稳定领域词汇。表中对象是设计概念，不代表已存在数据库表或公开 API 类型。

| 术语 | 含义 |
| --- | --- |
| Organization | 身份或基础设施系统中的组织边界；与本项目工作区的映射必须显式建立 |
| Workspace（工作空间） | 团队业务隔离与成员访问边界，包含项目、Bot、任务和成果；当前静态演示只展示一个空间，不代表已实现隔离 |
| Project | 关联目标、仓库、上下文、执行位置与成果的业务单元 |
| Member | 经过认证的人类工作区成员 |
| Bot | 长期团队身份，保存名称、角色、指令、能力授权和执行绑定 |
| Squad | 人和 Bot 的协作分组；负责人用于协调，不自动取得其他成员权限 |
| Agent Backend | 执行提供方，例如 DSH 或其他 Agent CLI 的适配实现 |
| Model Route | 某个执行提供方可使用的模型选择；不假定所有 Backend 共用 DSH 模型配置 |
| Machine | 经过登记、身份验证并受授权管理的物理机或虚拟机 |
| Runtime | Machine 上某款 Agent 工具或配置的执行环境，声明 Backend、能力、工作目录及版本；同机可有多个 Runtime |
| Execution Binding | Bot 或 Run 到 Runtime、项目目录及授权范围的显式绑定 |
| Task | 用户可审核的工作目标，可包含多个顺序或有依赖关系的 Run |
| Run | 对某个 Task 的一次执行尝试，固定 Backend、Runtime、上下文与授权引用 |
| Native Session | 执行提供方拥有的原生会话；以 Backend 与不透明会话 ID 一起标识 |
| Conversation | 工作区内人与 Bot 的讨论记录；不等同于原生模型会话日志 |
| Artifact | 有稳定业务身份的成果，关联项目、Task 和来源 Run |
| Artifact Revision | 不可变的成果内容版本，记录内容摘要和来源证明 |
| Preview | 某一成果版本的隔离查看或运行环境，有独立生命周期 |
| Showcase | 面向接收者的效果展示组合，包含选定成果版本及说明 |
| Share Grant | 对固定展示或成果版本授予的访问范围、期限和撤销状态 |
| Resource Binding | 基础设施提供的逻辑资源引用及授权边界；不是原始连接字符串 |
| Approval | 针对具体动作、目标与内容摘要的人类授权，不是永久管理员身份 |
| Operation | 基础设施拥有的真实副作用操作；不等同于 Agent Run |

关系原则：一个 Bot 可以按策略选择执行位置；每个 Run 固定一次绑定。一个 Task 可以重试或继续而产生新 Run，历史 Run 保留原生会话归属。Artifact 的展示和分享固定到 Revision，不跟随可变工作目录。机器在线不等于 Runtime 具备某个 Agent 能力。


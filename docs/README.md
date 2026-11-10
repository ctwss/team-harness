---
kind: reference
status: docs-only
---
# 文档索引

本文按读者任务组织 Team Harness 文档。先理解目标，再阅读相关边界；无需一次加载整个目录。

## 产品与设计

| 文档 | 唯一主要职责 |
| --- | --- |
| [product.md](product.md) | 用户目标、需求编号、核心旅程与首期范围建议 |
| [demo.md](demo.md) | 当前双端静态演示的技术、页面、mock 与交付范围 |
| [glossary.md](glossary.md) | 稳定领域术语与身份关系 |
| [architecture.md](architecture.md) | 系统组合、职责、数据权威和跨模块调用方向 |
| [decisions.md](decisions.md) | 已确定方向、暂定建议与实现前须解决的选择 |
| [roadmap.md](roadmap.md) | 依赖顺序、最小完整切片与各阶段验收条件 |
| [Manus 复刻执行方案](manus-replication-execution.md) | 报销长会话、组件实现顺序、可重放参考和状态覆盖验收 |
| [组件复刻修正方案](replication-correction-plan.md) | 全量 260 符号的修正批次、验收口径、偏差登记与里程碑 |
| [当前条件下的最佳复刻方案](replication-best-plan.md) | 可用资产、做不到的部分、三层证据策略、批次与止损 |
| [会话内容与交互合并设计](conversation-ui-design.md) | 会话渲染、上下文引用和关联视图的合并设计与首期实施范围，包含阅读前后记录入口 |
| [前端设计架构](frontend-architecture.md) | 三个目录、四条默认、门禁取舍与升级触发器；刻意保持最少结构 |
| [Claude 组件对照审查](claude-components-comparison.md) | 优化前的组件、布局与交互证据，区分官方能力和第三方复刻 |

## 契约

| 文档 | 唯一主要职责 |
| --- | --- |
| [子系统索引](subsystems/README.md) | 领域契约导航 |
| [contracts.md](contracts.md) | 跨客户端接口、错误、幂等和事件传输约定 |
| [security.md](security.md) | 主体授权、凭据、审批、隔离和审计边界 |
| [compatibility.md](compatibility.md) | 上游组合、客户端和第三方 Agent 的兼容验证要求 |

## 开发与依据

| 文档 | 唯一主要职责 |
| --- | --- |
| [development.md](development.md) | 当前可执行的文档维护步骤和代码接入前置条件 |
| [验证记录](verification.md) | 当前状态与工具链事实、本轮执行检查和未验证限制；2026-10-15 至 11-01 的条目见[历史验证记录](archive/verification-history.md) |
| [后台模块](../apps/desktop/README.md) | 真实框架启动、插件及后台页面入口 |
| [移动模块](../apps/mobile/README.md) | 实际 Web 编译、页面与原生边界 |
| [共享 mock](../packages/demo/README.md) | 当前业务操作、持久化与恢复行为 |
| [testing.md](testing.md) | 需求验收映射、UI 迭代闭环、证据要求与测试分层 |
| [references.md](references.md) | DSH 文档经验、参考资料来源、许可和调查限制 |
| [reference-snapshot.json](reference-snapshot.json) | 参考检出版本、工作树状态和所读文件摘要 |
| [AGENTS.md](AGENTS.md) | 此目录的文档写作和维护规则 |


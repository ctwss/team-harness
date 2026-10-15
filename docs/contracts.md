---
kind: reference
status: design
---
# 接口与事件约定

本文定义待实现的跨客户端团队契约，下面的操作名和载荷是设计草案，不是已经存在的 HTTP 端点或 SDK。实现时由单一 schema 生成 OpenAPI/客户端类型，并以契约测试核对；DSH 内部 Remote 保留其上游类型权威。

当前静态演示以共享 mock 异步接口提供这些业务语义，不开发 HTTP 后端，也不承诺本地保存具有生产事务或权限保证；范围见 [demo.md](demo.md)。

## 入口与作用域

客户端认证方式见 [D06](decisions.md)。服务端构造 Actor、成员权限和授权上下文；客户端提供的 Bot、组织、工作区或角色字段不能充当身份证明。

Workspace 选择与资源访问分别校验。读写都核对对象真实归属，不仅校验输入 ID；Runtime 上报还校验该 Runtime 与当前 Run claim 的关系。基础设施映射在 adapter 边界再次校验。

| 操作族 | 草案操作 | 接受或读取结果 |
| --- | --- | --- |
| 团队 | bot.configure、conversation.send、task.assign | Bot 版本、消息接收记录或 Task 版本 |
| 执行 | run.create、run.cancel、run.retry、run.continue | 同一请求的接收记录及 Run 引用 |
| 机器 | machine.register、runtime.bind、runtime.inspect | 身份登记、绑定版本或安全能力投影 |
| 基础设施 | infrastructure.inspect、infrastructure.request | 授权观测或平台 Operation 引用 |
| 成果 | artifact.freeze、preview.prepare、showcase.select | 固定 Revision 或准备操作引用 |
| 分享 | share.create、share.revoke、share.resolve | Share Grant 或当前获授权的展示结果 |

每个 operation 有明确输入 schema、权限、返回类型和失败语义，不提供执行任意方法名或无 schema payload 的万能 RPC。

## 命令接受与幂等

有副作用的请求使用稳定 requestId，并包含作用域、操作、目标、规范化 payload 摘要和必要的 expectedVersion。相同请求身份与相同内容返回原接受结果；相同身份但内容不同返回 idempotency_conflict。重试沿用身份，不由刷新页面自动产生新请求。

接受记录与领域状态在同一可持久化边界提交。返回 accepted 仅表示任务已接受，不表示已经执行成功。HTTP 202 可用于异步接受；具体路由与完整状态码在实际 schema 中确定。

以下 JSON 仅演示字段职责，不能发送给现有服务：

```json
{
  "schemaVersion": "team.v1-draft",
  "requestId": "example-request-001",
  "scope": { "workspaceId": "example-workspace" },
  "expectedVersion": 4,
  "operation": "run.create",
  "payload": {
    "taskId": "example-task",
    "botId": "example-bot",
    "runtimeId": "example-runtime"
  }
}
```

## 查询与事件

查询支持有界分页、稳定排序和作用域过滤。Task/Run、Runtime、Artifact/Preview 和基础设施 Operation 各自保留领域状态；API 不把它们压成一个含糊的 running 字段。

持久事件包含 schemaVersion、eventId、streamId、连续 sequence、作用域、对象 ID、对象版本、时间和类型化 payload。客户端保存最后已应用游标；快照记录对应水位，随后补齐事件。重复序号与同一内容去重，内容不一致或缺口不能静默跳过。

实时传输优先评估标准 HTTPS 与 WebSocket 或 SSE，由同一契约服务提供。持久日志和快照是恢复依据，传输本身不是。暂态渲染 chunk 使用独立流标识，不推进持久游标。游标失效或权限变化时清理旧投影并重新查询获授权的快照。

Runtime 与基础设施回调使用单独的受限入口，不复用人类管理员权限。上报的状态仍经当前 claim、代次、对象归属和领域转移校验后才能提交。

## 错误与能力

| 错误 | 客户端含义 |
| --- | --- |
| invalid_request | 输入不符合 schema，可定位到安全字段 |
| access_denied / not_found | 无权或不存在，按防枚举策略展示 |
| version_conflict | 状态已改变，回读后由用户决定下一步 |
| idempotency_conflict | 请求身份已用于其他内容，不能自动重试 |
| capability_unavailable | 当前 Backend 或 Runtime 不支持操作 |
| dependency_unavailable | 必需服务不可用，说明可恢复前置条件 |
| result_unknown | 副作用或收尾结果不明，查询原记录并核对 |
| rate_limited | 超出已声明限额，按有界退避恢复 |

错误只返回可公开的 code、关联 ID 和安全描述；不返回原始异常、物理凭据或日志全文。Backend 的能力声明必须版本化，并分别说明取消、恢复、运行中补充、日志、用量和成果能力。客户端版本变化不能默默提升授权。

## 版本演进

加入可选字段时提供兼容默认或明确未知值；改变已有语义时更新 schema 版本和迁移约定。协议协商拒绝无法安全解释的核心版本，未知可扩展事件只有在明确允许忽略时才跳过。客户端、Runtime 与 adapter 的相邻版本需要 [兼容验证](compatibility.md)，实现前不发布未经测试的公共 API。


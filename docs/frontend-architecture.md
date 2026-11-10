---
kind: reference
status: design
---

# 前端设计架构

本页定义前端**最少需要**的结构。系统组成见 [architecture.md](architecture.md)，双端页面与 mock 范围见 [demo.md](demo.md)，验收映射见 [testing.md](testing.md)，对话内容设计见 [conversation-ui-design.md](conversation-ui-design.md)。本页刻意不定义组件清单、不新增门禁，也不复制后端契约。

## 一句话

三个目录、四条默认、零新增门禁；只有出现第二次同类问题，才允许加结构。

## 从三个问题推出结构

**问题一：界面的本质是什么。** 界面是 `f(快照, 意图)`。所以真正需要共享的只有三样东西：领域规则、文案、视觉令牌。组件、样式结构、手势都不必共享。

**问题二：两端为什么不同。** 不是设计不同，是平台不同（React 组件树 vs uni-app 页面栈）。标记重复是平台的产物，抽一层"通用渲染"只会同时得罪 DOM 可访问性和原生手势。可共享的是行为与投影函数，不是渲染树。

**问题三：改动以什么为单位发生。** 以一个案例（一族组件、一个页面状态）为单位，而不是以"层"为单位。按层放代码会让一次改动横跨四个目录，这正是复杂度来源。

由此得到唯一需要的结构：

```text
packages/demo/        规则 + 文案 + 令牌 + fixture（纯函数，无 DOM）
apps/desktop/         React：features/<案例>/{Component.tsx, Component.module.css, fixture.ts}
apps/mobile/          uni-app：components/<案例>/*.vue，pages/ 只做路由
```

四个概念：规则、文案与令牌、桌面视图、移动视图。没有第五个。

## 四条默认

这四条是**默认做法**，不是检查项。违反不需要豁免流程，只需要在评审里说清楚理由。

1. **就近放置**：一个组件的行为、样式、fixture、测试放在同一目录，看一个地方就能改完。[Locality of Behaviour](https://htmx.org/essays/locality-of-behaviour/) 引用 Richard Gabriel 的说法——可维护性的首要特征是"只读一小块源码就能理解它"。
2. **先重复，第三次再抽象**：两端各写一遍是合法的。抽象的成本是"以后每次改动都要穿过它"，只有第三次出现且形状稳定时才值得付。[Avoid Hasty Abstractions](https://kentcdodds.com/blog/aha-programming) 与 [The Wrong Abstraction](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction) 讲的是同一件事：错误的抽象比重复更贵。
3. **先平台后自研**：能用 HTML 解决的不写 hook。展开用 `<details>`，模态用 [`<dialog>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)（自带焦点陷阱与 `::backdrop`），浮层用 [`popover`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover)（自带轻触关闭），布局自适应用[容器查询](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries)，背景隔离用 `inert`。这轮修二维码面板时，`<details>` 的原生 `toggle` 就是正确语义——自己实现只会引入回归。
4. **派生优于同步**：渲染期算出来的，不要再写 effect 去同步一份状态；事件里改快照，渲染里推导视图。见 React 的 [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)。

## 组件怎么写

- 一个组件 = 一个文件 + 同目录样式 + 同目录 fixture。不建 `components/`、`primitives/`、`patterns/` 这样的技术层目录。
- props 只有三种形状：`数据`、`on意图`、`children`。超过三类先怀疑设计，而不是加配置项。
- 状态写进 DOM（`data-state="open"`、`data-status="failed"`），样式只读它；测试与视觉回归也读它。这一条让"样式、测试、双端一致性"共用同一个锚点。
- 组件默认不读全局：页面读快照并下发数据，组件只负责渲染与回传意图。
- 需要替换内部结构时用 `children`，不引入 `asChild`/Slot 机制；真正需要时再引入，不要提前建抽象。
- 文案只经 `text()` 字典，新词条进 `Word` 联合类型——这条已有类型保护，不需要额外规则。

一个够用的展开组件长这样，没有 hook、没有状态、没有焦点管理：

```tsx
<details className={styles.panel} onToggle={event => onOpenChange?.(event.currentTarget.open)}>
  <summary>{label}</summary>
  {children}
</details>
```

## 样式

- 一个 `packages/demo/visual/design.json`，两层就够：语义层（`--surface`、`--text`、`--line`）和局部特例（组件自己目录里的 `--card-pad` 之类）。不引入 DTCG 三级模型与生成管线。
- 默认不写 `@layer`。只有出现"必须靠 `!important` 才能覆盖"时才加一层；级联层是解决冲突的工具，不是目录结构。
- 断点只在页面级（320 / 640 / 1024）；组件内部的响应式用容器查询，让组件在自己的宽度里决定形态。
- 共享样式只放"内容型"规则（markdown、卡片排版、文档预览），不放布局与页面骨架。
- 移动端 `button/input` 与 `uni-*` 的差异继续由构建期 shim 兜底；不为此抽象一套跨端组件。

## 状态

- 一个快照 + 一组命令函数，这已经是现状，不需要换框架。
- 页面通过一个 hook/composable 拿快照；组件不订阅、不缓存、不复制快照。
- 拆文件的触发条件是"难读"而不是"架构应该分层"：单文件超过约 500 行，或一次改动要同时打开三个文件，就按**案例**拆，不按技术层拆。
- 存储继续经端口；新代码不直连 `localStorage`。旧代码 29 处直连逐步收敛，不设门禁——收敛的动力是"顺手改到就改"，不是违规告警。
- 异步资源（二维码、PDF、Office、视频）用组件内的 `idle/loading/ready/error` 四态，加 `AbortController`；不建全局资源缓存。

## 门禁

**保留已经在抓 bug 的检查**：类型与编译（本轮类型门禁抓到 43 处隐式 any）、视觉冻结（抓到我误引入的 CSS 类名冲突）、按需套件（抓到二维码面板回归）、包体预算（防止压缩回退）。这些检查有事故记录，值得留。

**不新增**：分层检查、裸值审计、组件契约门禁、组件 DoD 打分。它们解决的是"如果团队很大可能会发生的问题"，而当前成本立刻支付、收益不确定。

**事故驱动**：同一类问题第二次出现，才加一条检查；加之前先问"能不能删代码解决"。加检查时优先选最便宜的一层——类型能表达的不要写脚本，脚本能表达的不要写浏览器测试。

评审用五个问题代替规则清单：改动能在一个目录里看完吗？这是第三次重复还是第二次？有没有平台原生能力被忽略？状态是算出来的还是同步出来的？失败时用户看到什么？

## 何时才升级

| 触发条件 | 动作 | 不做 |
| --- | --- | --- |
| 单文件 > 600 行或承担 3 个职责 | 按案例拆目录 | 不按"层"拆 |
| 同一段逻辑第 3 次出现 | 移到 `packages/demo` | 不抽组件库 |
| 单个包 > 1.5MB gzip | 先把下一个重依赖移入 chunk（当前候选：KaTeX/结构化幻灯片） | 不做全量路由分包，不重写构建 |
| 同一视觉问题第 2 次 | 补一条视觉用例 | 不建回归平台 |
| 两端行为不一致第 2 次 | 写 1 份共享 fixture + 2 条断言 | 不建契约测试框架 |
| 一个 PR 引入 2 个以上新概念 | 拆小或退回 | 不加抽象层 |

## 与上一版相比删掉了什么

| 上一版 | 现在 | 理由 |
| --- | --- | --- |
| 六层（L0–L6） | 三个目录 | 层数不产生信息，只产生跳转 |
| DTCG 三级令牌 + 三份投影 | 一个 JSON，两层 | 当前没有第三方消费方 |
| 七段 `@layer` | 默认 0 段 | 没有覆盖冲突就不需要级联层 |
| 10 条组件 API 规则 + 8 条 DoD | 4 条默认 + 5 个评审问题 | 规则越多，越靠人记，越容易形式化 |
| 6 个 store 切片 | 1 个，按 500 行拆 | 切片是重构结果，不是起点 |
| 3 个新门禁 + 3 层新增检查 | 0 个 | 先有事故，再有检查 |
| T0–T3 四阶段 | 三步合并与删除 | 迁移应该减少代码，而不是增加结构 |

## 三步落地

1. **停止新增结构**：新组件进现有案例目录，不新建技术层目录、不新建包。这一步零改动，只是约定。
2. **先删，再按需**：实测这个 CJS 插件构建会把动态 `import()` 内联，改写法不会减小包体，所以先删掉没有被用到的负载（按名引入图标、只注册 demo 出现的代码语言）；确实要延迟的重依赖走独立的 chunk——构建产出 ESM 文件、`define` 注入 hash URL、运行时按 `document.baseURI` 解析并缓存，插件里只留几十行 loader。首批把 PDF 与代码高亮移出主包；同一份数据被多个插件需要时，则提升为一个共享 boot 行（例如字典），而不是各自内联一份。验收：`check-fast` 与 `spec_freeze` 不变，`team.ui` gzip 下降。
3. **顺手收敛**：改到哪个组件，就把它的存储读写换成端口、把重复结构合成一次。不做专项搬迁。

验收沿用现有工具，不新增命令：`make check-fast`、`make verify-spec`、受影响族的 `verify_targeted` 套件、`reflow_audit`。

## 代价与边界

这套做法接受重复、接受评审依赖、接受"没有自动分层检查"。它适合当前规模：两个客户端、一个共享领域包、以案例驱动的演示工程。

不适合的场景也写清楚：多人并行且互不认识的团队、跨仓复用、需要审计证据的合规环境——那时再加结构和门禁，并且同样从事故出发，而不是从"最佳实践清单"出发。选择简单结构本身就是一种取舍，[Choose Boring Technology](https://mcfunley.com/choose-boring-technology) 的说法是：把有限的创新预算花在真正差异化的地方，其余部分保持无聊。

## 参考来源

- [Locality of Behaviour](https://htmx.org/essays/locality-of-behaviour/)（Carson Gross，引用 Richard Gabriel）：就近放置的判断依据。
- [AHA Programming](https://kentcdodds.com/blog/aha-programming)（Kent C. Dodds）：Avoid Hasty Abstractions。
- [The Wrong Abstraction](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction)（Sandi Metz）：重复优于错误抽象。
- [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)：派生优于同步。
- [MDN `<dialog>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)、[popover](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover)、[容器查询](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries)：平台优先的三处依据。
- [Vertical Slice Architecture](https://jimmybogard.com/vertical-slice-architecture/)：按案例而非按层组织。
- [Choose Boring Technology](https://mcfunley.com/choose-boring-technology)：创新预算与默认保守。

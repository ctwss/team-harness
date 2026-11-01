# Manus 对话流中的间接对话框入口

本表是已索引组件及所发现目标中 `createAdapter(组件)` 加 `adapter.open()` 的静态调用线索。它不覆盖别名、其他适配器或跨模块调用；职责和状态来自单独记录的源码核查，并不表示已完成全部交互或官方验收。

| 调用入口 | 被打开的组件 | 最近组件族 | 已核查职责 | 状态 |
| --- | --- | --- | --- | --- |
| [TER](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:92979) | [tET](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:92909) | 新任务建议 | 新任务建议详情与开始入口 | 双端本地组件与交互专项通过；真实服务未接入 |
| [TzL](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:98524) | [tzF](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:98365) | 用户消息、引用、上传附件和消息外壳 | 项目指令历史与恢复 | 已实现本地模拟历史、按消息时间选择、恢复确认及权限检查；远端指令未接入 |
| [TVs](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:98647) | [tlS](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:78049) | 用户消息、引用、上传附件和消息外壳 | 游戏模板详情、图片轮播、可选交互预览与提示词入口 | 双端本地模板详情、图片切换、损坏回退及复制提示词已实现；交互游戏与远端模板未接入 |
| [TZw](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:101778) | [Cm](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:10366) | 回复操作、时间、反馈及文件总览 | 会话文件管理和下载模式 | 双端独立弹窗支持日期分组、文件与已记录链接阅读、类型筛选、批量下载和焦点；未记录时间单列，远端获取与原件未接入 |
| [T0v](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103362) | [t$X](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103200) | 项目成果卡 | 网站托管模式或发布成功提示 | 双端已实现首次与更新的模拟发布成功提示；托管模式专属状态及真实发布未接入 |
| [T0v](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103367) | [t$E](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103157) | 项目成果卡 | 网站私有发布成功与访问管理 | 双端模拟成功提示可显示已选范围并返回访问设置；真实分享和权限管理未接入 |
| [T0v](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103391) | [t_5](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103063) | 项目成果卡 | 发布失败详情和修复入口 | 双端已显示记录的模拟错误、复制详情和填入修复草稿；不触发真实发布或发送 |
| [T0G](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103814) | [t0y](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103429) | 项目成果卡 | 项目发布面板的对话框外壳 | 双端已接入本地发布面板及焦点管理；真实发布与完整权限状态未接入 |
| [T6z](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:105862) | [t6F](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:105796) | 会话和连接器配置建议 | 会话指令变更的差异查看 | 双端本地指令差异、修改前后与焦点专项通过；真实项目配置未接入 |
| [T9a](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:107361) | [t9i](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:107274) | 轮次、分段、过程组、摘要和消息动作、回复操作、时间、反馈及文件总览 | 复制含网站的会话前置提示 | 双端根据已记录网站项目与轮次显示提示并打开本地设置，取消及焦点恢复已验证；完整网站文件未保留，复制不可用，完整权限和事件锚点待补 |
| [T9a](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:107438) | [t9i](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:107274) | 轮次、分段、过程组、摘要和消息动作、回复操作、时间、反馈及文件总览 | 复制含网站的会话前置提示 | 双端根据已记录网站项目与轮次显示提示并打开本地设置，取消及焦点恢复已验证；完整网站文件未保留，复制不可用，完整权限和事件锚点待补 |
| [T9a](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:107444) | [t7L](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:107184) | 轮次、分段、过程组、摘要和消息动作、回复操作、时间、反馈及文件总览 | 创建分支前的 Git 工作区检查 | 已按明确的设备检查记录展示当前目录与新工作树的模拟选择及异常状态；保留分支草稿，不访问真实 Git |
| [RtO](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:108975) | [rtM](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:108865) | 数据控制确认和级别变更 | 数据控制变更的详情与确认 | 双端本地文本与文件详情、确认和键盘专项通过；不更改真实数据权限 |
| [rsC](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109461) | [rsg](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109396) | 经验演化、触点确认与会话分支 | 会话记忆查看和编辑管理 | 双端本地摘要、指令与列表管理专项通过；完整布局及真实记忆服务未接入 |
| [RsI](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109489) | [rsC](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109438) | 经验演化、触点确认与会话分支 | 记忆更新记录与记忆入口 | 双端本地变更明细、记忆入口及键盘专项通过；不接真实记忆服务 |
| [Rpa](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:115426) | [ru5](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:114950) | Google 和 Outlook 日历查询、变更确认 | 日历重复规则编辑 | 双端本地频率、间隔、星期及结束规则专项通过；复杂 RRULE 和外部日历未接入 |
| [Ryq](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:119864) | [ryW](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:119780) | Shopify 删除确认 | Shopify 删除确认 | 双端规格详情、模拟确认及焦点专项通过；不连接商店、不执行真实删除 |
| [RDy](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:122619) | [rSK](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:122135) | 项目初始化、项目动作、功能与蓝图 | 连接或创建 Shopify 商店选择 | 双端已支持本地模拟连接或创建选择；不连接外部账号 |
| [RDC](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:122776) | [rDe](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:122286) | 项目初始化、项目动作、功能与蓝图 | 项目功能与能力列表 | 源码九类能力目录已双端实现，与当前方案选项分离并注明未连接服务；真实服务及完整权限未接入 |

## 间接目标的同模块子组件

以下符号从上述间接目标经 JSX 或进一步的对话框适配器静态追踪得到；其中包含图标、包装器及动态组件，未逐项核查。

| 符号 | 父入口 | 最近组件族 |
| --- | --- | --- |
| [YL1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:9617) | W01 (jsx) | 回复操作、时间、反馈及文件总览 |
| [BP1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:9680) | W10 (jsx) | 回复操作、时间、反馈及文件总览 |
| [BB1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:9830) | BP1 (jsx) | 回复操作、时间、反馈及文件总览 |
| [BM1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:9843) | BP1 (jsx) | 回复操作、时间、反馈及文件总览 |
| [Wq1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:10039) | WJ1 (jsx) | 回复操作、时间、反馈及文件总览 |
| [WJ1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:10133) | W10 (jsx) | 回复操作、时间、反馈及文件总览 |
| [W13](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:10228) | W01 (jsx)、Ch (jsx) | 回复操作、时间、反馈及文件总览 |
| [W10](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:10234) | W13 (jsx) | 回复操作、时间、反馈及文件总览 |
| [W01](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:10246) | Cm (jsx) | 回复操作、时间、反馈及文件总览 |
| [Cu](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:10299) | Cp (jsx) | 回复操作、时间、反馈及文件总览 |
| [Cp](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:10342) | Cm (jsx) | 回复操作、时间、反馈及文件总览 |
| [Ch](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:10355) | Cp (jsx) | 回复操作、时间、反馈及文件总览 |
| [Cm](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:10366) | TZw (dialog-adapter) | 回复操作、时间、反馈及文件总览 |
| [EeI](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:28944) | tET (jsx) | 新任务建议 |
| [tlS](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:78049) | TVs (dialog-adapter) | 用户消息、引用、上传附件和消息外壳 |
| [tET](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:92909) | TER (dialog-adapter) | 新任务建议 |
| [tzF](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:98365) | TzL (dialog-adapter) | 用户消息、引用、上传附件和消息外壳 |
| [t_5](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103063) | T0v (dialog-adapter) | 项目成果卡 |
| [TS1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103099) | t$E (jsx) | 项目成果卡 |
| [t$E](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103157) | T0v (dialog-adapter) | 项目成果卡 |
| [t$X](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103200) | T0v (dialog-adapter) | 项目成果卡 |
| [t0y](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:103429) | T0G (dialog-adapter) | 项目成果卡 |
| [T6P](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:105696) | t6F (jsx) | 会话和连接器配置建议 |
| [t6F](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:105796) | T6z (dialog-adapter) | 会话和连接器配置建议 |
| [t7L](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:107184) | T9a (dialog-adapter) | 轮次、分段、过程组、摘要和消息动作、回复操作、时间、反馈及文件总览 |
| [T9t](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:107264) | t9i (jsx) | 轮次、分段、过程组、摘要和消息动作、回复操作、时间、反馈及文件总览 |
| [t9i](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:107274) | T9a (dialog-adapter) | 轮次、分段、过程组、摘要和消息动作、回复操作、时间、反馈及文件总览 |
| [rtM](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:108865) | RtO (dialog-adapter) | 数据控制确认和级别变更 |
| [Rro](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109021) | rsg (jsx) | 经验演化、触点确认与会话分支 |
| [RrB](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109070) | RrM (jsx) | 经验演化、触点确认与会话分支 |
| [RrM](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109105) | rsg (jsx) | 经验演化、触点确认与会话分支 |
| [Rsl](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109323) | Rsf (jsx) | 经验演化、触点确认与会话分支 |
| [Rsf](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109338) | rsg (jsx) | 经验演化、触点确认与会话分支 |
| [rsg](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109396) | rsC (dialog-adapter) | 经验演化、触点确认与会话分支 |
| [rsC](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:109438) | RsI (dialog-adapter) | 经验演化、触点确认与会话分支 |
| [ru5](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:114950) | Rpa (dialog-adapter) | Google 和 Outlook 日历查询、变更确认 |
| [ryW](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:119780) | Ryq (dialog-adapter) | Shopify 删除确认 |
| [RSb](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:122074) | rSK (jsx) | 项目初始化、项目动作、功能与蓝图 |
| [RSQ](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:122106) | rSK (jsx) | 项目初始化、项目动作、功能与蓝图 |
| [rSK](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:122135) | RDy (dialog-adapter) | 项目初始化、项目动作、功能与蓝图 |
| [rDe](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:122286) | RDC (dialog-adapter) | 项目初始化、项目动作、功能与蓝图 |

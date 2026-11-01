# Manus 对话流外部导出：全量静态发现索引

范围是已解析的直接外部导出及各自模块内的静态 JSX；图标、包装器、别名和业务组件混合，未穷举动态和跨模块依赖。明确标识的图标工厂别名仅为自动静态分类，不代表本地图标已经实现；未人工核查不等于未实现，也不等于已完成。

导出 2，去重符号 10，导出解析错误 0，未解析引用 0。

| 外部导出 | 已定位符号数 | 未解析数 | 人工核查 |
| --- | ---: | ---: | --- |
| 187484:AzComponent | 8 | 0 | 表格度量容器所用的配置及上下文提供器，并非单独业务卡；完整样式和尺寸语义待核查。 |
| 21492:ey | 2 | 0 | 通用空状态：表格和列表使用简化空状态，其余按组件类型分派；本地列表有空状态，图形和完整语义待核查。 |

## 模块内符号

| 符号 | 所属导出 | 事件线索 | 人工状态 |
| --- | --- | --- | --- |
| [187484:AEComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:4478) | 187484:AzComponent | — | 组件库配置合并、主题、方向和上下文容器；不是独立业务卡，本地按自有主题实现。 |
| [187484:Ab1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:4328) | 187484:AzComponent | — | 按主题 motion 值提供动效上下文；本地减少动效与完整组件库规则仍需分别验证。 |
| [187484:AzComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:4816) | 187484:AzComponent | — | 表格度量容器所用的配置及上下文提供器，并非单独业务卡；完整样式和尺寸语义待核查。 |
| [187484:IiComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:3278) | 187484:AzComponent | — | 组件尺寸上下文 Provider；非业务卡。 |
| [187484:Ij1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:3364) | 187484:AzComponent | — | 动效参数上下文 Provider；非业务卡。 |
| [187484:ItComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:3270) | 187484:AzComponent | — | 继承和覆盖 disabled 的上下文 Provider；非业务卡。 |
| [187484:RaComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:2314) | 187484:AzComponent | — | 语言与 Modal 语言上下文 Provider；非业务卡。 |
| [187484:av](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:4343) | 187484:AzComponent | — | 返回 null 的空占位组件；非业务卡。 |
| [21492:ex](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-21492.tsx:958) | 21492:ey | — | 通用空状态容器，显示图像、说明和可选内容；本地对应列表有空态，图形与逐调用方语义待核查。 |
| [21492:ey](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-21492.tsx:1011) | 21492:ey | — | 通用空状态：表格和列表使用简化空状态，其余按组件类型分派；本地列表有空状态，图形和完整语义待核查。 |

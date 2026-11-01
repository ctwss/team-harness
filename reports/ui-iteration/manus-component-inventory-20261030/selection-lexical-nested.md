# Manus 对话流外部导出：全量静态发现索引

范围是已解析的直接外部导出及各自模块内的静态 JSX；图标、包装器、别名和业务组件混合，未穷举动态和跨模块依赖。明确标识的图标工厂别名仅为自动静态分类，不代表本地图标已经实现；未人工核查不等于未实现，也不等于已完成。

导出 2，去重符号 4，导出解析错误 0，未解析引用 0。

| 外部导出 | 已定位符号数 | 未解析数 | 人工核查 |
| --- | ---: | ---: | --- |
| 479701:SelectionCommentInput | 2 | 0 | 代码选区修改说明输入；Enter 提交、Shift+Enter 换行、Esc 取消；双端文件摘要专项通过，其他调用方及视觉待核查。 |
| 796048:SelectionToolbarActions | 2 | 0 | 代码选区的引用、修改与取消；双端文件摘要专项通过，其他调用方及视觉待核查。 |

## 模块内符号

| 符号 | 所属导出 | 事件线索 | 人工状态 |
| --- | --- | --- | --- |
| [479701:L13](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-479701.tsx:12) | 479701:SelectionCommentInput | — | 静态发现，待人工核查 |
| [479701:SelectionCommentInput](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-479701.tsx:24) | 479701:SelectionCommentInput | onBlur、onChange、onClick、onKeyDown、onMouseDown、onMouseUp | 代码选区修改说明输入；Enter 提交、Shift+Enter 换行、Esc 取消；双端文件摘要专项通过，其他调用方及视觉待核查。 |
| [796048:I11](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-796048.tsx:9) | 796048:SelectionToolbarActions | — | 静态发现，待人工核查 |
| [796048:SelectionToolbarActions](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-796048.tsx:28) | 796048:SelectionToolbarActions | onClick | 代码选区的引用、修改与取消；双端文件摘要专项通过，其他调用方及视觉待核查。 |

# 对话组件的跨模块引用线索

仅追踪输入索引中的 JSX 成员标签、字面量 `__lazy` 和恢复索引中的模块组；局部遮蔽、变量组件、调用式渲染、动态导入及更深层仍可能遗漏。下表是待核查线索，不是已实现清单。

引用 7 条，其中新增的直接导出候选 2 个。

| 来源组件 | 标签 | 目标导出 | 状态 |
| --- | --- | --- | --- |
| [425727:DialogHeader](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-425727.tsx:146) | `m.IconButton` | [907608:IconButton](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-907608.tsx:11) | direct-export；已在已知索引 |
| [702028:ContextMenuOverlay](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2427) | `ti.DropdownMenu` | [829677:DropdownMenu](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-829677.tsx:44) | direct-export；已在已知索引 |
| [97991:Filler](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-97991.tsx:20) | `o.default` | [187484:nA](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:5942) | direct-export |
| [97991:List](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-97991.tsx:360) | `o.default` | `?:default` | ambiguous-lexical-binding |
| [981480:EAComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:799) | `eM.default` | [187484:i8](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:3845) | direct-export；已在已知索引 |
| [981480:EPComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:744) | `c.default` | [187484:nJ](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:6384) | direct-export |
| [981480:o](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:27) | `l.default` | [187484:AntdIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:5149) | direct-export；已在已知索引 |

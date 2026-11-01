# Manus 视频工作区：模块内静态入口

从动态加载的 `895130:AiVideo` 和人工核实的编辑器根 `NtComponent` 出发，仅递归本模块 JSX 与 jsx/jsxs/createElement。`NtComponent` 经动态包装到达，不能仅靠静态 JSX 找到。这里的符号包含业务组件、图标、包装及外部引用，数量不是独立组件数量；同名遮蔽、回调、跨模块、第三方 SDK 和其他运行时路径尚未穷举。此表只登记发现，不能作为已实现或视觉验收证明。

| 源码符号 | 静态子入口 | 事件线索 | 文案线索 | 状态 |
| --- | --- | --- | --- | --- |
| [IComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:41) | — | — | — | 静态发现；需逐项映射和实现 |
| [Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:64) | — | — | — | 静态发现；需逐项映射和实现 |
| [JComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:77) | — | onClick、onPointerDown、onVisibleChange | Remove | 静态发现；需逐项映射和实现 |
| [EeComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:90) | Component、JComponent | onClick、onDelete、onDragEnd、onDragStart | — | 静态发现；需逐项映射和实现 |
| [EsComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:123) | EeComponent、IComponent | onClick、onDelete、onDrop、onPointerDown、onVisibleChange | Replace content / Library / Close sidebar | 静态发现；需逐项映射和实现 |
| [EFComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:444) | — | onClick | Upload Image / Select from library / Generate | 静态发现；需逐项映射和实现 |
| [EzComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:467) | ETComponent | onClick、onRemove | — | 静态发现；需逐项映射和实现 |
| [ETComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:533) | — | onClick | — | 静态发现；需逐项映射和实现 |
| [EIComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:543) | EFComponent、EzComponent | onChange、onClick、onGenerate、onModelSelect、onMouseDown、onRemove、onSelectFromLibrary、onUploadImages | Regenerate image / Generate image / reference image | 静态发现；需逐项映射和实现 |
| [ELComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:735) | — | — | — | 静态发现；需逐项映射和实现 |
| [ERComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:742) | — | — | — | 静态发现；需逐项映射和实现 |
| [EZComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:777) | ELComponent、ERComponent、EXComponent | onBlur、onChange、onCheckedChange、onClick、onKeyDown、onValueChange | Mode / Fast / Quality | 静态发现；需逐项映射和实现 |
| [EXComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:922) | — | — | — | 静态发现；需逐项映射和实现 |
| [E1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:969) | — | — | — | 静态发现；需逐项映射和实现 |
| [E2Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:978) | E1Component | onClick、onVisibleChange | Upload Image / Select from library | 静态发现；需逐项映射和实现 |
| [E3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:996) | E2Component、EZComponent | onChange、onClick、onPopoverChange、onRemove、onSelectFromLibrary、onUpload、onVisibleChange | Regenerate clip / Generate new clip / Fast | 静态发现；需逐项映射和实现 |
| [E5Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:1184) | E3Component、EIComponent | onClose | — | 静态发现；需逐项映射和实现 |
| [CreativeEditor](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:1238) | — | — | — | 静态发现；需逐项映射和实现 |
| [TwComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:1548) | CreativeEditor | — | Undo / Redo / Edit | 静态发现；需逐项映射和实现 |
| [TNComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2106) | — | onClick | Video exported / Your video is ready. / Done | 静态发现；需逐项映射和实现 |
| [TMComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2192) | — | onClick | — | 静态发现；需逐项映射和实现 |
| [TAComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2206) | TMComponent | onChange、onClick、onSelect、onVisibleChange | Current size / Landscape / Portrait | 静态发现；需逐项映射和实现 |
| [TLComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2245) | — | onClick | Undo / Redo | 静态发现；需逐项映射和实现 |
| [T1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2287) | — | onMouseDown | — | 静态发现；需逐项映射和实现 |
| [TBComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2324) | T1Component、TAComponent、TLComponent | onClick | Exit fullscreen / Fullscreen / Open sidebar | 静态发现；需逐项映射和实现 |
| [TGComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2403) | — | onClick、onDragEnd、onDragStart、onVisibleChange | Title / Headline / Paragraph | 静态发现；需逐项映射和实现 |
| [T6Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2571) | — | onClick | Close | 静态发现；需逐项映射和实现 |
| [T3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2580) | — | onClick、onMouseDown、onVisibleChange | — | 静态发现；需逐项映射和实现 |
| [T4Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2596) | — | onBlur、onChange、onClick、onFocus、onKeyDown、onValueChange | — | 静态发现；需逐项映射和实现 |
| [ReComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:2660) | — | onValueChange | Brightness / Saturation / Contrast | 静态发现；需逐项映射和实现 |
| [RxComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:3341) | — | onClick、onValueChange、onVisibleChange | — | 静态发现；需逐项映射和实现 |
| [RbComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:3482) | — | onClick | — | 静态发现；需逐项映射和实现 |
| [RfComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:3509) | — | onBlur、onChange、onClick | — | 静态发现；需逐项映射和实现 |
| [RvComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:3568) | RbComponent、RfComponent | onBlur、onChange、onClick、onEnable、onKeyDown、onRemove | — | 静态发现；需逐项映射和实现 |
| [RkComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:3820) | — | onClick、onValueChange、onVisibleChange | Intensity | 静态发现；需逐项映射和实现 |
| [RwComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:3966) | — | onClick、onValueChange、onVisibleChange | Intensity | 静态发现；需逐项映射和实现 |
| [RCComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:4123) | RbComponent、RfComponent | onBlur、onChange、onClick、onEnable、onKeyDown、onRemove | Offset X / Offset Y / Blur | 静态发现；需逐项映射和实现 |
| [RNComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:4365) | — | onClick | None | 静态发现；需逐项映射和实现 |
| [RFComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:4393) | RCComponent、RNComponent、RkComponent、RvComponent、RwComponent、RxComponent | onBlur、onChange、onClick、onKeyDown | Border / Shadow / Effects | 静态发现；需逐项映射和实现 |
| [RLComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:4623) | — | onClick | Bring to front / Bring forward / Send backward | 静态发现；需逐项映射和实现 |
| [RRComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:4813) | RFComponent、RLComponent、ReComponent、T3Component、T6Component | onBack、onClick、onClose、onOpenChange、onSectionChange | Adjustments / Basic / Position | 静态发现；需逐项映射和实现 |
| [RZComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:5080) | T3Component、T6Component | onClick、onClose、onOpenChange、onValueChange | Animation / In / Out | 静态发现；需逐项映射和实现 |
| [RYComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:5343) | RNComponent、RbComponent、RfComponent、RvComponent、T3Component、T4Component、T6Component | onBack、onChange、onClick、onClose、onEnable、onOpenChange、onRemove、onValueChange | Background / Border / Basic | 静态发现；需逐项映射和实现 |
| [RQComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:5579) | T3Component、T6Component | onChange、onClick、onClose、onOpenChange | Resize / Current size / Landscape | 静态发现；需逐项映射和实现 |
| [R2Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:5630) | T3Component、T6Component | onBlur、onChange、onClick、onClose、onKeyDown、onOpenChange、onValueChange | Playback speed | 静态发现；需逐项映射和实现 |
| [R3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:5758) | RNComponent、RbComponent、RfComponent、T3Component、T6Component | onBack、onBlur、onChange、onClick、onClose、onKeyDown、onMouseDown、onMouseDownCapture、onOpenChange、onVisibleChange | Text / Color / Font | 静态发现；需逐项映射和实现 |
| [R5Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6106) | R2Component、R3Component、R4Component、RQComponent、RRComponent、RYComponent、RZComponent | — | Basic / Resize / Speed | 静态发现；需逐项映射和实现 |
| [R4Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6155) | — | onClick | — | 静态发现；需逐项映射和实现 |
| [R8Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6168) | R5Component、TGComponent | onClose | — | 静态发现；需逐项映射和实现 |
| [R7Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6235) | — | onClick | Find everything in the Library / Add templates, elements, and stock footage from our library to enrich your video. / Next | 静态发现；需逐项映射和实现 |
| [NeComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6256) | R7Component | onClose、onPrimary、onSecondary | — | 静态发现；需逐项映射和实现 |
| [NtComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6285) | E5Component、EsComponent、NeComponent、NrComponent、R8Component、TBComponent、TNComponent、TwComponent | onCancelExport、onClick、onClose、onDone、onDragEnter、onDragLeave、onDragOver、onDrop、onExport | Generation in progress / Leaving will cancel the current generation. Are you sure you want to leave? / Leave | 静态发现；需逐项映射和实现 |
| [NrComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6478) | — | — | Loading assets, please wait... | 静态发现；需逐项映射和实现 |
| [nn](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6498) | NrComponent | — | — | 静态发现；需逐项映射和实现 |
| [NiComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6503) | — | — | Create a video | 静态发现；需逐项映射和实现 |
| [NyComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6522) | EZComponent | onAnimationComplete、onClick | {seconds}s / {minutes} min / {minutes}m {seconds}s | 静态发现；需逐项映射和实现 |
| [AiVideo](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895130.tsx:6720) | NiComponent、NyComponent、nn | — | — | 静态发现；需逐项映射和实现 |

## 静态未解析引用

`TBComponent.E` (local-binding)、`R4Component.icon` (local-binding)、`T4Component.icon` (local-binding)。

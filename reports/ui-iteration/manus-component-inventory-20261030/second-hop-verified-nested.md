# Manus 对话流外部导出：全量静态发现索引

范围是已解析的直接外部导出及各自模块内的静态 JSX；图标、包装器、别名和业务组件混合，未穷举动态和跨模块依赖。明确标识的图标工厂别名仅为自动静态分类，不代表本地图标已经实现；未人工核查不等于未实现，也不等于已完成。

导出 89，去重符号 216，导出解析错误 0，未解析引用 21。

| 外部导出 | 已定位符号数 | 未解析数 | 人工核查 |
| --- | ---: | ---: | --- |
| 123857:OverrideProvider | 2 | 0 | 基础样式覆盖上下文提供者，不是独立对话卡 |
| 123857:eh | 3 | 0 | Ant Design 菜单包装与焦点接口，调用在表格筛选；本地相应筛选交互尚未完整 |
| 163965:CellStyleToolbar | 21 | 4 | 表格单元格样式工具条；本地结构化幻灯片编辑器尚未实现 |
| 163965:EditableElementFrame | 1 | 0 | 可编辑元素选中、指针及拖动边界；本地结构化幻灯片编辑器尚未实现 |
| 163965:EditorContextMenu | 1 | 0 | 结构化元素上下文菜单；本地结构化幻灯片编辑器尚未实现 |
| 163965:PptChart | 2 | 0 | 按记录数据分派柱、折线、面积、散点和饼图；双端本地已有隔离静态 SVG 预览，悬停、图例交互和编辑仍缺 |
| 163965:PptIcon | 2 | 1 | 本地按 Lucide、Font Awesome 固定版本的目录及别名渲染，未知名称按源码回退首字母；图标版本、阴影与编辑状态仍需统一校准 |
| 163965:PptImage | 2 | 0 | 本地支持有界图片的适配、比例裁剪、椭圆裁切及边框；裁剪编辑、远端原件和完整样式仍缺 |
| 163965:PptPreviewer | 14 | 1 | 结构化页面按背景、文字、形状、图片、图标、表格和图表分派；双端已有有界只读子集，图标和图表仍为占位 |
| 163965:PptShape | 4 | 0 | 本地只读支持矩形、圆角矩形、椭圆、菱形、三角形、平行四边形、六边形、左右箭头和线条，包含部分调整、填充和箭头；其他预设及编辑仍缺 |
| 163965:PptTable | 7 | 0 | 本地只读支持合并单元格、尺寸、表头与交替填色以及逐边框优先级；完整样式、交互和编辑仍缺 |
| 163965:PptText | 7 | 0 | 本地只读支持基础文字、受限行内样式、方向、语言和行内公式；完整字体加载、自适应、链接和编辑仍缺 |
| 163965:ToolbarBorderScopeDropdown | 6 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarBorderStyleSelect | 5 | 2 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarButton | 3 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarColorPicker | 7 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarDropdownMenu | 2 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarDropdownMenuItem | 2 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarFontSizeSelect | 5 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarNumberStepper | 3 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarPopover | 2 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarRowCard | 2 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarSelect | 5 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 163965:ToolbarTooltip | 2 | 0 | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| 187484:dN | 3 | 0 | Ant Design 搜索图标包装，属于表格筛选子项，不是独立业务卡 |
| 187484:pm | 12 | 0 | Ant Design 按钮实现；需随表格筛选调用场景核验交互 |
| 204376:ConnectorFileActionList | 2 | 0 | 按连接器和文件类型列出保存或格式转换动作；真实连接器未接入，本地文件动作仅覆盖部分 |
| 208564:ShareRestrictedTranslation | 1 | 0 | 分享受限说明及反馈链接；本地分享有受限状态，未连接外部反馈 |
| 21492:ex | 1 | 0 | Ant Design 空状态组件；需随表格空结果调用场景核验 |
| 21492:tD | 3 | 4 | Ant Design 输入框实现；需随表格搜索调用场景核验 |
| 214949:s | 1 | 1 | Lucide SVG 图标通用渲染器；本地结构化页通过公开图标目录渲染，版本及视觉待统一核验 |
| 234657:default | 2 | 0 | 组件库复选框包装；本地已有基础选中状态，完整样式和键盘行为待核对 |
| 339618:ArchiveSkillIcon | 2 | 1 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 339618:AttachmentCodeIcon | 1 | 0 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 339618:AttachmentDocIcon | 1 | 0 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 339618:AttachmentEmailIcon | 2 | 0 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 339618:AttachmentExcelIcon | 1 | 0 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 339618:AttachmentImageIcon | 2 | 0 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 339618:AttachmentLinkIcon | 1 | 0 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 339618:AttachmentPPTIcon | 1 | 0 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 339618:AttachmentPdfIcon | 1 | 0 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 339618:AttachmentUnknownIcon | 2 | 0 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 339618:AttachmentVideoIcon | 1 | 0 | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| 380906:FigmaLogoIcon | 2 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| 380962:default | 1 | 0 | 搜索高亮库的 CommonJS 导出；本地搜索高亮具体行为待核对 |
| 387810:e_ | 12 | 0 | Ant Design 树组件；表格筛选树的展开、选择和状态需具体核验 |
| 406857:Confirm | 2 | 0 | 通用确认对话框，支持标题、说明、输入、取消和确认；本地已有确认原语，各调用场景待核对 |
| 419133:AppIcon | 2 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| 432631:default | 7 | 2 | 组件库分页控件及尺寸、跳页和页码项；本地相关列表已有部分分页，完整状态待核对 |
| 441722:default | 2 | 0 | 图标工厂生成的 cable 静态 SVG；本地图形待校准 |
| 474655:default | 6 | 0 | 组件库加载指示和百分比包装；本地已有加载状态，具体样式待核对 |
| 475297:default | 1 | 0 | Markdown 库导出包装，不单列业务组件 |
| 492656:LoaderCircleIcon | 1 | 0 | 静态图标别名 loader-circle，目标 983170；本地实现与视觉待核查 |
| 530345:HtmlSlideItem | 13 | 0 | 静态发现，待人工核查 |
| 530345:ImageSlideItem | 18 | 1 | 图片幻灯片按编辑权限、图片和预览状态分派；本地只读图片预览已有，编辑仍缺 |
| 530345:PptBackground | 1 | 0 | 纯色、渐变、图片及遮罩背景；本地支持前三种有界预览，遮罩和远程图片未实现 |
| 530345:PptFont | 1 | 0 | 按页面字体预加载；本地隔离预览未实现字体预加载 |
| 530345:ToolbarDivider | 2 | 0 | 幻灯片编辑工具条的分隔线；本地结构化编辑器未实现 |
| 530345:UnderlineIcon | 1 | 0 | 静态图标别名 underline，目标 182252；本地实现与视觉待核查 |
| 535697:AttachmentZipIcon | 1 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| 556536:DockerFileIcon | 1 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| 565225:Img | 1 | 2 | Markdown 中普通、本地和已授权图片的分派与预览；本地只处理可验证的资源和本地图片 |
| 598195:L | 2 | 0 | 代码阅读器本体 I 的别名；包含 Monaco 选区引用及批注，本地行引用与批注已有，任意选区仍缺 |
| 629312:default | 2 | 0 | 图标工厂生成的 earth 静态 SVG；本地图形待校准 |
| 710241:RotateCcwIcon | 1 | 0 | 静态图标别名 rotate-ccw，目标 856474；本地实现与视觉待核查 |
| 715434:t_default | 1 | 0 | 指向模块 699329 的默认导出别名并附带按钮变体；目标模块内归属仍需追踪 |
| 716430:ShareRewardCard | 2 | 0 | 分享奖励提示及入口；本地未连接真实分享、奖励或外部服务 |
| 716430:SocialMediaShare | 1 | 1 | 社交平台分享按钮；本地未接真实对外分享 |
| 718851:default | 2 | 0 | 图标工厂生成的 shapes 静态 SVG；本地图形待校准 |
| 759653:OneDriveIcon | 2 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| 770346:EditorMenuBar | 2 | 0 | 富文本编辑工具栏；本地计划卡支持部分格式，其他工具栏及调用方仍缺 |
| 800125:AttachmentWebsiteIcon | 2 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| 821879:Settings2Icon | 1 | 0 | 静态图标别名 settings-2，目标 802379；本地实现与视觉待核查 |
| 823439:BoldIcon | 1 | 0 | 静态图标别名 bold，目标 192590；本地实现与视觉待核查 |
| 823439:ItalicIcon | 1 | 0 | 静态图标别名 italic，目标 718374；本地实现与视觉待核查 |
| 823439:StrikethroughIcon | 1 | 0 | 静态图标别名 strikethrough，目标 36112；本地实现与视觉待核查 |
| 850957:Editable | 5 | 1 | Slate 编辑区域基础组件；本地计划卡使用已有编辑器，未覆盖所有 Slate 调用方 |
| 850957:Slate | 1 | 0 | Slate 编辑上下文基础组件；本地计划卡使用已有编辑器，未覆盖所有 Slate 调用方 |
| 85751:a | 1 | 0 | Ant Design 筛选图标包装，属于表格筛选子项，不是独立业务卡 |
| 912398:FloatingArrow | 2 | 0 | 浮层定位和层级基础设施；不是独立业务卡，调用场景和焦点边界待核对 |
| 912398:FloatingNode | 2 | 0 | 浮层定位和层级基础设施；不是独立业务卡，调用场景和焦点边界待核对 |
| 912398:FloatingPortal | 3 | 0 | 浮层定位和层级基础设施；不是独立业务卡，调用场景和焦点边界待核对 |
| 912398:FloatingTree | 1 | 0 | 浮层定位和层级基础设施；不是独立业务卡，调用场景和焦点边界待核对 |
| 94759:PencilIcon | 2 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| 973185:default | 2 | 0 | 图标工厂生成的 layers 静态 SVG；本地图形待校准 |
| 976337:GoogleDriveIcon | 2 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| 976337:JsonFileIcon | 1 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| 976337:MusicFileIcon | 2 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| 976337:YamlFileIcon | 1 | 0 | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |

## 模块内符号

| 符号 | 所属导出 | 事件线索 | 人工状态 |
| --- | --- | --- | --- |
| [123857:D](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-123857.tsx:384) | 123857:eh | — | Ant Design 菜单包装内部符号；筛选菜单的具体状态与焦点需随调用场景核验 |
| [123857:J](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-123857.tsx:503) | 123857:OverrideProvider | — | 基础样式覆盖上下文提供者，不是独立对话卡 |
| [123857:OverrideProvider](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-123857.tsx:2037) | 123857:OverrideProvider | — | 基础样式覆盖上下文提供者，不是独立对话卡 |
| [123857:eb](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-123857.tsx:1028) | 123857:eh | onClick | Ant Design 菜单包装内部符号；筛选菜单的具体状态与焦点需随调用场景核验 |
| [123857:eh](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-123857.tsx:1592) | 123857:eh | — | Ant Design 菜单包装与焦点接口，调用在表格筛选；本地相应筛选交互尚未完整 |
| [163965:A](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:538) | 163965:PptIcon、163965:PptPreviewer | — | 结构化幻灯片图标渲染；本地仍显示明确占位 |
| [163965:B](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:774) | 163965:PptPreviewer、163965:PptShape | — | 形状连线的 SVG 箭头标记；本地结构化形状尚未支持连接线 |
| [163965:C](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:451) | 163965:PptChart、163965:PptPreviewer | — | 结构化图表渲染；本地仍显示明确占位 |
| [163965:CellStyleToolbar](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28158) | 163965:CellStyleToolbar | onChange、onClick、onCommit、onPointerDown、onSelect | 表格单元格样式工具条；本地结构化幻灯片编辑器尚未实现 |
| [163965:EditableElementFrame](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27996) | 163965:EditableElementFrame | onClick、onContextMenu、onPointerDown、onPointerEnter、onPointerLeave | 可编辑元素选中、指针及拖动边界；本地结构化幻灯片编辑器尚未实现 |
| [163965:EditorContextMenu](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28044) | 163965:EditorContextMenu | — | 结构化元素上下文菜单；本地结构化幻灯片编辑器尚未实现 |
| [163965:M](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:631) | 163965:PptImage、163965:PptPreviewer | onError | 结构化图片渲染；本地仅支持有界本地图片的基础适配 |
| [163965:MD1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27289) | 163965:CellStyleToolbar、163965:ToolbarColorPicker | onClick、onMouseDown | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:MK1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27504) | 163965:CellStyleToolbar、163965:ToolbarSelect | onClick、onMouseDown | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:MO1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27432) | 163965:CellStyleToolbar、163965:ToolbarFontSizeSelect | onBeforeInput、onBlur、onChange、onClick、onInput、onKeyDown、onKeyUp、onMouseDown、onPointerDown、onVisibleChange | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:MR1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27302) | 163965:CellStyleToolbar、163965:ToolbarColorPicker | onChange、onChangeComplete、onMouseDown、onOpenChange、onPick、onPointerDown、onWheel | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:MT1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27247) | 163965:CellStyleToolbar、163965:ToolbarColorPicker | — | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:MW1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27400) | 163965:CellStyleToolbar、163965:ToolbarNumberStepper | onBeforeInput、onChange、onClick、onInput、onKeyDown、onKeyUp、onMouseDown、onPointerDown | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:MY1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27528) | 163965:CellStyleToolbar | onChange、onClick、onCommit | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:Ma1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27021) | 163965:CellStyleToolbar、163965:ToolbarBorderScopeDropdown | — | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:Mc1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27056) | 163965:CellStyleToolbar、163965:ToolbarBorderScopeDropdown、163965:ToolbarBorderStyleSelect、163965:ToolbarDropdownMenu、163965:ToolbarFontSizeSelect、163965:ToolbarSelect | — | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:Mf1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27095) | 163965:CellStyleToolbar、163965:ToolbarBorderScopeDropdown | onClick、onPointerDown | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:Mh1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27082) | 163965:CellStyleToolbar、163965:ToolbarBorderScopeDropdown、163965:ToolbarBorderStyleSelect、163965:ToolbarFontSizeSelect、163965:ToolbarPopover、163965:ToolbarSelect | — | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:Mj1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27255) | 163965:CellStyleToolbar、163965:ToolbarColorPicker | — | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:Mk1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27216) | 163965:CellStyleToolbar、163965:ToolbarBorderStyleSelect | onClick、onPointerDown | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:Mp1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27072) | 163965:CellStyleToolbar、163965:ToolbarBorderScopeDropdown、163965:ToolbarBorderStyleSelect、163965:ToolbarDropdownMenuItem、163965:ToolbarFontSizeSelect、163965:ToolbarSelect | — | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:Mx1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27155) | 163965:CellStyleToolbar、163965:ToolbarRowCard | — | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:Mz1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27274) | 163965:CellStyleToolbar、163965:ToolbarColorPicker | — | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:O11](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:20450) | 163965:CellStyleToolbar、163965:PptPreviewer、163965:PptTable、163965:PptText、163965:ToolbarButton、163965:ToolbarColorPicker、163965:ToolbarNumberStepper、163965:ToolbarTooltip | — | 幻灯片工具提示包装；本地结构化编辑器尚未实现 |
| [163965:O21](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:20461) | 163965:CellStyleToolbar、163965:PptPreviewer、163965:PptTable、163965:PptText、163965:ToolbarButton | onClick、onMouseDown | 幻灯片工具条按钮；本地结构化编辑器尚未实现 |
| [163965:P01](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:26934) | 163965:CellStyleToolbar | — | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:P21](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:26941) | 163965:CellStyleToolbar | — | 结构化幻灯片编辑工具条的内部控件或图形；本地编辑器与交互仍缺 |
| [163965:PB1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:26818) | 163965:PptPreviewer、163965:PptText | onBlurCommit、onCancel、onCommit | 结构化文字渲染及编辑分派；本地仅只读基础格式，复杂富文本和编辑仍缺 |
| [163965:PS1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:26405) | 163965:PptPreviewer、163965:PptTable、163965:PptText | — | 幻灯片文本静态内容包装；本地只实现安全的基础富文本 |
| [163965:PZ1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:26589) | 163965:PptPreviewer、163965:PptTable | onBlurCommit、onCancel、onCommit、onPointerDown | 结构化表格渲染及单元格编辑；本地仅只读基础表格 |
| [163965:PptChart](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27624) | 163965:PptChart | — | 按记录数据分派柱、折线、面积、散点和饼图；双端本地已有隔离静态 SVG 预览，悬停、图例交互和编辑仍缺 |
| [163965:PptIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27625) | 163965:PptIcon | — | 本地按 Lucide、Font Awesome 固定版本的目录及别名渲染，未知名称按源码回退首字母；图标版本、阴影与编辑状态仍需统一校准 |
| [163965:PptImage](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27626) | 163965:PptImage | — | 本地支持有界图片的适配、比例裁剪、椭圆裁切及边框；裁剪编辑、远端原件和完整样式仍缺 |
| [163965:PptPreviewer](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27928) | 163965:PptPreviewer | — | 结构化页面按背景、文字、形状、图片、图标、表格和图表分派；双端已有有界只读子集，图标和图表仍为占位 |
| [163965:PptShape](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27627) | 163965:PptShape | — | 本地只读支持矩形、圆角矩形、椭圆、菱形、三角形、平行四边形、六边形、左右箭头和线条，包含部分调整、填充和箭头；其他预设及编辑仍缺 |
| [163965:PptTable](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27926) | 163965:PptTable | — | 本地只读支持合并单元格、尺寸、表头与交替填色以及逐边框优先级；完整样式、交互和编辑仍缺 |
| [163965:PptText](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27927) | 163965:PptText | — | 本地只读支持基础文字、受限行内样式、方向、语言和行内公式；完整字体加载、自适应、链接和编辑仍缺 |
| [163965:Pw1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:26183) | 163965:PptPreviewer、163965:PptTable、163965:PptText | onClick、onKeyDown | 幻灯片文字和表格单元格的富文本编辑器；本地尚未实现 |
| [163965:ToolbarBorderScopeDropdown](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28149) | 163965:ToolbarBorderScopeDropdown | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarBorderStyleSelect](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28151) | 163965:ToolbarBorderStyleSelect | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarButton](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27901) | 163965:ToolbarButton | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarColorPicker](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28153) | 163965:ToolbarColorPicker | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarDropdownMenu](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28146) | 163965:ToolbarDropdownMenu | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarDropdownMenuItem](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28147) | 163965:ToolbarDropdownMenuItem | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarFontSizeSelect](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28155) | 163965:ToolbarFontSizeSelect | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarNumberStepper](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28154) | 163965:ToolbarNumberStepper | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarPopover](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28148) | 163965:ToolbarPopover | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarRowCard](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28150) | 163965:ToolbarRowCard | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarSelect](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:28157) | 163965:ToolbarSelect | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:ToolbarTooltip](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:27900) | 163965:ToolbarTooltip | — | 幻灯片编辑工具条基础控件；本地结构化编辑器及其完整交互尚未实现 |
| [163965:U](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:749) | 163965:PptPreviewer、163965:PptShape | — | 形状图形使用的 SVG 渐变和图片填充定义；本地仅支持有界基础填充 |
| [163965:X](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:779) | 163965:PptPreviewer、163965:PptShape | — | 结构化形状渲染；本地仅支持矩形、圆角矩形和椭圆 |
| [163965:oI](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-163965.tsx:19781) | 163965:PptPreviewer、163965:PptTable、163965:PptText | — | 富文本编辑器内容渲染包装；本地结构化幻灯片编辑尚未实现 |
| [187484:AntdIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:5149) | 187484:dN、187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:CSSMotion](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:15) | 187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:D9Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:18673) | 187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:IconReact](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:5071) | 187484:dN、187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:UeComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:18768) | 187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:dN](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:18409) | 187484:dN | — | Ant Design 搜索图标包装，属于表格筛选子项，不是独立业务卡 |
| [187484:dT](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:18386) | 187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:i8](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:3845) | 187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:pd](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:21159) | 187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:pm](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:21250) | 187484:pm | — | Ant Design 按钮实现；需随表格筛选调用场景核验交互 |
| [187484:uc](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:18913) | 187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:ud](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:18926) | 187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:um](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:18952) | 187484:pm | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [204376:ConnectorFileActionList](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-204376.tsx:572) | 204376:ConnectorFileActionList | — | 按连接器和文件类型列出保存或格式转换动作；真实连接器未接入，本地文件动作仅覆盖部分 |
| [204376:V](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-204376.tsx:493) | 204376:ConnectorFileActionList | onClick | 文件连接器动作列表的菜单与子菜单；真实连接器和转换未接入 |
| [208564:ShareRestrictedTranslation](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-208564.tsx:15) | 208564:ShareRestrictedTranslation | — | 分享受限说明及反馈链接；本地分享有受限状态，未连接外部反馈 |
| [21492:ex](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-21492.tsx:958) | 21492:ex | — | Ant Design 空状态组件；需随表格空结果调用场景核验 |
| [21492:tD](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-21492.tsx:4001) | 21492:tD | — | Ant Design 输入框实现；需随表格搜索调用场景核验 |
| [21492:ti](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-21492.tsx:2512) | 21492:tD | — | Ant Design 输入框相关内部符号；表格搜索调用状态仍需核验 |
| [21492:ts](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-21492.tsx:2641) | 21492:tD | — | Ant Design 输入框相关内部符号；表格搜索调用状态仍需核验 |
| [214949:s](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-214949.tsx:31) | 214949:s | — | Lucide SVG 图标工厂的引用转发包装，不是独立业务卡 |
| [234657:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-234657.tsx:225) | 234657:default | — | 组件库复选框包装；本地已有基础选中状态，完整样式和键盘行为待核对 |
| [234657:g](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-234657.tsx:36) | 234657:default | onClick、onMouseEnter、onMouseLeave | 组件库复选框外壳，处理禁用、半选和关联输入；本地完整状态待核对 |
| [339618:ArchiveSkillIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:60) | 339618:ArchiveSkillIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:AttachmentCodeIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:61) | 339618:AttachmentCodeIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:AttachmentDocIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:69) | 339618:AttachmentDocIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:AttachmentEmailIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:77) | 339618:AttachmentEmailIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:AttachmentExcelIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:78) | 339618:AttachmentExcelIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:AttachmentImageIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:95) | 339618:AttachmentImageIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:AttachmentLinkIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:96) | 339618:AttachmentLinkIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:AttachmentPPTIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:136) | 339618:AttachmentPPTIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:AttachmentPdfIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:127) | 339618:AttachmentPdfIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:AttachmentUnknownIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:157) | 339618:AttachmentUnknownIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:AttachmentVideoIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:158) | 339618:AttachmentVideoIcon | — | 文件类型专用图标或主题包装；本地已有类型分派与通用图标，源码图形及完整状态尚未实现或校准 |
| [339618:RComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:8) | 339618:ArchiveSkillIcon | — | 技能归档文件底图及动态技能徽标；本地技能图标尚未完整映射 |
| [339618:a](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:18) | 339618:AttachmentEmailIcon | — | 邮件文件静态 SVG 图形；本地精确图形待校准 |
| [339618:c](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:51) | 339618:AttachmentUnknownIcon | — | 未知文件静态 SVG 图形；本地精确图形待校准 |
| [339618:n](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:25) | 339618:AttachmentImageIcon | — | 图片文件静态 SVG 图形；本地精确图形待校准 |
| [380906:FigmaLogoIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-380906.tsx:17) | 380906:FigmaLogoIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [380906:r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-380906.tsx:8) | 380906:FigmaLogoIcon | — | 上层图标内部静态 SVG 图形；本地图形尚未逐项校准 |
| [380962:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-380962.tsx:320) | 380962:default | — | 搜索高亮库的 CommonJS 导出；本地搜索高亮具体行为待核对 |
| [387810:EOComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:3060) | 387810:e_ | — | Ant Design 树组件内部展开或节点渲染符号；具体筛选交互仍需核验 |
| [387810:F](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:311) | 387810:e_ | — | 树形选择和节点列表组件库内部渲染；本地完整树形交互待核对 |
| [387810:H](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:593) | 387810:e_ | — | 树形选择和节点列表组件库内部渲染；本地完整树形交互待核对 |
| [387810:eB](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:3053) | 387810:e_ | — | Ant Design 树组件内部展开或节点渲染符号；具体筛选交互仍需核验 |
| [387810:eC](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:2376) | 387810:e_ | — | Ant Design 树组件内部展开或节点渲染符号；具体筛选交互仍需核验 |
| [387810:eF](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:2996) | 387810:e_ | — | Ant Design 树组件内部展开或节点渲染符号；具体筛选交互仍需核验 |
| [387810:eH](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:3025) | 387810:e_ | — | Ant Design 树组件内部展开或节点渲染符号；具体筛选交互仍需核验 |
| [387810:e_](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:3128) | 387810:e_ | — | Ant Design 树组件；表格筛选树的展开、选择和状态需具体核验 |
| [387810:eh](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:2306) | 387810:e_ | — | Ant Design 树组件内部展开或节点渲染符号；具体筛选交互仍需核验 |
| [387810:eu](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:1284) | 387810:e_ | — | 树形选择和节点列表组件库内部渲染；本地完整树形交互待核对 |
| [387810:k](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:30) | 387810:e_ | — | 树形选择和节点列表组件库内部渲染；本地完整树形交互待核对 |
| [387810:q](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-387810.tsx:727) | 387810:e_ | onBlur、onChange、onFocus、onKeyDown | 树形选择和节点列表组件库内部渲染；本地完整树形交互待核对 |
| [406857:Confirm](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-406857.tsx:127) | 406857:Confirm | — | 通用确认对话框，支持标题、说明、输入、取消和确认；本地已有确认原语，各调用场景待核对 |
| [406857:MComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-406857.tsx:20) | 406857:Confirm | onBeforeClose、onChange、onClear、onClick、onDisposed、onInputRef、onKeyDown | 通用确认对话框本体，支持输入、禁用和确认回调；调用场景待核对 |
| [419133:AppIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-419133.tsx:17) | 419133:AppIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [419133:RComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-419133.tsx:8) | 419133:AppIcon | — | 上层图标内部静态 SVG 图形；本地图形尚未逐项校准 |
| [432631:F](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-432631.tsx:1157) | 432631:default | — | 分页控件内部页码、跳页、图标或样式包装；本地完整分页状态待核对 |
| [432631:KComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-432631.tsx:214) | 432631:default | — | 分页控件内部页码、跳页、图标或样式包装；本地完整分页状态待核对 |
| [432631:S](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-432631.tsx:173) | 432631:default | — | 分页控件内部页码、跳页、图标或样式包装；本地完整分页状态待核对 |
| [432631:XComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-432631.tsx:81) | 432631:default | — | 分页控件内部页码、跳页、图标或样式包装；本地完整分页状态待核对 |
| [432631:a](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-432631.tsx:50) | 432631:default | — | 分页控件内部页码、跳页、图标或样式包装；本地完整分页状态待核对 |
| [432631:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-432631.tsx:1266) | 432631:default | onChange | 组件库分页控件及尺寸、跳页和页码项；本地相关列表已有部分分页，完整状态待核对 |
| [432631:o](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-432631.tsx:27) | 432631:default | — | 分页控件内部页码、跳页、图标或样式包装；本地完整分页状态待核对 |
| [441722:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-441722.tsx:30) | 441722:default | — | cable 图标工厂的静态 SVG 数据；本地图形待校准 |
| [441722:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-441722.tsx:33) | 441722:default | — | 图标工厂生成的 cable 静态 SVG；本地图形待校准 |
| [474655:C](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-474655.tsx:349) | 474655:default | — | 加载指示器内部图形、进度或包装；本地具体视觉待核对 |
| [474655:CComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-474655.tsx:15) | 474655:default | — | 加载指示器内部图形、进度或包装；本地具体视觉待核对 |
| [474655:DComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-474655.tsx:22) | 474655:default | — | 加载指示器内部图形、进度或包装；本地具体视觉待核对 |
| [474655:F1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-474655.tsx:54) | 474655:default | — | 加载指示器内部图形、进度或包装；本地具体视觉待核对 |
| [474655:U1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-474655.tsx:45) | 474655:default | — | 加载指示器内部图形、进度或包装；本地具体视觉待核对 |
| [474655:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-474655.tsx:445) | 474655:default | — | 组件库加载指示和百分比包装；本地已有加载状态，具体样式待核对 |
| [475297:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-475297.tsx:9) | 475297:default | — | Markdown 库导出包装，不单列业务组件 |
| [492656:LoaderCircleIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-492656.tsx:9) | 492656:LoaderCircleIcon | — | 静态图标别名 loader-circle，目标 983170；本地实现与视觉待核查 |
| [530345:E03](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1217) | 530345:ImageSlideItem | onMouseDown、onMouseMove、onMouseUp | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:E17](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1170) | 530345:ImageSlideItem | onClick、onVisibleChange | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:E25](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1270) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:EA6Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:906) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:ED6Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:993) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:EG6Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1087) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:EI7Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:930) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:EL8Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:947) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:EM1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:972) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:EO4Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1140) | 530345:ImageSlideItem | onClick、onMouseEnter、onMouseLeave | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:EX7Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1133) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:EZ4Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1095) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:Ea7Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:469) | 530345:HtmlSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:Ee3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:347) | 530345:HtmlSlideItem | onClick | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:Eg4Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:718) | 530345:ImageSlideItem | onChange、onClick、onKeyDown、onMouseDown、onWheel | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:Eh5Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:618) | 530345:ImageSlideItem | onChange、onClick、onKeyDown、onMouseDown、onWheel | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:Ei8Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:379) | 530345:HtmlSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:Ej2Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:920) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:El4Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:525) | 530345:HtmlSlideItem | onSave | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:En8Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:515) | 530345:HtmlSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:EsComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:596) | 530345:HtmlSlideItem | onSave | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:Et3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:365) | 530345:HtmlSlideItem | onClick | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:Ev5Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:865) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:Ex4Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:850) | 530345:ImageSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:H](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:55) | 530345:HtmlSlideItem、530345:ToolbarDivider | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:HtmlSlideItem](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1754) | 530345:HtmlSlideItem | — | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:ImageSlideItem](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1763) | 530345:ImageSlideItem | — | 图片幻灯片按编辑权限、图片和预览状态分派；本地只读图片预览已有，编辑仍缺 |
| [530345:J](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:326) | 530345:HtmlSlideItem | onClick | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:PptBackground](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1794) | 530345:PptBackground | — | 纯色、渐变、图片及遮罩背景；本地支持前三种有界预览，遮罩和远程图片未实现 |
| [530345:PptFont](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1784) | 530345:PptFont | — | 按页面字体预加载；本地隔离预览未实现字体预加载 |
| [530345:Q10](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:339) | 530345:HtmlSlideItem | onClick | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:ToolbarButton](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:65) | 530345:HtmlSlideItem | onClick | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [530345:ToolbarDivider](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1758) | 530345:ToolbarDivider | — | 幻灯片编辑工具条的分隔线；本地结构化编辑器未实现 |
| [530345:UnderlineIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1757) | 530345:UnderlineIcon | — | 静态图标别名 underline，目标 182252；本地实现与视觉待核查 |
| [530345:_](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:71) | 530345:HtmlSlideItem | onChange、onClick、onKeyDown、onMouseDown、onOpenChange、onValueChange、onVisibleChange、onWheel | HTML 或图片幻灯片编辑器的内部视图、工具或状态包装；本地只有隔离或图片只读预览，编辑交互仍缺 |
| [535697:AttachmentZipIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-535697.tsx:10) | 535697:AttachmentZipIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [556536:DockerFileIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-556536.tsx:9) | 556536:DockerFileIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [565225:Img](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-565225.tsx:14) | 565225:Img | onClick、onLoad | Markdown 中普通、本地和已授权图片的分派与预览；本地只处理可验证的资源和本地图片 |
| [598195:I](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-598195.tsx:437) | 598195:L | onCancel、onConfirm、onEdit、onMount、onMouseDown、onQuote | Monaco 代码阅读器及选区工具；本地支持部分行级批注，任意选区仍缺 |
| [598195:L](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-598195.tsx:611) | 598195:L | — | 代码阅读器本体 I 的别名；包含 Monaco 选区引用及批注，本地行引用与批注已有，任意选区仍缺 |
| [629312:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-629312.tsx:23) | 629312:default | — | earth 图标工厂的静态 SVG 数据；本地图形待校准 |
| [629312:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-629312.tsx:26) | 629312:default | — | 图标工厂生成的 earth 静态 SVG；本地图形待校准 |
| [710241:RotateCcwIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-710241.tsx:1553) | 710241:RotateCcwIcon | — | 静态图标别名 rotate-ccw，目标 856474；本地实现与视觉待核查 |
| [715434:t_default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-715434.tsx:404) | 715434:t_default | — | 指向模块 699329 的默认导出别名并附带按钮变体；目标模块内归属仍需追踪 |
| [716430:S11](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-716430.tsx:14) | 716430:ShareRewardCard | — | 分享奖励组件使用的静态 SVG 图形；本地未接奖励服务 |
| [716430:ShareRewardCard](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-716430.tsx:114) | 716430:ShareRewardCard | onClick | 分享奖励提示及入口；本地未连接真实分享、奖励或外部服务 |
| [716430:SocialMediaShare](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-716430.tsx:154) | 716430:SocialMediaShare | onClick | 社交平台分享按钮；本地未接真实对外分享 |
| [718851:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-718851.tsx:24) | 718851:default | — | shapes 图标工厂的静态 SVG 数据；本地图形待校准 |
| [718851:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-718851.tsx:27) | 718851:default | — | 图标工厂生成的 shapes 静态 SVG；本地图形待校准 |
| [759653:OneDriveIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-759653.tsx:516) | 759653:OneDriveIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [759653:o](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-759653.tsx:107) | 759653:OneDriveIcon | — | 上层图标内部静态 SVG 图形；本地图形尚未逐项校准 |
| [770346:Ec5Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-770346.tsx:806) | 770346:EditorMenuBar | onClick | 编辑器标题目录和活动段落导航；本地计划编辑器的同类导航仍缺 |
| [770346:EditorMenuBar](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-770346.tsx:890) | 770346:EditorMenuBar | onClick、onMouseEnter、onMouseLeave | 富文本编辑工具栏；本地计划卡支持部分格式，其他工具栏及调用方仍缺 |
| [800125:AttachmentWebsiteIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-800125.tsx:17) | 800125:AttachmentWebsiteIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [800125:r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-800125.tsx:8) | 800125:AttachmentWebsiteIcon | — | 上层图标内部静态 SVG 图形；本地图形尚未逐项校准 |
| [821879:Settings2Icon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-821879.tsx:108) | 821879:Settings2Icon | — | 静态图标别名 settings-2，目标 802379；本地实现与视觉待核查 |
| [823439:BoldIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-823439.tsx:75) | 823439:BoldIcon | — | 静态图标别名 bold，目标 192590；本地实现与视觉待核查 |
| [823439:ItalicIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-823439.tsx:76) | 823439:ItalicIcon | — | 静态图标别名 italic，目标 718374；本地实现与视觉待核查 |
| [823439:StrikethroughIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-823439.tsx:77) | 823439:StrikethroughIcon | — | 静态图标别名 strikethrough，目标 36112；本地实现与视觉待核查 |
| [850957:Editable](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-850957.tsx:5120) | 850957:Editable | — | Slate 编辑区域基础组件；本地计划卡使用已有编辑器，未覆盖所有 Slate 调用方 |
| [850957:Slate](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-850957.tsx:5122) | 850957:Slate | — | Slate 编辑上下文基础组件；本地计划卡使用已有编辑器，未覆盖所有 Slate 调用方 |
| [850957:rA](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-850957.tsx:5069) | 850957:Editable | — | Slate 编辑框架内部渲染或上下文，不是独立业务卡；本地尚未覆盖所有编辑调用方 |
| [850957:rS](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-850957.tsx:4043) | 850957:Editable | — | Slate 编辑框架内部渲染或上下文，不是独立业务卡；本地尚未覆盖所有编辑调用方 |
| [850957:rk](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-850957.tsx:4044) | 850957:Editable | — | Slate 编辑框架内部渲染或上下文，不是独立业务卡；本地尚未覆盖所有编辑调用方 |
| [850957:rx](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-850957.tsx:4009) | 850957:Editable | — | Slate 编辑框架内部渲染或上下文，不是独立业务卡；本地尚未覆盖所有编辑调用方 |
| [85751:a](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-85751.tsx:34) | 85751:a | — | Ant Design 筛选图标包装，属于表格筛选子项，不是独立业务卡 |
| [912398:E](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:54) | 912398:FloatingArrow | — | 静态发现，待人工核查 |
| [912398:FloatingArrow](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:1612) | 912398:FloatingArrow | — | 浮层定位和层级基础设施；不是独立业务卡，调用场景和焦点边界待核对 |
| [912398:FloatingNode](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:1658) | 912398:FloatingNode | — | 浮层定位和层级基础设施；不是独立业务卡，调用场景和焦点边界待核对 |
| [912398:FloatingPortal](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:1660) | 912398:FloatingPortal | — | 浮层定位和层级基础设施；不是独立业务卡，调用场景和焦点边界待核对 |
| [912398:FloatingTree](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:1661) | 912398:FloatingTree | — | 浮层定位和层级基础设施；不是独立业务卡，调用场景和焦点边界待核对 |
| [912398:PComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:161) | 912398:FloatingNode | — | 静态发现，待人工核查 |
| [912398:YComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:610) | 912398:FloatingPortal | — | 静态发现，待人工核查 |
| [912398:z](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:591) | 912398:FloatingPortal | — | 静态发现，待人工核查 |
| [94759:PencilIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-94759.tsx:17) | 94759:PencilIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [94759:r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-94759.tsx:8) | 94759:PencilIcon | — | 上层图标内部静态 SVG 图形；本地图形尚未逐项校准 |
| [973185:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-973185.tsx:18) | 973185:default | — | layers 图标工厂的静态 SVG 数据；本地图形待校准 |
| [973185:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-973185.tsx:21) | 973185:default | — | 图标工厂生成的 layers 静态 SVG；本地图形待校准 |
| [976337:GoogleDriveIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-976337.tsx:49) | 976337:GoogleDriveIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [976337:JsonFileIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-976337.tsx:50) | 976337:JsonFileIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [976337:MusicFileIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-976337.tsx:57) | 976337:MusicFileIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [976337:YamlFileIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-976337.tsx:58) | 976337:YamlFileIcon | — | 源码中的文件或工具静态 SVG 图标；本地图形尚未逐项校准 |
| [976337:i](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-976337.tsx:15) | 976337:MusicFileIcon | — | 上层图标内部静态 SVG 图形；本地图形尚未逐项校准 |
| [976337:r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-976337.tsx:8) | 976337:GoogleDriveIcon | — | 上层图标内部静态 SVG 图形；本地图形尚未逐项校准 |

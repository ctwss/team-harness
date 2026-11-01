# Manus 对话流外部导出：全量静态发现索引

范围是已解析的直接外部导出及各自模块内的静态 JSX；图标、包装器、别名和业务组件混合，未穷举动态和跨模块依赖。明确标识的图标工厂别名仅为自动静态分类，不代表本地图标已经实现；未人工核查不等于未实现，也不等于已完成。

导出 42，去重符号 91，导出解析错误 0，未解析引用 6。

| 外部导出 | 已定位符号数 | 未解析数 | 人工核查 |
| --- | ---: | ---: | --- |
| 182252:default | 2 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 187484:AntdIcon | 2 | 0 | Ant Design 图标渲染包装；不是独立业务卡 |
| 187484:UeComponent | 4 | 0 | Ant Design 控件点击波纹包装；需按各控件实际动效核验 |
| 187484:cm | 3 | 0 | Ant Design 表单和紧凑布局上下文重置包装；不是独立业务卡 |
| 187484:dT | 3 | 0 | Ant Design 加载图标包装；不代表所有加载状态已实现 |
| 187484:i8 | 2 | 0 | Ant Design 动效组件别名；不是独立业务卡 |
| 187484:uZ | 3 | 0 | Ant Design SVG 图标包装；不代表本地图形一致 |
| 253443:default | 2 | 0 | 受控或非受控复选框基础控件；需要随其业务调用场景核验 |
| 256987:ConfigProvider | 1 | 0 | 第三方配置上下文的导出别名；不是独立业务卡 |
| 341650:default | 2 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 425727:DialogBody | 1 | 0 | 对话框的标题、正文或底部布局部件；完整对话框仍须逐个调用场景核验 |
| 425727:DialogFooter | 1 | 0 | 对话框的标题、正文或底部布局部件；完整对话框仍须逐个调用场景核验 |
| 425727:DialogHeader | 1 | 0 | 对话框的标题、正文或底部布局部件；完整对话框仍须逐个调用场景核验 |
| 479701:ArrowUp | 2 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 485599:Editor | 4 | 0 | Monaco 阅读器容器；双端代码文件及 HTML 源码的已记录摘要支持任意跨行选区引用和修改说明；其他调用方与完整 Monaco 编辑仍缺。 |
| 549230:Portal | 1 | 0 | 挂载到容器的 React Portal 基础设施；不是独立业务卡 |
| 579609:default | 2 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 636514:SliderHorizontal | 2 | 0 | 支持指针和键盘的水平滑块；幻灯片编辑调用场景未完成 |
| 680821:default | 2 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 702028:CanvasOverlay | 20 | 2 | HTML 幻灯片画布交互层，处理指针、双击、右键及选中图形；本地 HTML 预览是只读，编辑未实现 |
| 702028:ColorPicker | 1 | 0 | 颜色选择器的动态导出别名；本地幻灯片颜色编辑尚未实现 |
| 702028:ContextMenuOverlay | 1 | 0 | 幻灯片画布右键菜单，依上下文提供复制、粘贴、删除等动作；本地编辑未实现 |
| 702028:CopyPlusIcon | 1 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 702028:Group | 2 | 0 | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| 702028:IframeRegisterEvent | 2 | 0 | 幻灯片 iframe 消息和保存监听，按 slideId 及窗口来源过滤；本地预览禁止脚本且不支持编辑保存 |
| 702028:Image | 1 | 0 | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| 702028:ImageCropOverlay | 2 | 0 | 按裁剪状态显示的图片裁剪交互层；本地裁剪编辑未实现 |
| 702028:Layer | 2 | 0 | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| 702028:Rect | 2 | 0 | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| 702028:ResponsiveEvent | 1 | 0 | 监听容器几何并更新幻灯片布局；本地只读预览已有缩放，编辑布局同步未实现 |
| 702028:SlideIframe | 1 | 0 | 加载 HTML 幻灯片并按消息切换编辑状态；本地仅无脚本隔离预览，不具备编辑消息协议 |
| 702028:Stage | 4 | 2 | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| 702028:Text | 1 | 0 | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| 702028:TextColorIcon | 1 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 702028:TextExpandIcon | 2 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 796604:ImageIcon | 1 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 857513:default | 2 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 918390:Redo2Icon | 1 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 918390:Undo2Icon | 1 | 0 | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| 97991:default | 5 | 1 | 虚拟列表基础设施；不是独立对话卡 |
| 981480:eX | 8 | 1 | rc-menu 主菜单组件，支持焦点、选择和子菜单；需按表格筛选调用场景核验 |
| 981480:o | 1 | 0 | Ant Design 左箭头图标包装；不是独立业务卡 |

## 模块内符号

| 符号 | 所属导出 | 事件线索 | 人工状态 |
| --- | --- | --- | --- |
| [182252:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-182252.tsx:18) | 182252:default | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [182252:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-182252.tsx:21) | 182252:default | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [187484:AntdIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:5149) | 187484:AntdIcon、187484:dT、187484:uZ | — | Ant Design 图标渲染包装；不是独立业务卡 |
| [187484:CSSMotion](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:15) | 187484:UeComponent、187484:i8 | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:CuComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:15324) | 187484:cm | — | Ant Design 图标、布局或动效包装的内部静态引用；具体作用域及调用状态仍需核验 |
| [187484:D9Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:18673) | 187484:UeComponent | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:IconReact](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:5071) | 187484:AntdIcon、187484:dT、187484:uZ | — | Ant Design 按钮或图标包装相关的静态引用；作用域与各调用状态仍需核验 |
| [187484:UeComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:18768) | 187484:UeComponent | — | Ant Design 控件点击波纹包装；需按各控件实际动效核验 |
| [187484:cm](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:15334) | 187484:cm | — | Ant Design 表单和紧凑布局上下文重置包装；不是独立业务卡 |
| [187484:dT](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:18386) | 187484:dT | — | Ant Design 加载图标包装；不代表所有加载状态已实现 |
| [187484:i8](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:3845) | 187484:UeComponent、187484:i8 | — | Ant Design 动效组件别名；不是独立业务卡 |
| [187484:o_](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:14635) | 187484:cm | — | Ant Design 图标、布局或动效包装的内部静态引用；具体作用域及调用状态仍需核验 |
| [187484:uZ](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:19701) | 187484:uZ | — | Ant Design SVG 图标包装；不代表本地图形一致 |
| [253443:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-253443.tsx:16) | 253443:default | — | 受控或非受控复选框基础控件；实际业务调用场景待核验 |
| [253443:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-253443.tsx:85) | 253443:default | — | 受控或非受控复选框基础控件；需要随其业务调用场景核验 |
| [256987:ConfigProvider](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-256987.tsx:9) | 256987:ConfigProvider | — | 第三方配置上下文的导出别名；不是独立业务卡 |
| [341650:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-341650.tsx:18) | 341650:default | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [341650:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-341650.tsx:21) | 341650:default | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [425727:DialogBody](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-425727.tsx:140) | 425727:DialogBody | — | 对话框的标题、正文或底部布局部件；完整对话框仍须逐个调用场景核验 |
| [425727:DialogFooter](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-425727.tsx:143) | 425727:DialogFooter | — | 对话框的标题、正文或底部布局部件；完整对话框仍须逐个调用场景核验 |
| [425727:DialogHeader](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-425727.tsx:146) | 425727:DialogHeader | onClick | 对话框的标题、正文或底部布局部件；完整对话框仍须逐个调用场景核验 |
| [479701:ArrowUp](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-479701.tsx:23) | 479701:ArrowUp | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [479701:L13](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-479701.tsx:12) | 479701:ArrowUp | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [485599:Editor](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-485599.tsx:792) | 485599:Editor | — | Monaco 阅读器容器；双端代码文件及 HTML 源码的已记录摘要支持任意跨行选区引用和修改说明；其他调用方与完整 Monaco 编辑仍缺。 |
| [485599:J](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-485599.tsx:630) | 485599:Editor | — | Monaco 编辑器容器的内部加载、视图或实例状态；本地完整编辑尚未接入 |
| [485599:V](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-485599.tsx:442) | 485599:Editor | — | Monaco 编辑器容器的内部加载、视图或实例状态；本地完整编辑尚未接入 |
| [485599:W](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-485599.tsx:435) | 485599:Editor | — | Monaco 编辑器容器的内部加载、视图或实例状态；本地完整编辑尚未接入 |
| [549230:Portal](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-549230.tsx:10) | 549230:Portal | — | 挂载到容器的 React Portal 基础设施；不是独立业务卡 |
| [579609:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-579609.tsx:18) | 579609:default | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [579609:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-579609.tsx:21) | 579609:default | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [636514:EC1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-636514.tsx:813) | 636514:SliderHorizontal | onKeyDown、onPointerDown、onPointerMove、onPointerUp | 水平滑块本体，含键盘与指针交互；幻灯片编辑调用尚未完成 |
| [636514:SliderHorizontal](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-636514.tsx:1061) | 636514:SliderHorizontal | — | 支持指针和键盘的水平滑块；幻灯片编辑调用场景未完成 |
| [680821:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-680821.tsx:18) | 680821:default | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [680821:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-680821.tsx:21) | 680821:default | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [702028:CanvasOverlay](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2367) | 702028:CanvasOverlay | — | HTML 幻灯片画布交互层，处理指针、双击、右键及选中图形；本地 HTML 预览是只读，编辑未实现 |
| [702028:ColorPicker](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2594) | 702028:ColorPicker | — | 颜色选择器的动态导出别名；本地幻灯片颜色编辑尚未实现 |
| [702028:ContextMenuOverlay](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2427) | 702028:ContextMenuOverlay | — | 幻灯片画布右键菜单，依上下文提供复制、粘贴、删除等动作；本地编辑未实现 |
| [702028:CopyPlusIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2426) | 702028:CopyPlusIcon | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [702028:E26](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:765) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:E33](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:796) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:E43](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:828) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:E56](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:893) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:E62](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:867) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:E71](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:988) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:E88](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:935) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:E93](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:1074) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:EH5](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:603) | 702028:CanvasOverlay、702028:Stage | — | React-Konva 桥接、画布原语或上下文基础设施，不是独立业务卡 |
| [702028:EXComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:613) | 702028:CanvasOverlay、702028:Stage | — | React-Konva 桥接、画布原语或上下文基础设施，不是独立业务卡 |
| [702028:Group](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2357) | 702028:Group | — | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| [702028:IframeRegisterEvent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2067) | 702028:IframeRegisterEvent | — | 幻灯片 iframe 消息和保存监听，按 slideId 及窗口来源过滤；本地预览禁止脚本且不支持编辑保存 |
| [702028:Image](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2358) | 702028:Image | — | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| [702028:ImageCropOverlay](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2579) | 702028:ImageCropOverlay | — | 按裁剪状态显示的图片裁剪交互层；本地裁剪编辑未实现 |
| [702028:Layer](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2359) | 702028:Layer | — | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| [702028:Rect](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2362) | 702028:Rect | — | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| [702028:ResponsiveEvent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2167) | 702028:ResponsiveEvent | — | 监听容器几何并更新幻灯片布局；本地只读预览已有缩放，编辑布局同步未实现 |
| [702028:SlideIframe](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2112) | 702028:SlideIframe | — | 加载 HTML 幻灯片并按消息切换编辑状态；本地仅无脚本隔离预览，不具备编辑消息协议 |
| [702028:Stage](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2364) | 702028:Stage | — | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| [702028:Tb1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:1362) | 702028:ImageCropOverlay | onClick、onMouseDown、onPointerDown、onPointerEnter、onPointerLeave、onPointerMove、onPointerUp、onWheel | 图片裁剪覆盖层的内部视图，依裁剪状态展示；本地编辑未实现 |
| [702028:Te2Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:1152) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:Text](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2365) | 702028:Text | — | React-Konva 画布原语或画布容器，不是独立业务卡；幻灯片交互编辑尚未实现 |
| [702028:TextColorIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2586) | 702028:TextColorIcon | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [702028:TextExpandIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2593) | 702028:TextExpandIcon | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [702028:Tr4](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:1209) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:Tt4](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:1161) | 702028:CanvasOverlay | — | HTML 幻灯片画布覆盖层的内部绘制子项，依编辑器状态呈现；本地编辑未实现，具体交互待逐项核验 |
| [702028:TvComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:2057) | 702028:TextExpandIcon | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [702028:eJ](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:755) | 702028:CanvasOverlay | — | React-Konva 桥接、画布原语或上下文基础设施，不是独立业务卡 |
| [702028:eK](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:753) | 702028:CanvasOverlay、702028:Rect | — | React-Konva 桥接、画布原语或上下文基础设施，不是独立业务卡 |
| [702028:eO](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:751) | 702028:CanvasOverlay、702028:Layer | — | React-Konva 桥接、画布原语或上下文基础设施，不是独立业务卡 |
| [702028:eQ](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:758) | 702028:CanvasOverlay、702028:Stage | — | React-Konva 桥接、画布原语或上下文基础设施，不是独立业务卡 |
| [702028:eY](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:754) | 702028:CanvasOverlay | — | React-Konva 桥接、画布原语或上下文基础设施，不是独立业务卡 |
| [702028:e_](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:752) | 702028:CanvasOverlay、702028:Group | — | React-Konva 桥接、画布原语或上下文基础设施，不是独立业务卡 |
| [702028:useX](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702028.tsx:258) | 702028:IframeRegisterEvent | — | iframe 消息和保存监听实现，按 slideId 与窗口来源过滤；本地预览不执行脚本 |
| [796604:ImageIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-796604.tsx:535) | 796604:ImageIcon | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [857513:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-857513.tsx:26) | 857513:default | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [857513:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-857513.tsx:29) | 857513:default | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [918390:Redo2Icon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-918390.tsx:568) | 918390:Redo2Icon | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [918390:Undo2Icon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-918390.tsx:569) | 918390:Undo2Icon | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [97991:A](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-97991.tsx:148) | 97991:default | onMouseDown、onMouseMove | 虚拟列表内部布局及滚动辅助，不是独立对话卡 |
| [97991:Filler](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-97991.tsx:20) | 97991:default | onResize | 虚拟列表内部布局及滚动辅助，不是独立对话卡 |
| [97991:H1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-97991.tsx:56) | 97991:default | — | 虚拟列表内部布局及滚动辅助，不是独立对话卡 |
| [97991:List](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-97991.tsx:360) | 97991:default | onInnerResize、onMouseEnter、onResize、onScroll、onStartMove、onStopMove | 虚拟列表内部布局及滚动辅助，不是独立对话卡 |
| [97991:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-97991.tsx:1200) | 97991:default | — | 虚拟列表基础设施；不是独立对话卡 |
| [981480:AComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:274) | 981480:eX | — | rc-menu 的子菜单、上下文或菜单项内部符号；表格筛选的完整交互仍需核验 |
| [981480:EAComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:799) | 981480:eX | — | rc-menu 的子菜单、上下文或菜单项内部符号；表格筛选的完整交互仍需核验 |
| [981480:EPComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:744) | 981480:eX | onPopupVisibleChange | rc-menu 的子菜单、上下文或菜单项内部符号；表格筛选的完整交互仍需核验 |
| [981480:Eg](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:459) | 981480:eX | — | rc-menu 的子菜单、上下文或菜单项内部符号；表格筛选的完整交互仍需核验 |
| [981480:SubMenuList](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:624) | 981480:eX | — | rc-menu 的子菜单、上下文或菜单项内部符号；表格筛选的完整交互仍需核验 |
| [981480:eD](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:854) | 981480:eX | onItemClick、onVisibleChange | rc-menu 的子菜单、上下文或菜单项内部符号；表格筛选的完整交互仍需核验 |
| [981480:eX](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:1133) | 981480:eX | onActive、onInactive、onItemClick、onOpenChange | rc-menu 主菜单组件，支持焦点、选择和子菜单；需按表格筛选调用场景核验 |
| [981480:o](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:27) | 981480:o | — | 源码静态图标或图标工厂；不是独立业务组件，本地图形尚未逐项核对 |
| [981480:submenu](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-981480.tsx:1008) | 981480:eX | — | rc-menu 的子菜单、上下文或菜单项内部符号；表格筛选的完整交互仍需核验 |

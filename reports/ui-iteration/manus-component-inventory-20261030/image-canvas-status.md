# 图片画布源码符号逐项状态

本表只覆盖同模块静态符号；基础图元、图标和业务组件混合。代码接入不代表完整功能或官方视觉验收。

| 源码符号 | 本地状态 | 说明 | 官方同状态证据 |
| --- | --- | --- | --- |
| [E1q](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:65598) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [E1J](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:65607) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [E2r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:65629) | [本地实现](../../../packages/demo/visual/voice-input.css) | 已接入无音量输入时的静态波形基线，双端对话与画布共用本地语音状态；实时音量和真实录音未接入 | 待统一对比 |
| [R1q](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134031) | [本地实现](../../../packages/demo/browser/image-canvas.ts) | 按目标分派画布、图片、视频、标记和评论菜单；含视频的混合选区仅显示删除，复制和剪切不可用；外部粘贴及真实服务仍缺 | 待统一对比 |
| [R2r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134150) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R2m](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134350) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R2f](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134372) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R2b](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134416) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R2I](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134428) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 单图和多选拖动按屏幕六像素吸附，显示边缘／中心辅助线与端点；双端单图拖动、取消、撤销重做及多选几何检查通过 | 待统一对比 |
| [R2T](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134450) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 未选中图片在选择、标记与批注模式、未选中视频在选择模式显示悬浮边框；拖动时隐藏并按画布缩放调整线宽；预览选中及精确外观仍待核验 | 待统一对比 |
| [R2H](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134471) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 图片和视频选择分别显示边框，支持独立身份、混合多选及关闭工作区后恢复；原件缺失或只读时不能局部变换 | 待统一对比 |
| [R25](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134527) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 单图名称、原始分辨率和拖动时隐藏已接入并通过双端专项；精确字体与位置待核对 | 待统一对比 |
| [R24](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134607) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 单项四角等比变换与本地尺寸恢复已通过双端专项；辅助线和完整标记分支仍缺 | 待统一对比 |
| [R3v](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134820) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R3N](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134861) | [画布实现](../../../packages/demo/browser/image-canvas.ts)、[图片操作](../../../packages/demo/browser/image-canvas-tools.ts) | 已接入模拟放大、去背景及识别时的画布遮罩、扫描／呼吸动效与明确模拟状态；上传、应用批注等处理分支和真实服务仍缺 | 待统一对比 |
| [R3U](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134982) | [画布实现](../../../packages/demo/browser/image-canvas-text.ts) | 显式模拟识别记录可显示多边形区域、选中状态和按修改先后排序的编号；桌面及手机功能回归通过，真实识别未接入 | 待统一对比 |
| [R36](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135069) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 显式记录的生成模型和画布生成中状态已接入；源码动效、精确外观和更多模型状态仍缺 | 待统一对比 |
| [R38](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135161) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 仅对显式 generating 画布阶段显示蓝色图片占位，图标随缩放限幅；状态变更保持对象身份，双端状态及媒体回归通过 | 待统一对比 |
| [r6e](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135173) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R6b](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135404) | [视频画布实现](../../../packages/demo/browser/canvas-video.ts) | 仅显式生成阶段显示视频占位，状态保持事件身份；精确样式待核验 | 待统一对比 |
| [R6w](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135427) | [视频画布实现](../../../packages/demo/browser/canvas-video.ts) | 本地视频首帧、加载中、损坏原件和缺失原件状态已区分；远端资源未接入 | 待统一对比 |
| [R6B](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135452) | [视频画布实现](../../../packages/demo/browser/canvas-video.ts) | 真实本地视频加载后显示画布内播放按钮，按画布缩放限制屏幕尺寸；精确图形待核验 | 待统一对比 |
| [R6M](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135513) | [视频画布实现](../../../packages/demo/browser/canvas-video.ts) | 本地视频支持单项和混合选择、拖动、等比缩放、播放及撤销；纯视频画布入口与真实服务仍缺 | 待统一对比 |
| [r6T](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135722) | [视频画布实现](../../../packages/demo/browser/canvas-video.ts) | 仅按媒体事件显式的图片事件 ID 和坐标在画布投影视频；没有图片工作区的视频入口仍缺 | 待统一对比 |
| [R6G](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135747) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 区域批注的拖动选框已实现并通过双端专项；标记工具分支和精确外观仍缺 | 待统一对比 |
| [R64](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135790) | [本地实现](../../../packages/demo/browser/image-canvas-marks.ts) | 已接入随画布缩放的本地标记序号、选择及删除；双端标记专项通过 | 待统一对比 |
| [R69](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135805) | [本地实现](../../../packages/demo/browser/image-canvas-marks.ts) | 已接入单点／区域标记、输入区引用及撤销恢复；双端标记专项通过 | 待统一对比 |
| [R5c](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135862) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 图片与视频混合组选区可整体拖动、四角等比缩放及撤销；缺失原件和只读时阻止部分变换；真实触屏仍待验证 | 待统一对比 |
| [R5m](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136295) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 按 EditorBrushing 对图片和视频做相交框选、实时选框与取消，保留各自身份；真实触屏仍待验证 | 待统一对比 |
| [R5N](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136316) | [视频画布实现](../../../packages/demo/browser/canvas-video.ts) | 已区分画布内播放与独立预览，支持关闭、失败与重试；官方外观及真实触屏待核验 | 待统一对比 |
| [R5E](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136372) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R5O](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136593) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R5X](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136610) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 桌面画布展开和 Esc 返回、平板展开与恢复分栏已通过专项；移动窄屏使用全屏工作区 | 待统一对比 |
| [R56](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136633) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R4o](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136652) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R4N](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136841) | 未确认等价实现 | 画布快照及服务端资源与会话同步；当前仅有本地标签页状态，本期计划不接真实后端 | 待统一对比 |
| [R4G](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137201) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [R43](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137219) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [R46](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137228) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [R45](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137231) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [R44](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137234) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R47](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137249) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R7d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137298) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [R7p](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137307) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [R7m](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137316) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [R7f](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137325) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [R75](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137376) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R79](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137406) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R78](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137485) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R9h](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137715) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [R8f](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137863) | [生成输入](../../../packages/demo/browser/image-canvas-reference-picker.ts) | 已接入添加菜单、本地上传及画布内可用图片选择弹窗，支持确认、取消、作用域隔离和失效关闭；视觉待统一核验 | 待统一对比 |
| [R8A](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137901) | [生成输入](../../../packages/demo/browser/image-canvas-generator.ts) | 已接入模拟录音、取消及模拟转写状态；不访问麦克风、不添加虚构文字，真实录音与转写未接入 | 待统一对比 |
| [R8k](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137923) | [生成输入](../../../packages/demo/browser/image-canvas-generator.ts) | 生成面板标题、关闭及 Escape 返回已接入；视觉细节待核验 | 待统一对比 |
| [R8O](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137941) | [生成输入](../../../packages/demo/browser/image-canvas-generator.ts) | 已显示 80px 参考图缩略图、悬浮预览、原件预览和移除；文件不可读时禁止提交 | 待统一对比 |
| [R8U](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137951) | [生成输入](../../../packages/demo/browser/image-canvas-generator.ts) | 支持画布图片和本标签页直接上传、最多五张、按选择顺序排列及横向翻动；上传原件不跨刷新保留 | 待统一对比 |
| [R8V](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138023) | [生成输入](../../../packages/demo/browser/image-canvas-generator.ts) | 支持提示词、模型、画布或上传参考图、草稿及本地模拟提交；真实生成、录音与转写仍缺 | 待统一对比 |
| [SeS](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138546) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [SeW](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138602) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [SeY](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138627) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 多选浮动工具条已接入对齐、排列和本地原件 ZIP 下载；完整应用桌面与手机回归通过 | 待统一对比 |
| [Se1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138673) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [Sta](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138697) | [画布实现](../../../packages/demo/browser/image-canvas-text.ts) | 已接入模拟识别状态的编辑工具条、修改数量、取消和模拟应用；不会调用服务或修改原图 | 待统一对比 |
| [Stu](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138993) | 未确认等价实现 | 源码预留图片扩展面板，仅显示 Coming soon；当前未找到可达交互入口，不添加臆造入口 | 待统一对比 |
| [StN](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139016) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [StP](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139025) | 未确认等价实现 | 图标、快捷键提示或基础外观；精确图形与样式待核验 | 待统一对比 |
| [StJ](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139053) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 单选图片工具条已接入放大、去背景及文字编辑；有明确模拟识别记录时可编辑选区，无记录时提示未调用识别服务 | 待统一对比 |
| [St2](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139363) | 未确认等价实现 | 源码预留移除器面板，仅显示 Coming soon；当前未找到可达交互入口，不添加臆造入口 | 待统一对比 |
| [SrD](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139425) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已接入 2K／4K／8K 尺寸选择、比例预览、尺寸限制和模拟处理状态；真实放大与生成对象仍缺 | 待统一对比 |
| [SrM](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139626) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 按单选／多选显示图片工具条；只要选区包含视频即隐藏图片工具条和纯图片批量下载；模拟文字编辑及只读限制已接入 | 待统一对比 |
| [SrG](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139827) | [画布实现](../../../packages/demo/browser/image-canvas-text.ts) | 已接入文字选区弹层、输入、保存与取消；草稿按画布和原图隔离，真实 OCR 与生成服务未接入 | 待统一对比 |
| [SsD](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139978) | [生成输入](../../../packages/demo/browser/image-canvas-generator.ts) | 已接入视频提示词、模型、比例、分辨率、时长、参考图和作用域草稿；打开输入时创建本地临时占位，比例切换同步尺寸；关闭、切换和只读时移除，提交沿用占位位置；只保存无文件的模拟失败事件，真实服务仍缺 | 待统一对比 |
| [SsX](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:140561) | [视频画布实现](../../../packages/demo/browser/canvas-video.ts) | 视频浮动工具条支持本地原件预览、下载和删除；只读时限制删除，跨会话外联未接入 | 待统一对比 |
| [SsJ](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:140638) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |
| [Ss1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:140642) | [画布实现](../../../packages/demo/browser/image-canvas.ts) | 已部分实现，须完成同状态核验 | 待统一对比 |

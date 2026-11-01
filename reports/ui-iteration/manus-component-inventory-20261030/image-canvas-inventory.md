# Manus 生成图片画布：同模块静态组件线索

由 `RlW` 的画布打开动作追到侧栏 `canvas → SsJ → Ss1`。本表包含包装器、图标及画布原语，数量不是独立业务组件数；动态、跨模块和适配器仍需追踪，也不代表本地已经实现。

| 符号 | 直接本模块子项 | 交互线索 | 文案线索 |
| --- | --- | --- | --- |
| [E1q](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:65598) | — | — | — |
| [E1J](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:65607) | — | — | — |
| [E2r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:65629) | — | — | — |
| [R1q](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134031) | — | — | Delete / Paste / Copy / Cut |
| [R2r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134150) | — | onChange、onClick、onKeyDown、onMouseDown | Add a comment. / Send(↵) |
| [R2m](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134350) | — | — | — |
| [R2f](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134372) | R2m | onContextMenu、onMouseDown、onMouseEnter、onMouseLeave、onTap | — |
| [R2b](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134416) | — | — | — |
| [R2I](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134428) | — | — | — |
| [R2T](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134450) | — | — | — |
| [R2H](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134471) | — | — | — |
| [R25](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134527) | — | — | — |
| [R24](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134607) | R25 | onMouseDown、onTransform、onTransformEnd、onTransformStart | — |
| [R3v](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134820) | — | — | Image loading failed / Generation failed |
| [R3N](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134861) | — | — | Analyzing... / Uploading... / Removing... / Upscaling... / Text editing... / Applying... / Generating... / Loading... |
| [R3U](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:134982) | — | onClick、onMouseDown、onMouseEnter、onMouseLeave、onTap | — |
| [R36](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135069) | — | — | Generating with {model} |
| [R38](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135161) | — | — | — |
| [r6e](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135173) | R36、R38、R3N、R3U、R3v | onContextMenu、onDragEnd、onDragMove、onDragStart、onMouseDown、onMouseEnter、onMouseLeave、onMouseUp、onTap | — |
| [R6b](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135404) | — | — | — |
| [R6w](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135427) | R3N、R3v、R6b | — | Preview unavailable |
| [R6B](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135452) | — | onClick、onMouseDown、onMouseEnter、onMouseLeave、onMouseUp、onTap、onTouchStart | Play video |
| [R6M](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135513) | R6B、R6w | onDblClick、onDblTap、onDragEnd、onDragMove、onDragStart、onMouseDown、onMouseEnter、onMouseLeave、onMouseUp、onPlay、onSelect、onTap | — |
| [r6T](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135722) | R6M、r6e | onPlay | — |
| [R6G](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135747) | — | — | — |
| [R64](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135790) | — | — | — |
| [R69](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135805) | R64 | onContextMenu、onMouseDown、onMouseEnter、onMouseLeave、onMouseUp、onTap | — |
| [R5c](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:135862) | — | onContextMenu、onDragEnd、onDragMove、onDragStart、onMouseDown、onMouseUp、onTransform、onTransformEnd、onTransformStart | — |
| [R5m](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136295) | — | — | — |
| [R5N](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136316) | — | onClick、onErrorCapture、onKeyDown、onLoadedDataCapture、onMouseDown、onPointerDown | The video could not be loaded. / Retry / Close video |
| [R5E](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136372) | R1q、R24、R2H、R2I、R2T、R2b、R2f、R2r、R5N、R5c、R5m、R69、R6G、r6T | onClose、onContextMenu、onDragEnter、onDragLeave、onDragOver、onDrop、onMouseDown、onMouseLeave、onMouseMove、onMouseUp、onTouchMove、onTouchStart | — |
| [R5O](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136593) | — | onClick | Close |
| [R5X](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136610) | — | onClick | Exit fullscreen / Fullscreen |
| [R56](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136633) | — | onClick | Undo / Redo |
| [R4o](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136652) | — | — | You have unfinished comment edits. Please apply them before switching editing tools. / You have unfinished mark edits. Please apply them before switching editing tools. |
| [R4N](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:136841) | — | — | — |
| [R4G](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137201) | — | — | — |
| [R43](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137219) | — | — | — |
| [R46](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137228) | — | — | — |
| [R45](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137231) | — | — | — |
| [R44](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137234) | R43、R45、R46 | onCheckedChange、onClick | Shortcuts and Gestures / Preference / Use scroll wheel zoom / Right-click and drag to pan / Canvas operations / Zoom in / Zoom out / Zoom to fit |
| [R47](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137249) | R44、R4G | onClick、onClose、onVisibleChange | Duplicate Selection / Shortcuts and Gestures / Canvas settings |
| [R7d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137298) | — | — | — |
| [R7p](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137307) | — | — | — |
| [R7m](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137316) | — | — | — |
| [R7f](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137325) | — | — | — |
| [R75](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137376) | R7m | onClick、onMouseEnter、onMouseLeave | Delete |
| [R79](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137406) | R75 | onClick、onVisibleChange | Click or select an area to edit. / Exit / Undo / Redo / Discard changes. / All comments will be discarded. / Cancel / Discard |
| [R78](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137485) | R4G、R79、R7d、R7f、R7m、R7p | onClick、onMouseDown、onVisibleChange | You have unfinished comment edits. Please apply them before switching editing tools. / You have unfinished mark edits. Please apply them before switching editing tools. / Select / Hand tool / Move tools / Upload image / Generate image / Image tools |
| [R9h](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137715) | R4G | onClick、onMouseDown | Zoom in / Zoom out / Zoom to 100% / Zoom to fit / Zoom to selection |
| [R8f](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137863) | R7p | onClick | Upload Image / Select from Canvas |
| [R8A](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137901) | E1J、E1q、R8f | onClick、onSelectFromCanvas、onUploadImages | Cancel / Transcribing... / Transcribe / Voice input / Send(↵) |
| [R8k](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137923) | — | onClick | Generate Image / Close |
| [R8O](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137941) | — | onClick | — |
| [R8U](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:137951) | R8O | onClick、onRemove | — |
| [R8V](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138023) | E2r、R8A、R8U、R8k | onCancelRecording、onChange、onClick、onClose、onConfirmRecording、onKeyDown、onMouseDown、onRemove、onSelectFromCanvas、onSelectModel、onSend、onStartRecording、onUploadImages | Generation failed / No image URL in response / Voice input is already in use / Something went wrong. Please try again. / No audio content detected / Your credits have been used up. Buy an add-on for more credits. / Describe what you want to create... |
| [SeS](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138546) | — | onClick、onVisibleChange | Align / Align left / Horizontal center / Align right / Align top / Vertical center / Align bottom |
| [SeW](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138602) | — | onClick、onVisibleChange | Arrange / Vertical space / Horizontal space / Auto arrange |
| [SeY](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138627) | SeS、SeW | onClick | Preparing download... / Download |
| [Se1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138673) | — | — | — |
| [Sta](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138697) | Se1 | onClick | Edit text / Extracting text... / {numberOfTextEdits} text edits / Select a text area to edit / Cancel / Apply |
| [Stu](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:138993) | — | onClick | Expand / Coming soon |
| [StN](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139016) | — | — | — |
| [StP](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139025) | — | — | — |
| [StJ](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139053) | Se1、StN、StP | onClick | Failed to remove background / Max width / height {maxResolution} / Upscale / Remove bg / Edit text / Download / Preview / Copy |
| [St2](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139363) | — | onClick | Remover / Coming soon |
| [SrD](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139425) | StP | onClick | Upscale failed / Back / Upscale |
| [SrM](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139626) | SeY、SrD、St2、StJ、Sta、Stu | onBack、onEditText、onPanelChange | Unrecognized text |
| [SrG](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139827) | — | onChange、onClick | Text content / Enter new text... / Cancel / Save |
| [SsD](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:139978) | R8U、R8f | onChange、onClick、onKeyDown、onMouseDown、onRemove、onSelectFromCanvas、onUploadImages | {seconds}s / {model} supports one reference image. / {model} supports up to {count} reference images. / Upload failed / Generation failed / Generate video / Close / Describe what you want to create... |
| [SsX](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:140561) | — | onClick | Failed to download video / Preview / Download / Delete |
| [SsJ](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:140638) | Ss1 | — | — |
| [Ss1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-929165.tsx:140642) | R47、R4N、R4o、R56、R5E、R5O、R5X、R78、R8V、R9h、SrG、SrM、SsD、SsX | onClick、onMouseDown、onPointerDown | — |

未解析或局部遮蔽：0 处，详见 JSON。

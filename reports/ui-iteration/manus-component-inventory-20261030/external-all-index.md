# Manus 对话流外部导出：全量静态发现索引

范围是已解析的直接外部导出及各自模块内的静态 JSX；图标、包装器、别名和业务组件混合，未穷举动态和跨模块依赖。明确标识的图标工厂别名仅为自动静态分类，不代表本地图标已经实现；未人工核查不等于未实现，也不等于已完成。

导出 177，去重符号 308，导出解析错误 0，未解析引用 18。

| 外部导出 | 已定位符号数 | 未解析数 | 人工核查 |
| --- | ---: | ---: | --- |
| 100896:ArrowUpIcon | 1 | 0 | 静态图标别名 arrow-up，目标 392426；本地实现与视觉待核查 |
| 106278:LockKeyholeIcon | 1 | 0 | 静态图标别名 lock-keyhole，目标 520234；本地实现与视觉待核查 |
| 106278:ShieldIcon | 1 | 0 | 静态图标别名 shield，目标 333447；本地实现与视觉待核查 |
| 108671:ProductName | 2 | 0 | 产品名称与品牌文案包装；本地保留 Team Harness 品牌 |
| 115217:FolderClosedIcon | 1 | 0 | 静态图标别名 folder-closed，目标 220129；本地实现与视觉待核查 |
| 127698:Popover | 2 | 0 | 通用浮层支持受控／非受控、点击或悬浮触发、父级关闭和退出时序；本地浮层原语已有，嵌套与全部状态待核对 |
| 141393:AttachmentLoadingIcon | 2 | 0 | 文件底图叠加上传进度及未知进度样式；双端本地文件卡已有进度状态，具体视觉待核对 |
| 141393:default | 2 | 0 | 双端已按显式记录显示文件底图、确定及未知进度圆环、上传失败及不可打开状态；本地附件专项通过，真实上传未接入 |
| 143103:default | 1 | 0 | 通用下拉选择控件；被轮次分派复用，选择、禁用及焦点待核对 |
| 176220:EyeIcon | 1 | 0 | 静态图标别名 eye，目标 47052；本地实现与视觉待核查 |
| 185434:default | 2 | 0 | 图标工厂生成的 panels-top-left 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 195183:Avatar | 3 | 0 | 用户头像按 URL 加载并在错误后回退到首字母或默认图标；本地头像可展示，完整状态与视觉待核对 |
| 195183:TeamAvatar | 3 | 0 | 团队账号与团队数据就绪时显示团队头像；本地团队信息为模拟数据 |
| 198656:AtomIcon | 1 | 0 | 静态图标别名 atom，目标 236797；本地实现与视觉待核查 |
| 206493:Translations | 1 | 0 | 本地化文本与组件占位插值包装，不是独立对话业务组件 |
| 211956:CircleUserRound | 1 | 0 | 静态图标别名 circle-user-round，目标 51979；本地实现与视觉待核查 |
| 23377:default | 2 | 0 | 图标工厂生成的 folder-key 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 236788:ShopifyAppIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 236788:SlackIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 240513:ArrowUpRightIcon | 1 | 0 | 静态图标别名 arrow-up-right，目标 249517；本地实现与视觉待核查 |
| 240513:Highlighter | 2 | 0 | 自动转义高亮组件的包装；本地搜索高亮使用现有文本呈现，具体搜索行为待核对 |
| 241665:ChevronDownIcon | 1 | 0 | 静态图标别名 chevron-down，目标 330745；本地实现与视觉待核查 |
| 244146:PauseIcon | 1 | 0 | 静态图标别名 pause，目标 46465；本地实现与视觉待核查 |
| 259158:DeployCardEditIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 259158:ExitIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 259158:LinkItemIcon | 3 | 0 | 按页面、沙箱、发布及空间状态显示图标、加载和发布标记；本地链接阅读器已有部分状态，完整图标映射待实现 |
| 259158:UploadIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 275148:CustomSkillIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 275148:EllipsisIcon | 1 | 0 | 静态图标别名 ellipsis，目标 870605；本地实现与视觉待核查 |
| 275148:GeistLoading | 2 | 0 | 三个依次闪烁的基础加载点；本地加载及减少动效状态待核对 |
| 275148:StyledTextarea | 2 | 0 | 带输入法组合保护、禁用和焦点样式的基础文本域；本地输入框已有组合保护，样式和所有使用方待核对 |
| 275148:UserRoundIcon | 1 | 0 | 静态图标别名 user-round，目标 676795；本地实现与视觉待核查 |
| 28094:SimpleBar | 1 | 0 | 通用自定义滚动容器；本地使用已有滚动容器，自动隐藏和嵌套滚动细节待核对 |
| 285730:Skeleton | 1 | 0 | 脉冲骨架占位基础组件；本地存在加载占位，不代表各使用位置已完整实现 |
| 292370:OverflowTooltip | 1 | 0 | 按实际溢出与 ResizeObserver 决定是否展示提示；本地部分提示已实现，通用溢出场景待核对 |
| 307473:CloudIcon | 1 | 0 | 静态图标别名 cloud，目标 873257；本地实现与视觉待核查 |
| 310500:GlobeIcon | 1 | 0 | 静态图标别名 globe，目标 185223；本地实现与视觉待核查 |
| 310500:LinkIcon | 1 | 0 | 静态图标别名 link，目标 458570；本地实现与视觉待核查 |
| 311764:BanIcon | 1 | 0 | 静态图标别名 ban，目标 66642；本地实现与视觉待核查 |
| 318150:CheckIcon | 1 | 0 | 核查为可设尺寸与颜色的成功勾选 SVG；本地使用 check 图标，精确图形待统一视觉核验 |
| 320301:SparklesSoftFilledIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 323767:SquareTerminalIcon | 1 | 0 | 静态图标别名 square-terminal，目标 994235；本地实现与视觉待核查 |
| 327063:AddonWidgetAnchoredShare | 2 | 0 | 插件资源的锚定分享入口；真实插件分享未接入 |
| 330902:ChevronUpIcon | 1 | 0 | 静态图标别名 chevron-up，目标 39420；本地实现与视觉待核查 |
| 333363:MessagesSquare | 1 | 0 | 静态图标别名 messages-square，目标 576958；本地实现与视觉待核查 |
| 339618:AttachmentSlidesIcon | 3 | 0 | 按明暗主题切换的幻灯片附件图标；本地图标待核对 |
| 339618:default | 1 | 0 | 跟随主题的文件类型 SVG；各类图标视觉待核对 |
| 342888:MoveRightIcon | 1 | 0 | 静态图标别名 move-right，目标 317902；本地实现与视觉待核查 |
| 343826:MarkdownContent | 3 | 0 | 分块 Markdown 渲染，处理流式尾部、公式、链接、表格和本地图片；本地共享 Markdown 解析与流式分块已实现，具体差异待核对 |
| 35421:Volume2Icon | 1 | 0 | 静态图标别名 volume-2，目标 957927；本地实现与视觉待核查 |
| 358320:VolumeXIcon | 1 | 0 | 静态图标别名 volume-x，目标 422001；本地实现与视觉待核查 |
| 378581:DownloadIcon | 1 | 0 | 静态图标别名 download，目标 551679；本地实现与视觉待核查 |
| 379627:default | 2 | 0 | 图标工厂生成的 waypoints 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 390271:UserAvatar | 3 | 0 | 图片加载失败后按用户名首字母和稳定颜色回退，可选会员标识；本地头像已有回退，会员标识及各状态待核对 |
| 394466:default | 2 | 0 | 图标工厂生成的 circle-check 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 402157:RotateCwIcon | 1 | 0 | 静态图标别名 rotate-cw，目标 196573；本地实现与视觉待核查 |
| 402157:TriangleAlertIcon | 1 | 0 | 静态图标别名 triangle-alert，目标 150780；本地实现与视觉待核查 |
| 424420:MoreHorizontalIcon | 1 | 0 | 静态图标别名 ellipsis，目标 870605；本地实现与视觉待核查 |
| 424420:PenLineIcon | 1 | 0 | 静态图标别名 pen-line，目标 898375；本地实现与视觉待核查 |
| 424420:SquareArrowOutUpRightIcon | 1 | 0 | 静态图标别名 square-arrow-out-up-right，目标 649073；本地实现与视觉待核查 |
| 424420:Trash2Icon | 1 | 0 | 静态图标别名 trash-2，目标 616200；本地实现与视觉待核查 |
| 44465:MailIcon | 1 | 0 | 核查为可设尺寸与颜色的邮件信封 SVG；本地使用 mail 图标，精确图形待统一视觉核验 |
| 450762:default | 2 | 0 | 图标工厂生成的 audio-lines 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 451341:VideoReferencePreview | 2 | 0 | 双端按视频模型、动态图形和模板记录显示悬浮／焦点提示及本地缩略图；示例视频未采集，不发起远程播放 |
| 473475:default | 2 | 0 | 图标工厂生成的 file-down 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 476368:DatePicker | 3 | 0 | 按当前语言加载日期选择器并挂载到对话框根；本地日历输入可用，完整日期浮层待核对 |
| 488179:WorkflowIcon | 1 | 0 | 静态图标别名 workflow，目标 557375；本地实现与视觉待核查 |
| 49078:Image | 4 | 0 | 通用图片加载、错误占位和点击预览；本地图片读取、加载失败和预览已实现，视觉与全部输入来源待核对 |
| 49078:ImageGenerating | 2 | 0 | 生成中图片的环形加载图标；本地有生成状态和减少动效，视觉待统一校准 |
| 49437:MailIcon | 1 | 0 | 静态图标别名 mail，目标 507301；本地实现与视觉待核查 |
| 503779:MapPinIcon | 1 | 0 | 静态图标别名 map-pin，目标 488187；本地实现与视觉待核查 |
| 506904:AnimatePresence | 4 | 0 | 动画进入退出和卸载时序基础设施，不是独立业务卡；本地动效和减少动效待核对 |
| 506904:motion | 2 | 0 | 动画元素工厂，不是独立业务卡；各组件时序仍需单独实现或核对 |
| 507983:default | 1 | 0 | 重新导出 229932 的 Next Image；属于共享图片组件而非独立业务卡 |
| 515328:default | 2 | 0 | 图标工厂生成的 circle-alert 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 523565:Logo | 1 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 526437:FileShareContent | 3 | 0 | 双端本地文件分享范围弹层；仅显式模拟权限，真实分享和外链未接入 |
| 530345:AlignLeftIcon | 1 | 0 | 静态图标别名 text-align-start，目标 341650；本地实现与视觉待核查 |
| 530345:PresentationChartIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 530596:FaviconImage | 1 | 0 | 来源或连接器图标含加载与回退；本地不远程抓取 favicon |
| 535271:default | 2 | 0 | 图标工厂生成的 gamepad-2 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 538179:AddonWebComponentRenderer | 3 | 1 | 加载插件 Web 组件及其内容，依赖插件运行环境；真实插件未接入 |
| 538719:SmartphoneIcon | 1 | 0 | 静态图标别名 smartphone，目标 927552；本地实现与视觉待核查 |
| 561349:CornerDownRightIcon | 1 | 0 | 静态图标别名 corner-down-right，目标 886259；本地实现与视觉待核查 |
| 565160:FileIcon | 1 | 0 | 按文件类型、扩展名和关联平台分派图标；本地文件卡仍有简化标记，完整类型与图标映射待实现 |
| 577260:EndIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 584867:ShieldCheckIcon | 1 | 0 | 静态图标别名 shield-check，目标 493824；本地实现与视觉待核查 |
| 593116:Loader2Icon | 1 | 0 | 静态图标别名 loader-circle，目标 983170；本地实现与视觉待核查 |
| 595349:DesktopDownloadIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 598195:HtmlSandboxPreviewer | 2 | 0 | HTML 内容的沙箱预览器；本地预览已有隔离，引用和完整源码交互待核对 |
| 610354:SkillIcon | 2 | 2 | 技能类型图标及回退；本地技能组件已接入图标，图标映射与视觉待统一校准 |
| 610354:SlidesIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 627187:ClockIcon | 1 | 0 | 静态图标别名 clock，目标 807278；本地实现与视觉待核查 |
| 632621:Textarea | 1 | 0 | 通用文本输入框，属于基础控件；各状态与焦点待逐场景核对 |
| 636514:ArrowRightIcon | 1 | 0 | 静态图标别名 arrow-right，目标 806172；本地实现与视觉待核查 |
| 636514:Checkbox | 2 | 1 | 选中、半选和未选基础选择控件；文件批量选择及其状态已实现，逐状态视觉待统一校准 |
| 636514:FolderIcon | 1 | 0 | 静态图标别名 folder，目标 317443；本地实现与视觉待核查 |
| 636514:SquareCheckIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 636514:SquareUncheckIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 643011:TriggerClockIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 649073:default | 2 | 0 | 图标工厂生成的 square-arrow-out-up-right 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 661144:XIcon | 1 | 0 | 静态图标别名 x，目标 895918；本地实现与视觉待核查 |
| 662183:default | 2 | 0 | 图标工厂生成的 circle-x 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 662621:SlidesItem | 27 | 5 | 幻灯片成果缩略图和详情入口；专用幻灯片预览与编辑待核对 |
| 672724:EditImageSelectionLineIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 679160:default | 6 | 2 | 支持分页、选择与虚拟列表的通用表格；本地任务表已部分实现 |
| 683139:BotIcon | 1 | 0 | 静态图标别名 bot，目标 362427；本地实现与视觉待核查 |
| 683139:CalendarDaysIcon | 1 | 0 | 静态图标别名 calendar-days，目标 416156；本地实现与视觉待核查 |
| 683139:DatabaseIcon | 1 | 0 | 静态图标别名 database，目标 822087；本地实现与视觉待核查 |
| 685794:TeamIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 702445:ChevronRightIcon | 1 | 0 | 静态图标别名 chevron-right，目标 162453；本地实现与视觉待核查 |
| 704637:When | 1 | 0 | 条件返回子节点或空，不产生独立视觉组件 |
| 71484:LifeCycle | 1 | 0 | 挂载与卸载回调包装，不产生独立视觉组件 |
| 722240:default | 2 | 0 | 图标工厂生成的 moon-star 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 723117:MailManusIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 72320:Loading | 1 | 0 | 支持参数化尺寸和动画的加载基础组件；本地有加载状态，视觉及同步动画待核对 |
| 723351:default | 2 | 0 | 图标工厂生成的 rss 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 726263:Maximize2Icon | 1 | 0 | 静态图标别名 maximize-2，目标 23578；本地实现与视觉待核查 |
| 733674:LinkPayIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 735688:FileActionsDropdown | 2 | 0 | 文件动作菜单，承载下载、引用、保存或分享等上下文动作；各文件类型和权限分支待补齐 |
| 735824:SlateEditor | 7 | 3 | 计划卡所用富文本编辑器，双端段落、标题、普通及待办列表和常用格式通过本地专项；其他格式仍缺，无法往返的 Markdown 使用原文编辑。 |
| 736460:MeetingIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 743927:RefreshCwIcon | 1 | 0 | 静态图标别名 refresh-cw，目标 40889；本地实现与视觉待核查 |
| 75398:ShieldCheckIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 75398:SparklesStarIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 755363:QrCodeWithLogo | 2 | 0 | 带中心标识的二维码；需真实可用地址才可生成，当前不伪造发布链接 |
| 758013:CheckIcon | 1 | 0 | 静态图标别名 check，目标 826720；本地实现与视觉待核查 |
| 781919:SparklesIcon | 1 | 0 | 静态图标别名 sparkles，目标 138356；本地实现与视觉待核查 |
| 781919:VideoIcon | 1 | 0 | 静态图标别名 video，目标 342562；本地实现与视觉待核查 |
| 788018:MobileDevThumbnail | 2 | 0 | 移动应用项目封面及状态缩略图；本地项目卡与封面状态待核对 |
| 788018:UploadIcon | 1 | 0 | 静态图标别名 upload，目标 517764；本地实现与视觉待核查 |
| 788018:WideResearchIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 788601:ExternalLinkIcon | 1 | 0 | 静态图标别名 external-link，目标 669970；本地实现与视觉待核查 |
| 794102:default | 2 | 0 | 图标工厂生成的 package-check 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 796048:CircleXIcon | 1 | 0 | 静态图标别名 circle-x，目标 662183；本地实现与视觉待核查 |
| 796048:QuoteIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 80519:InfoIcon | 1 | 0 | 静态图标别名 info，目标 101329；本地实现与视觉待核查 |
| 805876:PlusIcon | 1 | 0 | 静态图标别名 plus，目标 460604；本地实现与视觉待核查 |
| 809939:SquarePlusIcon | 1 | 0 | 静态图标别名 square-plus，目标 793470；本地实现与视觉待核查 |
| 814466:CircleHelpIcon | 1 | 0 | 静态图标别名 circle-question-mark，目标 918732；本地实现与视觉待核查 |
| 821879:ShieldAlertIcon | 1 | 0 | 静态图标别名 shield-alert，目标 765342；本地实现与视觉待核查 |
| 829677:DropdownMenu | 2 | 1 | 共享下拉菜单及其加载图标；本地使用对应菜单原语，需逐调用场景核对 |
| 829677:DropdownMenuItem | 2 | 1 | 共享下拉菜单项，提供状态和图标；本地使用对应菜单原语，需逐调用场景核对 |
| 839420:LiveStatusLoading | 2 | 0 | 使用循环 Lottie 动画的实时状态加载图标；本地有加载状态，具体动效待统一实现 |
| 841846:CloseIcon | 1 | 0 | 核查为带唯一裁剪 ID 的关闭 SVG；本地使用 close 图标，精确图形待统一视觉核验 |
| 865047:CableIcon | 1 | 0 | 静态图标别名 cable，目标 441722；本地实现与视觉待核查 |
| 865047:ConnectorIcon | 2 | 0 | 按主题选择连接器图标，失败时回退到指定图标、名称首字母或通用连接器；本地不自动获取远端图标 |
| 865047:ConnectorInitialsIcon | 2 | 0 | 连接器首字母与尺寸自适应的基础图标；本地状态待核对 |
| 872844:InfoIcon | 1 | 0 | 核查为可设尺寸与颜色的信息提示 SVG；本地使用 info 图标，精确图形待统一视觉核验 |
| 891212:WindowCodeIcon | 2 | 0 | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| 895028:Input | 2 | 0 | 基础单行输入含输入法组合保护、前后缀、清除、禁用及焦点状态；本地相关控件存在，状态需逐场景核对 |
| 895784:default | 2 | 0 | 图标工厂生成的 message-circle-question-mark 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 907608:IconButton | 1 | 0 | 图标按钮包含尺寸、禁用和提示浮层；本地使用语义化按钮，全部状态待核对 |
| 911593:Switch | 1 | 0 | 受控开关，禁用或阻止默认操作时不更新；本地各开关行为与权限待逐场景核对 |
| 912398:Tooltip | 5 | 0 | 受控或非受控提示浮层，支持方向、延迟、箭头、定位和退出动画；本地浮层尚需核对各使用场景 |
| 925314:RectangleHorizontalIcon | 1 | 0 | 静态图标别名 rectangle-horizontal，目标 198742；本地实现与视觉待核查 |
| 925314:RectangleVerticalIcon | 1 | 0 | 静态图标别名 rectangle-vertical，目标 535631；本地实现与视觉待核查 |
| 933351:ProjectIcon | 1 | 1 | 项目类型图标映射，属于基础图标而非独立业务组件；视觉待统一校准 |
| 934825:ChevronLeftIcon | 1 | 0 | 静态图标别名 chevron-left，目标 719572；本地实现与视觉待核查 |
| 941411:default | 1 | 0 | 通用按钮，包含尺寸、色彩、禁用、加载及图标布局；状态与焦点待核对 |
| 942392:RecordSkillIcon | 1 | 0 | 核查为录制技能入口的实心圆加外圆 SVG；属于基础图标，具体入口及本地图形仍需核对 |
| 942392:ShapesIcon | 1 | 0 | 静态图标别名 shapes，目标 718851；本地实现与视觉待核查 |
| 942392:VisualizationIcon | 2 | 0 | 对 Shapes 图标增加尺寸和线宽的包装，不是独立业务卡；本地图标待核对 |
| 944921:default | 2 | 0 | 图标工厂生成的 arrow-right-left 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 95057:default | 2 | 0 | 图标工厂生成的 package-search 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 954494:CircleAlertIcon | 1 | 0 | 静态图标别名 circle-alert，目标 515328；本地实现与视觉待核查 |
| 954494:CircleCheckIcon | 1 | 0 | 静态图标别名 circle-check，目标 394466；本地实现与视觉待核查 |
| 954494:LockIcon | 1 | 0 | 静态图标别名 lock，目标 907465；本地实现与视觉待核查 |
| 954494:UsersIcon | 1 | 0 | 静态图标别名 users，目标 778497；本地实现与视觉待核查 |
| 954937:UserCircleIcon | 1 | 0 | 静态图标别名 circle-user，目标 441228；本地实现与视觉待核查 |
| 966653:default | 2 | 0 | 图标工厂生成的 circle-check-big 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 977892:Gamepad2Icon | 1 | 0 | 静态图标别名 gamepad-2，目标 535271；本地实现与视觉待核查 |
| 977892:LaptopIcon | 1 | 0 | 静态图标别名 laptop，目标 829483；本地实现与视觉待核查 |
| 991339:Anchor | 3 | 1 | 链接组件分派网页、引用、任务深链及授权的本地文件，并支持桌面菜单与预览；本地引用及外链已有部分能力，真实桌面文件、深链和 PR 状态仍缺 |
| 994950:PlayIcon | 1 | 0 | 静态图标别名 play，目标 259866；本地实现与视觉待核查 |
| 997110:default | 2 | 0 | 图标工厂生成的 file-search-corner 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| 997473:Radio | 5 | 0 | 单选控件按选中与禁用组合选择四种图形；本地单选交互存在，图形和焦点状态待核对 |

## 模块内符号

| 符号 | 所属导出 | 事件线索 | 人工状态 |
| --- | --- | --- | --- |
| [100896:ArrowUpIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-100896.tsx:9) | 100896:ArrowUpIcon | — | 静态图标别名 arrow-up，目标 392426；本地实现与视觉待核查 |
| [106278:LockKeyholeIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-106278.tsx:394) | 106278:LockKeyholeIcon | — | 静态图标别名 lock-keyhole，目标 520234；本地实现与视觉待核查 |
| [106278:ShieldIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-106278.tsx:395) | 106278:ShieldIcon | — | 静态图标别名 shield，目标 333447；本地实现与视觉待核查 |
| [108671:ProductName](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-108671.tsx:3462) | 108671:ProductName | — | 产品名称与品牌文案包装；本地保留 Team Harness 品牌 |
| [108671:TF1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-108671.tsx:1586) | 108671:ProductName | — | Manus 品牌字标 SVG；本地按要求保留 Team Harness 品牌 |
| [115217:FolderClosedIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-115217.tsx:9) | 115217:FolderClosedIcon | — | 静态图标别名 folder-closed，目标 220129；本地实现与视觉待核查 |
| [127698:D1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-127698.tsx:19) | 127698:Popover | onClick、onWheel | 通用浮层支持受控／非受控、点击或悬浮触发、父级关闭和退出时序；本地浮层原语已有，嵌套与全部状态待核对 |
| [127698:Popover](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-127698.tsx:356) | 127698:Popover | — | 通用浮层支持受控／非受控、点击或悬浮触发、父级关闭和退出时序；本地浮层原语已有，嵌套与全部状态待核对 |
| [141393:AttachmentLoadingIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-141393.tsx:19) | 141393:AttachmentLoadingIcon | — | 文件底图叠加上传进度及未知进度样式；双端本地文件卡已有进度状态，具体视觉待核对 |
| [141393:IComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-141393.tsx:9) | 141393:AttachmentLoadingIcon、141393:default | — | 双端已按显式记录显示文件底图、确定及未知进度圆环、上传失败及不可打开状态；本地附件专项通过，真实上传未接入 |
| [141393:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-141393.tsx:25) | 141393:default | — | 双端已按显式记录显示文件底图、确定及未知进度圆环、上传失败及不可打开状态；本地附件专项通过，真实上传未接入 |
| [143103:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-143103.tsx:15) | 143103:default | onClick、onVisibleChange | 通用下拉选择与禁用状态；本地已有选择控件，逐状态待核对 |
| [176220:EyeIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-176220.tsx:11) | 176220:EyeIcon | — | 静态图标别名 eye，目标 47052；本地实现与视觉待核查 |
| [185434:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-185434.tsx:22) | 185434:default | — | 图标工厂生成的 panels-top-left 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [185434:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-185434.tsx:25) | 185434:default | — | 图标工厂生成的 panels-top-left 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [195183:Avatar](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-195183.tsx:63) | 195183:Avatar | — | 用户头像按 URL 加载并在错误后回退到首字母或默认图标；本地头像可展示，完整状态与视觉待核对 |
| [195183:I10](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-195183.tsx:9) | 195183:Avatar、195183:TeamAvatar | — | 头像无名称时使用的用户轮廓 SVG 图标 |
| [195183:L10](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-195183.tsx:19) | 195183:Avatar、195183:TeamAvatar | onClick、onError | 用户头像按 URL 加载并在错误后回退到首字母或默认图标；本地头像可展示，完整状态与视觉待核对 |
| [195183:TeamAvatar](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-195183.tsx:64) | 195183:TeamAvatar | onClick | 团队账号与团队数据就绪时显示团队头像；本地团队信息为模拟数据 |
| [198656:AtomIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-198656.tsx:9) | 198656:AtomIcon | — | 静态图标别名 atom，目标 236797；本地实现与视觉待核查 |
| [206493:Translations](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-206493.tsx:11) | 206493:Translations | — | 本地化文本与组件占位插值包装，不是独立对话业务组件 |
| [211956:CircleUserRound](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-211956.tsx:82) | 211956:CircleUserRound | — | 静态图标别名 circle-user-round，目标 51979；本地实现与视觉待核查 |
| [23377:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-23377.tsx:23) | 23377:default | — | 图标工厂生成的 folder-key 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [23377:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-23377.tsx:26) | 23377:default | — | 图标工厂生成的 folder-key 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [236788:Id1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-236788.tsx:5019) | 236788:ShopifyAppIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [236788:R11](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-236788.tsx:4610) | 236788:SlackIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [236788:ShopifyAppIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-236788.tsx:6138) | 236788:ShopifyAppIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [236788:SlackIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-236788.tsx:6014) | 236788:SlackIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [240513:ArrowUpRightIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-240513.tsx:37) | 240513:ArrowUpRightIcon | — | 静态图标别名 arrow-up-right，目标 249517；本地实现与视觉待核查 |
| [240513:D15](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-240513.tsx:18) | 240513:Highlighter | — | 高亮基础包装，默认对搜索内容自动转义；目标实现属于外部通用组件 |
| [240513:Highlighter](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-240513.tsx:72) | 240513:Highlighter | — | 自动转义高亮组件的包装；本地搜索高亮使用现有文本呈现，具体搜索行为待核对 |
| [241665:ChevronDownIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-241665.tsx:9) | 241665:ChevronDownIcon | — | 静态图标别名 chevron-down，目标 330745；本地实现与视觉待核查 |
| [244146:PauseIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-244146.tsx:502) | 244146:PauseIcon | — | 静态图标别名 pause，目标 46465；本地实现与视觉待核查 |
| [259158:$](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-259158.tsx:243) | 259158:UploadIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [259158:DeployCardEditIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-259158.tsx:900) | 259158:DeployCardEditIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [259158:En5Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-259158.tsx:385) | 259158:LinkItemIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [259158:Eo5Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-259158.tsx:393) | 259158:LinkItemIcon | — | 链接类型与沙箱、发布和空间状态决定图标及加载标记；本地完整状态映射待实现 |
| [259158:ExitIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-259158.tsx:901) | 259158:ExitIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [259158:K](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-259158.tsx:225) | 259158:ExitIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [259158:LinkItemIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-259158.tsx:905) | 259158:LinkItemIcon | — | 按页面、沙箱、发布及空间状态显示图标、加载和发布标记；本地链接阅读器已有部分状态，完整图标映射待实现 |
| [259158:UploadIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-259158.tsx:903) | 259158:UploadIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [259158:_](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-259158.tsx:218) | 259158:DeployCardEditIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [275148:CustomSkillIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-275148.tsx:23323) | 275148:CustomSkillIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [275148:EL6Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-275148.tsx:1037) | 275148:StyledTextarea | onCompositionEnd、onCompositionStart、onKeyDown | 文本域包装处理输入法组合及禁用、占位、焦点样式；本地各入口待核对 |
| [275148:EllipsisIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-275148.tsx:23429) | 275148:EllipsisIcon | — | 静态图标别名 ellipsis，目标 870605；本地实现与视觉待核查 |
| [275148:GeistLoading](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-275148.tsx:23324) | 275148:GeistLoading | — | 三个依次闪烁的基础加载点；本地加载及减少动效状态待核对 |
| [275148:StyledTextarea](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-275148.tsx:23425) | 275148:StyledTextarea | — | 带输入法组合保护、禁用和焦点样式的基础文本域；本地输入框已有组合保护，样式和所有使用方待核对 |
| [275148:UserRoundIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-275148.tsx:23330) | 275148:UserRoundIcon | — | 静态图标别名 user-round，目标 676795；本地实现与视觉待核查 |
| [275148:Y](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-275148.tsx:266) | 275148:GeistLoading | — | 三个依次闪烁的基础加载点；本地加载状态待核对 |
| [275148:_](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-275148.tsx:256) | 275148:CustomSkillIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [28094:SimpleBar](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-28094.tsx:740) | 28094:SimpleBar | — | 通用自定义滚动容器；本地使用已有滚动容器，自动隐藏和嵌套滚动细节待核对 |
| [285730:Skeleton](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-285730.tsx:10) | 285730:Skeleton | — | 脉冲骨架占位基础组件；本地存在加载占位，不代表各使用位置已完整实现 |
| [292370:OverflowTooltip](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-292370.tsx:99) | 292370:OverflowTooltip | — | 按实际溢出与 ResizeObserver 决定是否展示提示；本地部分提示已实现，通用溢出场景待核对 |
| [307473:CloudIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-307473.tsx:1702) | 307473:CloudIcon | — | 静态图标别名 cloud，目标 873257；本地实现与视觉待核查 |
| [310500:GlobeIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-310500.tsx:10) | 310500:GlobeIcon | — | 静态图标别名 globe，目标 185223；本地实现与视觉待核查 |
| [310500:LinkIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-310500.tsx:11) | 310500:LinkIcon | — | 静态图标别名 link，目标 458570；本地实现与视觉待核查 |
| [311764:BanIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-311764.tsx:152) | 311764:BanIcon | — | 静态图标别名 ban，目标 66642；本地实现与视觉待核查 |
| [318150:CheckIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-318150.tsx:9) | 318150:CheckIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [320301:ElComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-320301.tsx:544) | 320301:SparklesSoftFilledIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [320301:SparklesSoftFilledIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-320301.tsx:702) | 320301:SparklesSoftFilledIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [323767:SquareTerminalIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-323767.tsx:9) | 323767:SquareTerminalIcon | — | 静态图标别名 square-terminal，目标 994235；本地实现与视觉待核查 |
| [327063:AddonWidgetAnchoredShare](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-327063.tsx:1933) | 327063:AddonWidgetAnchoredShare | — | 插件资源的锚定分享入口；真实插件分享未接入 |
| [327063:ee](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-327063.tsx:1814) | 327063:AddonWidgetAnchoredShare | onShared、onVisibleChange | 插件资源分享入口与所有者权限、分享状态；插件与远端分享未接入 |
| [330902:ChevronUpIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-330902.tsx:9) | 330902:ChevronUpIcon | — | 静态图标别名 chevron-up，目标 39420；本地实现与视觉待核查 |
| [333363:MessagesSquare](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-333363.tsx:847) | 333363:MessagesSquare | — | 静态图标别名 messages-square，目标 576958；本地实现与视觉待核查 |
| [339618:AttachmentSlidesIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:144) | 339618:AttachmentSlidesIcon | — | 按明暗主题切换的幻灯片附件图标；本地图标待核对 |
| [339618:O2Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:43) | 339618:AttachmentSlidesIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [339618:S12](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:35) | 339618:AttachmentSlidesIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [339618:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-339618.tsx:86) | 339618:default | — | 随主题变化的文件图标；视觉待核对 |
| [342888:MoveRightIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-342888.tsx:400) | 342888:MoveRightIcon | — | 静态图标别名 move-right，目标 317902；本地实现与视觉待核查 |
| [343826:MarkdownContent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-343826.tsx:151) | 343826:MarkdownContent | — | 分块 Markdown 渲染，处理流式尾部、公式、链接、表格和本地图片；本地共享 Markdown 解析与流式分块已实现，具体差异待核对 |
| [343826:SComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-343826.tsx:86) | 343826:MarkdownContent | — | Markdown 容器按块解析，支持流式尾部修复、公式、来源及引用；本地已有共享解析与流式分块 |
| [343826:w](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-343826.tsx:45) | 343826:MarkdownContent | — | 单个 Markdown 块的渲染器及插件分发；本地已有共享消息块实现 |
| [35421:Volume2Icon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-35421.tsx:9) | 35421:Volume2Icon | — | 静态图标别名 volume-2，目标 957927；本地实现与视觉待核查 |
| [358320:VolumeXIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-358320.tsx:9) | 358320:VolumeXIcon | — | 静态图标别名 volume-x，目标 422001；本地实现与视觉待核查 |
| [378581:DownloadIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-378581.tsx:9) | 378581:DownloadIcon | — | 静态图标别名 download，目标 551679；本地实现与视觉待核查 |
| [379627:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-379627.tsx:38) | 379627:default | — | 图标工厂生成的 waypoints 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [379627:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-379627.tsx:41) | 379627:default | — | 图标工厂生成的 waypoints 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [390271:TE1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-390271.tsx:162) | 390271:UserAvatar | onClick、onError | 用户头像、图片失败回退及首字母颜色；会员标签由子组件控制 |
| [390271:Tz1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-390271.tsx:196) | 390271:UserAvatar | — | 会员标识的尺寸与显示条件；本地是否展示会员标识待核对 |
| [390271:UserAvatar](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-390271.tsx:2119) | 390271:UserAvatar | — | 图片加载失败后按用户名首字母和稳定颜色回退，可选会员标识；本地头像已有回退，会员标识及各状态待核对 |
| [394466:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-394466.tsx:17) | 394466:default | — | 图标工厂生成的 circle-check 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [394466:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-394466.tsx:20) | 394466:default | — | 图标工厂生成的 circle-check 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [402157:RotateCwIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-402157.tsx:4382) | 402157:RotateCwIcon | — | 静态图标别名 rotate-cw，目标 196573；本地实现与视觉待核查 |
| [402157:TriangleAlertIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-402157.tsx:4380) | 402157:TriangleAlertIcon | — | 静态图标别名 triangle-alert，目标 150780；本地实现与视觉待核查 |
| [424420:MoreHorizontalIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-424420.tsx:1107) | 424420:MoreHorizontalIcon | — | 静态图标别名 ellipsis，目标 870605；本地实现与视觉待核查 |
| [424420:PenLineIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-424420.tsx:1108) | 424420:PenLineIcon | — | 静态图标别名 pen-line，目标 898375；本地实现与视觉待核查 |
| [424420:SquareArrowOutUpRightIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-424420.tsx:1110) | 424420:SquareArrowOutUpRightIcon | — | 静态图标别名 square-arrow-out-up-right，目标 649073；本地实现与视觉待核查 |
| [424420:Trash2Icon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-424420.tsx:1111) | 424420:Trash2Icon | — | 静态图标别名 trash-2，目标 616200；本地实现与视觉待核查 |
| [44465:MailIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-44465.tsx:9) | 44465:MailIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [450762:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-450762.tsx:27) | 450762:default | — | 图标工厂生成的 audio-lines 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [450762:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-450762.tsx:30) | 450762:default | — | 图标工厂生成的 audio-lines 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [451341:EvComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-451341.tsx:469) | 451341:VideoReferencePreview | onError | 视频引用的悬浮与聚焦说明、本地缩略图及窄屏定位已实现；未采集原始示例视频 |
| [451341:VideoReferencePreview](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-451341.tsx:1119) | 451341:VideoReferencePreview | — | 双端按视频模型、动态图形和模板记录显示悬浮／焦点提示及本地缩略图；示例视频未采集，不发起远程播放 |
| [473475:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-473475.tsx:21) | 473475:default | — | 图标工厂生成的 file-down 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [473475:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-473475.tsx:24) | 473475:default | — | 图标工厂生成的 file-down 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [476368:DatePicker](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-476368.tsx:186) | 476368:DatePicker | — | 按当前语言加载日期选择器并挂载到对话框根；本地日历输入可用，完整日期浮层待核对 |
| [476368:L](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-476368.tsx:122) | 476368:DatePicker | — | 由日期库生成的选择器基础实例，具体输入与弹层由 M 包装 |
| [476368:M](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-476368.tsx:123) | 476368:DatePicker | — | 按当前语言加载日期选择器并挂载到对话框根；本地日历输入可用，完整日期浮层待核对 |
| [488179:WorkflowIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-488179.tsx:17) | 488179:WorkflowIcon | — | 静态图标别名 workflow，目标 557375；本地实现与视觉待核查 |
| [49078:Image](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-49078.tsx:98) | 49078:Image | — | 通用图片加载、错误占位和点击预览；本地图片读取、加载失败和预览已实现，视觉与全部输入来源待核对 |
| [49078:ImageGenerating](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-49078.tsx:97) | 49078:ImageGenerating | — | 生成中图片的环形加载图标；本地有生成状态和减少动效，视觉待统一校准 |
| [49078:N10](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-49078.tsx:11) | 49078:Image | — | 通用图片加载失败图标；不属于独立业务组件 |
| [49078:O1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-49078.tsx:22) | 49078:Image、49078:ImageGenerating | — | 生成中图片加载动画图标；不属于独立业务组件 |
| [49078:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-49078.tsx:28) | 49078:Image | onClick、onError、onLoad | 图片控件含加载、错误及可选预览；本地已覆盖本地资源和预览，来源授权与视觉待核对 |
| [49437:MailIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-49437.tsx:9) | 49437:MailIcon | — | 静态图标别名 mail，目标 507301；本地实现与视觉待核查 |
| [503779:MapPinIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-503779.tsx:9) | 503779:MapPinIcon | — | 静态图标别名 map-pin，目标 488187；本地实现与视觉待核查 |
| [506904:AnimatePresence](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-506904.tsx:8343) | 506904:AnimatePresence | onExitComplete | 动画进入退出和卸载时序基础设施，不是独立业务卡；本地动效和减少动效待核对 |
| [506904:G1](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-506904.tsx:42) | 506904:AnimatePresence | — | 退出动画时记录元素布局的内部包装，不是独立业务卡 |
| [506904:V1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-506904.tsx:66) | 506904:AnimatePresence | — | 退出动画的位置与布局包装，不是独立业务卡 |
| [506904:XComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-506904.tsx:155) | 506904:AnimatePresence | — | 动画存在状态和退出回调的上下文包装，不是独立业务卡 |
| [506904:motion](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-506904.tsx:8466) | 506904:motion | — | 动画元素工厂，不是独立业务卡；各组件时序仍需单独实现或核对 |
| [506904:rq](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-506904.tsx:7597) | 506904:motion | — | 动画元素工厂代理，不是独立业务卡 |
| [507983:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-507983.tsx:12) | 507983:default | — | 共享 Next Image 的间接导出，不单列业务卡 |
| [515328:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-515328.tsx:26) | 515328:default | — | 图标工厂生成的 circle-alert 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [515328:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-515328.tsx:29) | 515328:default | — | 图标工厂生成的 circle-alert 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [523565:Logo](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-523565.tsx:10) | 523565:Logo | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [526437:F](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-526437.tsx:50) | 526437:FileShareContent | onChange、onClick、onFocus | 双端本地分享弹层、只读/加载/受限/错误与模拟重试；不创建外链或修改真实权限 |
| [526437:FileShareContent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-526437.tsx:248) | 526437:FileShareContent | — | 双端本地文件分享范围弹层；仅显式模拟权限，真实分享和外链未接入 |
| [526437:W](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-526437.tsx:184) | 526437:FileShareContent | onClick | 双端按模拟所有者、团队身份与最大范围显示任务/团队/公开选项，切换仅写本地记录 |
| [530345:AlignLeftIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1756) | 530345:AlignLeftIcon | — | 静态图标别名 text-align-start，目标 341650；本地实现与视觉待核查 |
| [530345:PresentationChartIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1783) | 530345:PresentationChartIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [530345:e3](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530345.tsx:1277) | 530345:PresentationChartIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [530596:FaviconImage](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-530596.tsx:745) | 530596:FaviconImage | onError、onLoad | 网站图标加载、渐显与失败回退；本地不自动拉取远端图标 |
| [535271:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-535271.tsx:36) | 535271:default | — | 图标工厂生成的 gamepad-2 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [535271:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-535271.tsx:39) | 535271:default | — | 图标工厂生成的 gamepad-2 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [538179:AddonWebComponentRenderer](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-538179.tsx:871) | 538179:AddonWebComponentRenderer | onBodyClose、onCancel、onClick、onConfirm、onDisposed、onSettle | 插件 Web 内容与对话框交互；本地仅呈现已记录资源，外部运行时待接入 |
| [538179:Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-538179.tsx:418) | 538179:AddonWebComponentRenderer | onDisposed | 插件内容对话框包装及关闭回调；完整插件运行时待接入 |
| [538179:G](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-538179.tsx:414) | 538179:AddonWebComponentRenderer | — | 插件渲染器的延迟加载入口；跨模块路径待追踪 |
| [538719:SmartphoneIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-538719.tsx:9) | 538719:SmartphoneIcon | — | 静态图标别名 smartphone，目标 927552；本地实现与视觉待核查 |
| [561349:CornerDownRightIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-561349.tsx:327) | 561349:CornerDownRightIcon | — | 静态图标别名 corner-down-right，目标 886259；本地实现与视觉待核查 |
| [565160:FileIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-565160.tsx:37) | 565160:FileIcon | — | 按文件类型、扩展名和关联平台分派图标；本地文件卡仍有简化标记，完整类型与图标映射待实现 |
| [577260:EndIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-577260.tsx:33) | 577260:EndIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [577260:r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-577260.tsx:8) | 577260:EndIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [584867:ShieldCheckIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-584867.tsx:9) | 584867:ShieldCheckIcon | — | 静态图标别名 shield-check，目标 493824；本地实现与视觉待核查 |
| [593116:Loader2Icon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-593116.tsx:9) | 593116:Loader2Icon | — | 静态图标别名 loader-circle，目标 983170；本地实现与视觉待核查 |
| [595349:D12](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-595349.tsx:16) | 595349:DesktopDownloadIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [595349:DesktopDownloadIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-595349.tsx:51) | 595349:DesktopDownloadIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [598195:HtmlSandboxPreviewer](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-598195.tsx:712) | 598195:HtmlSandboxPreviewer | — | HTML 内容的沙箱预览器；本地预览已有隔离，引用和完整源码交互待核对 |
| [598195:W](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-598195.tsx:651) | 598195:HtmlSandboxPreviewer | onLoad | 沙箱 HTML 渲染握手与内容注入；已有隔离本地预览，完整消息协议和注释待补 |
| [610354:D](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-610354.tsx:2126) | 610354:SkillIcon | — | 技能图标按名称映射及回退图标，动态属性不是独立组件 |
| [610354:SkillIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-610354.tsx:2190) | 610354:SkillIcon | — | 技能类型图标及回退；本地技能组件已接入图标，图标映射与视觉待统一校准 |
| [610354:SlidesIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-610354.tsx:2181) | 610354:SlidesIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [610354:slider](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-610354.tsx:22) | 610354:SlidesIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [627187:ClockIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-627187.tsx:9) | 627187:ClockIcon | — | 静态图标别名 clock，目标 807278；本地实现与视觉待核查 |
| [632621:Textarea](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-632621.tsx:13) | 632621:Textarea | onBlur、onChange、onCompositionEnd、onCompositionStart、onFocus、onKeyDown | 通用文本输入框，属于基础控件；各状态与焦点待逐场景核对 |
| [636514:ArrowRightIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-636514.tsx:1001) | 636514:ArrowRightIcon | — | 静态图标别名 arrow-right，目标 806172；本地实现与视觉待核查 |
| [636514:Checkbox](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-636514.tsx:1000) | 636514:Checkbox | — | 选中、半选和未选基础选择控件；文件批量选择及其状态已实现，逐状态视觉待统一校准 |
| [636514:FolderIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-636514.tsx:1010) | 636514:FolderIcon | — | 静态图标别名 folder，目标 317443；本地实现与视觉待核查 |
| [636514:SComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-636514.tsx:93) | 636514:Checkbox | onChange、onClick、onMouseEnter、onMouseLeave | 复选框含选中、半选及未选图标，依照受控状态呈现 |
| [636514:SquareCheckIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-636514.tsx:998) | 636514:SquareCheckIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [636514:SquareUncheckIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-636514.tsx:999) | 636514:SquareUncheckIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [636514:VComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-636514.tsx:72) | 636514:SquareCheckIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [636514:WComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-636514.tsx:86) | 636514:SquareUncheckIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [643011:TriggerClockIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-643011.tsx:17) | 643011:TriggerClockIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [643011:r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-643011.tsx:8) | 643011:TriggerClockIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [649073:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-649073.tsx:18) | 649073:default | — | 图标工厂生成的 square-arrow-out-up-right 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [649073:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-649073.tsx:21) | 649073:default | — | 图标工厂生成的 square-arrow-out-up-right 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [661144:XIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-661144.tsx:9) | 661144:XIcon | — | 静态图标别名 x，目标 895918；本地实现与视觉待核查 |
| [662183:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662183.tsx:20) | 662183:default | — | 图标工厂生成的 circle-x 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [662183:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662183.tsx:23) | 662183:default | — | 图标工厂生成的 circle-x 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [662621:E02](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:1670) | 662621:SlidesItem | — | 双端对明确生成中的结构化页面逐项显示已记录元素及当前框，支持增量、完成收束、减少动效和作用域清理；本地专项通过，真实生成及完整动效仍缺 |
| [662621:E14](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:1406) | 662621:SlidesItem | onClose、onElementContextMenu、onPointerMove、onPointerUp | 双端提供元素选择覆盖层、上下文菜单和按类型分派的本地工具条；完整工具与旋转对象交互仍缺 |
| [662621:E15](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:1655) | 662621:SlidesItem | onSave | 双端结构化页已接入本地编辑覆盖层和保存；外部页面格式及完整编辑协议仍缺 |
| [662621:E23](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:1834) | 662621:SlidesItem | onComplete | 双端显示生成中、已记录内容及预览失败；增量动画与完整页面生成协议仍缺 |
| [662621:E55](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:1989) | 662621:SlidesItem | onLoad | 双端显式记录的 HTML 使用隔离 iframe，支持 16:9 缩放、加载和双帧替换；自动跳转、预连接及脚本禁用，字体就绪、动态脚本和自适应高度仍缺 |
| [662621:E7Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:2164) | 662621:SlidesItem | onLoad | 双端隔离 iframe 支持已记录的静态 HTML 加载及双帧替换；源码流式播放与完整页面协议仍缺 |
| [662621:E91](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:2349) | 662621:SlidesItem | onError、onLoad | 双端按记录分派本地图片、隔离 HTML 和结构化页面；远端及完整动态页面仍缺 |
| [662621:EC3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:319) | 662621:SlidesItem | onChange、onCommit | 双端支持部分形状填充、边框颜色、线型和宽度，并有前后层级动作；复杂填充仍缺 |
| [662621:EE2Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:371) | 662621:SlidesItem | onChange、onClick、onCommit、onSelect | 双端支持部分表格和单元格格式、合并单元格命中及行列调整；完整边框组合和复杂富文本仍缺 |
| [662621:EF3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:523) | 662621:SlidesItem | onChange、onClick、onCommit | 双端支持部分文字字号、样式、颜色和对齐；完整富文本选择与样式仍缺 |
| [662621:EG3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:491) | 662621:SlidesItem | onClick、onMouseDown | 双端文字工具提供水平和垂直对齐等本地选择；源码全部子菜单和视觉待核对 |
| [662621:EJ4Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:1372) | 662621:SlidesItem | — | 双端本地拖动和非旋转缩放按页面与元素边缘／中心吸附，显示辅助线及目标边框；桌面和两种手机视口的实际操作、取消与撤销通过；旋转缩放及真实触屏仍缺 |
| [662621:EQ3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:1452) | 662621:SlidesItem | — | 双端选中元素绘制命中边界和部分调整手柄；旋转对象缩放及完整标记待补 |
| [662621:EU2Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:672) | 662621:SlidesItem | onClick、onPointerCancel、onPointerDown、onPointerMove、onPointerUp | 双端本地非旋转图片支持裁剪框与原图调整、取消及确认；旋转裁剪和真实触屏仍缺 |
| [662621:EW3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:621) | 662621:SlidesItem | onPointerDown | 双端按文本、形状、图标、图片、表格及图表分派本地工具条；源码全部选项和视觉仍缺 |
| [662621:EX6Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:1239) | 662621:SlidesItem | onContextMenu、onPointerDown | 双端支持元素选择、移动、非旋转缩放、页面／元素吸附、部分表格行列调整与右键；旋转缩放和全部触屏手势仍缺 |
| [662621:EZ2Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:513) | 662621:SlidesItem | — | 增大或减小字号的静态图形；视觉待核对 |
| [662621:Eb4Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:235) | 662621:SlidesItem | onClick、onMouseDown | 本地图片及其他编辑工具已有可访问按钮与禁用状态；通用图标按钮的全部状态和视觉待核对 |
| [662621:Ec6Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:107) | 662621:SlidesItem | onClick、onMouseDown、onVisibleChange | 双端本地图表数据表及部分坐标轴、标签、网格和图例开关已通过专项；复杂图表和交互仍缺 |
| [662621:Eo6Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:75) | 662621:SlidesItem | onClick、onMouseDown | 双端以本地动作调整元素前后层级；源码菜单及完整多选层级仍缺 |
| [662621:Ep9Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:166) | 662621:SlidesItem | onChange、onCommit | 双端本地图标支持颜色、尺寸与前后层级；图标目录和全部样式仍缺 |
| [662621:Eq3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:1468) | 662621:SlidesItem | onCancelCellEdit、onCancelEdit、onCellPointerDown、onCloseContextMenu、onCommitCellEdit、onCommitEdit、onContextMenu、onElementContextMenu、onHoverChange、onPointerDown | 双端结构化幻灯片支持选择、移动、部分缩放、文本与表格编辑、撤销和右键；旋转对象操作及完整渲染仍缺 |
| [662621:Ev4Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:246) | 662621:SlidesItem | onChange、onClick | 双端本地图片支持替换、复制及非旋转裁剪；旋转裁剪和完整源文件行为仍缺 |
| [662621:Ew3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:353) | 662621:SlidesItem | — | 表格边框工具的静态图标；视觉待核对 |
| [662621:Ex3Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:203) | 662621:SlidesItem | onChange、onCommit | 双端形状工具提供部分边框颜色、线型和宽度；完整边框组合与视觉待核对 |
| [662621:SlidesItem](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:3969) | 662621:SlidesItem | — | 幻灯片成果缩略图和详情入口；专用幻灯片预览与编辑待核对 |
| [662621:Te1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-662621.tsx:2422) | 662621:SlidesItem | onClick、onSave、onWheel | 双端支持本地文本、图片、隔离 HTML 及结构化页；生成中和失败状态可见，完整动态渲染仍缺 |
| [672724:EditImageSelectionLineIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-672724.tsx:17) | 672724:EditImageSelectionLineIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [672724:r](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-672724.tsx:8) | 672724:EditImageSelectionLineIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [679160:F](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-679160.tsx:69) | 679160:default | onClick、onKeyDown | 表格筛选层的点击及键盘事件边界；待核对 |
| [679160:VComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-679160.tsx:86) | 679160:default | onChange、onCheck、onClick、onDeselect、onOpenChange、onSelect | 通用表格列筛选菜单；本地任务表尚未覆盖完整分支 |
| [679160:WComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-679160.tsx:48) | 679160:default | onChange | 表格筛选项搜索输入；本地对应状态待核对 |
| [679160:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-679160.tsx:2647) | 679160:default | — | 支持分页、选择与虚拟列表的通用表格；本地任务表已部分实现 |
| [679160:eI](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-679160.tsx:2118) | 679160:default | — | 通用表格本体，支持列、选择与状态；本地任务表已有部分能力，完整交互待核对 |
| [679160:eN](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-679160.tsx:2629) | 679160:default | — | 表格组件的引用转发包装；不是独立业务卡 |
| [683139:BotIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-683139.tsx:19) | 683139:BotIcon | — | 静态图标别名 bot，目标 362427；本地实现与视觉待核查 |
| [683139:CalendarDaysIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-683139.tsx:21) | 683139:CalendarDaysIcon | — | 静态图标别名 calendar-days，目标 416156；本地实现与视觉待核查 |
| [683139:DatabaseIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-683139.tsx:25) | 683139:DatabaseIcon | — | 静态图标别名 database，目标 822087；本地实现与视觉待核查 |
| [685794:TeamIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-685794.tsx:375) | 685794:TeamIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [685794:i](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-685794.tsx:9) | 685794:TeamIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [702445:ChevronRightIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-702445.tsx:9) | 702445:ChevronRightIcon | — | 静态图标别名 chevron-right，目标 162453；本地实现与视觉待核查 |
| [704637:When](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-704637.tsx:7) | 704637:When | — | 条件返回子节点或空，不产生独立视觉组件 |
| [71484:LifeCycle](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-71484.tsx:9) | 71484:LifeCycle | — | 挂载与卸载回调包装，不产生独立视觉组件 |
| [722240:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-722240.tsx:18) | 722240:default | — | 图标工厂生成的 moon-star 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [722240:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-722240.tsx:21) | 722240:default | — | 图标工厂生成的 moon-star 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [723117:MailManusIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-723117.tsx:473) | 723117:MailManusIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [723117:R](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-723117.tsx:303) | 723117:MailManusIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [72320:Loading](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-72320.tsx:21) | 72320:Loading | — | 支持参数化尺寸和动画的加载基础组件；本地有加载状态，视觉及同步动画待核对 |
| [723351:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-723351.tsx:20) | 723351:default | — | 图标工厂生成的 rss 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [723351:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-723351.tsx:23) | 723351:default | — | 图标工厂生成的 rss 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [726263:Maximize2Icon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-726263.tsx:10) | 726263:Maximize2Icon | — | 静态图标别名 maximize-2，目标 23578；本地实现与视觉待核查 |
| [733674:EmComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-733674.tsx:589) | 733674:LinkPayIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [733674:LinkPayIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-733674.tsx:615) | 733674:LinkPayIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [735688:FileActionsDropdown](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-735688.tsx:675) | 735688:FileActionsDropdown | — | 文件动作菜单，承载下载、引用、保存或分享等上下文动作；各文件类型和权限分支待补齐 |
| [735688:_](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-735688.tsx:70) | 735688:FileActionsDropdown | onClick、onMouseDown、onVisibleChange | 文件操作菜单，按来源和格式分派下载、转换及其他动作；本地只实现部分文件操作 |
| [735824:ESComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-735824.tsx:1787) | 735824:SlateEditor | — | 富文本入口；大文件按字节数和行数延迟加载并显示占位，本地计划内容限长，未实现大文件惰性加载 |
| [735824:J](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-735824.tsx:292) | 735824:SlateEditor | onAsk、onCancel、onComment、onConfirm、onMouseDown、onMouseUp | 富文本选区工具栏；引用与批注取决于调用方回调，计划卡未提供这两项；扫描器对同名变量作用域误报 |
| [735824:SlateEditor](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-735824.tsx:1839) | 735824:SlateEditor | — | 计划卡所用富文本编辑器，双端段落、标题、普通及待办列表和常用格式通过本地专项；其他格式仍缺，无法往返的 Markdown 使用原文编辑。 |
| [735824:U](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-735824.tsx:90) | 735824:SlateEditor | onClick、onVisibleChange | 富文本块类型选择项；双端段落、标题、普通列表和待办块已实现，其余类型待核查。 |
| [735824:Y](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-735824.tsx:275) | 735824:SlateEditor | onClick | 富文本格式按钮；双端粗体、斜体、行内代码及链接已实现，其他格式仍待核查 |
| [735824:_](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-735824.tsx:226) | 735824:SlateEditor | onClick | 富文本选区添加链接的浮动入口；本地计划编辑已有链接动作，完整选区浮层待核对 |
| [735824:ew](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-735824.tsx:1478) | 735824:SlateEditor | onAsk、onComment、onFocus、onKeyDown、onPointerDown、onTouchCancel、onTouchEnd、onTouchMove、onTouchStart、onValueChange | 富文本 Slate 内容、选区工具栏及只读／编辑分派；本地计划卡常用格式已实现，其余场景待核对 |
| [736460:CComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-736460.tsx:182) | 736460:MeetingIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [736460:MeetingIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-736460.tsx:312) | 736460:MeetingIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [743927:RefreshCwIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-743927.tsx:280) | 743927:RefreshCwIcon | — | 静态图标别名 refresh-cw，目标 40889；本地实现与视觉待核查 |
| [75398:C](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-75398.tsx:63) | 75398:SparklesStarIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [75398:ShieldCheckIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-75398.tsx:335) | 75398:ShieldCheckIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [75398:SparklesStarIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-75398.tsx:336) | 75398:SparklesStarIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [75398:v](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-75398.tsx:56) | 75398:ShieldCheckIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [755363:ESComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-755363.tsx:2255) | 755363:QrCodeWithLogo | — | 带中心标识的二维码绘制；只在存在可用链接时才适用，本地待实现 |
| [755363:QrCodeWithLogo](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-755363.tsx:2673) | 755363:QrCodeWithLogo | — | 带中心标识的二维码；需真实可用地址才可生成，当前不伪造发布链接 |
| [758013:CheckIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-758013.tsx:9) | 758013:CheckIcon | — | 静态图标别名 check，目标 826720；本地实现与视觉待核查 |
| [781919:SparklesIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-781919.tsx:43) | 781919:SparklesIcon | — | 静态图标别名 sparkles，目标 138356；本地实现与视觉待核查 |
| [781919:VideoIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-781919.tsx:48) | 781919:VideoIcon | — | 静态图标别名 video，目标 342562；本地实现与视觉待核查 |
| [788018:MobileDevThumbnail](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-788018.tsx:2044) | 788018:MobileDevThumbnail | — | 移动应用项目封面及状态缩略图；本地项目卡与封面状态待核对 |
| [788018:TlComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-788018.tsx:1521) | 788018:WideResearchIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [788018:Tt2Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-788018.tsx:1367) | 788018:MobileDevThumbnail | — | 移动项目封面中的手机轮廓和标识缩略图；本地项目卡部分覆盖，视觉待核对 |
| [788018:UploadIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-788018.tsx:2037) | 788018:UploadIcon | — | 静态图标别名 upload，目标 517764；本地实现与视觉待核查 |
| [788018:WideResearchIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-788018.tsx:2052) | 788018:WideResearchIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [788601:ExternalLinkIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-788601.tsx:9) | 788601:ExternalLinkIcon | — | 静态图标别名 external-link，目标 669970；本地实现与视觉待核查 |
| [794102:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-794102.tsx:24) | 794102:default | — | 图标工厂生成的 package-check 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [794102:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-794102.tsx:27) | 794102:default | — | 图标工厂生成的 package-check 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [796048:CircleXIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-796048.tsx:26) | 796048:CircleXIcon | — | 静态图标别名 circle-x，目标 662183；本地实现与视觉待核查 |
| [796048:I11](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-796048.tsx:9) | 796048:QuoteIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [796048:QuoteIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-796048.tsx:25) | 796048:QuoteIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [80519:InfoIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-80519.tsx:100) | 80519:InfoIcon | — | 静态图标别名 info，目标 101329；本地实现与视觉待核查 |
| [805876:PlusIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-805876.tsx:11) | 805876:PlusIcon | — | 静态图标别名 plus，目标 460604；本地实现与视觉待核查 |
| [809939:SquarePlusIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-809939.tsx:2610) | 809939:SquarePlusIcon | — | 静态图标别名 square-plus，目标 793470；本地实现与视觉待核查 |
| [814466:CircleHelpIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-814466.tsx:115) | 814466:CircleHelpIcon | — | 静态图标别名 circle-question-mark，目标 918732；本地实现与视觉待核查 |
| [821879:ShieldAlertIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-821879.tsx:109) | 821879:ShieldAlertIcon | — | 静态图标别名 shield-alert，目标 765342；本地实现与视觉待核查 |
| [829677:DropdownMenu](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-829677.tsx:44) | 829677:DropdownMenu | onClick | 共享下拉菜单及其加载图标；本地使用对应菜单原语，需逐调用场景核对 |
| [829677:DropdownMenuItem](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-829677.tsx:43) | 829677:DropdownMenuItem | — | 共享下拉菜单项，提供状态和图标；本地使用对应菜单原语，需逐调用场景核对 |
| [829677:L11](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-829677.tsx:13) | 829677:DropdownMenu、829677:DropdownMenuItem | onClick | 共享下拉菜单项的状态和加载／调用方图标 |
| [839420:LiveStatusLoading](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-839420.tsx:375) | 839420:LiveStatusLoading | — | 使用循环 Lottie 动画的实时状态加载图标；本地有加载状态，具体动效待统一实现 |
| [839420:P10](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-839420.tsx:19) | 839420:LiveStatusLoading | — | 实时状态循环 Lottie 画布容器；本地具体动效待实现 |
| [841846:CloseIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-841846.tsx:10) | 841846:CloseIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [865047:C10](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-865047.tsx:16) | 865047:ConnectorIcon、865047:ConnectorInitialsIcon | — | 连接器首字母及尺寸响应式计算；具体图标状态待核对 |
| [865047:CableIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-865047.tsx:31) | 865047:CableIcon | — | 静态图标别名 cable，目标 441722；本地实现与视觉待核查 |
| [865047:ConnectorIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-865047.tsx:33) | 865047:ConnectorIcon | onError | 按主题选择连接器图标，失败时回退到指定图标、名称首字母或通用连接器；本地不自动获取远端图标 |
| [865047:ConnectorInitialsIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-865047.tsx:32) | 865047:ConnectorInitialsIcon | — | 连接器首字母与尺寸自适应的基础图标；本地状态待核对 |
| [872844:InfoIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-872844.tsx:9) | 872844:InfoIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [891212:NComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-891212.tsx:645) | 891212:WindowCodeIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [891212:WindowCodeIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-891212.tsx:669) | 891212:WindowCodeIcon | — | 恢复源码为静态 SVG 图标；类型已确认，本地图形和视觉仍待核对 |
| [895028:Input](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895028.tsx:118) | 895028:Input | onClick | 基础单行输入含输入法组合保护、前后缀、清除、禁用及焦点状态；本地相关控件存在，状态需逐场景核对 |
| [895028:L1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895028.tsx:54) | 895028:Input | — | 单行输入清除按钮所用的静态 SVG 图形 |
| [895784:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895784.tsx:18) | 895784:default | — | 图标工厂生成的 message-circle-question-mark 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [895784:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-895784.tsx:21) | 895784:default | — | 图标工厂生成的 message-circle-question-mark 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [907608:IconButton](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-907608.tsx:11) | 907608:IconButton | onClick | 图标按钮包含尺寸、禁用和提示浮层；本地使用语义化按钮，全部状态待核对 |
| [911593:Switch](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-911593.tsx:73) | 911593:Switch | onClick | 受控开关，禁用或阻止默认操作时不更新；本地各开关行为与权限待逐场景核对 |
| [912398:E](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:54) | 912398:Tooltip | — | 提示箭头的静态 SVG 图形 |
| [912398:PComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:161) | 912398:Tooltip | — | 浮层上下文提供者，不是独立业务卡 |
| [912398:Tooltip](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:1805) | 912398:Tooltip | onClick | 受控或非受控提示浮层，支持方向、延迟、箭头、定位和退出动画；本地浮层尚需核对各使用场景 |
| [912398:YComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:610) | 912398:Tooltip | — | 提示浮层传送与焦点顺序管理；本地嵌套焦点状态待核对 |
| [912398:z](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-912398.tsx:591) | 912398:Tooltip | — | 浮层焦点守卫；本地键盘焦点边界待核对 |
| [925314:RectangleHorizontalIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-925314.tsx:10) | 925314:RectangleHorizontalIcon | — | 静态图标别名 rectangle-horizontal，目标 198742；本地实现与视觉待核查 |
| [925314:RectangleVerticalIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-925314.tsx:11) | 925314:RectangleVerticalIcon | — | 静态图标别名 rectangle-vertical，目标 535631；本地实现与视觉待核查 |
| [933351:ProjectIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-933351.tsx:138) | 933351:ProjectIcon | — | 项目类型图标映射，属于基础图标而非独立业务组件；视觉待统一校准 |
| [934825:ChevronLeftIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-934825.tsx:9) | 934825:ChevronLeftIcon | — | 静态图标别名 chevron-left，目标 719572；本地实现与视觉待核查 |
| [941411:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-941411.tsx:103) | 941411:default | onClick | 通用按钮尺寸、颜色、形状、加载和禁用；使用现有 DSH 控件，逐状态待核对 |
| [942392:RecordSkillIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-942392.tsx:2507) | 942392:RecordSkillIcon | — | 上层图标导出的内部符号，静态标签仅含 SVG 图形；图形与视觉尚未验收 |
| [942392:ShapesIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-942392.tsx:2515) | 942392:ShapesIcon | — | 静态图标别名 shapes，目标 718851；本地实现与视觉待核查 |
| [942392:TL1Component](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-942392.tsx:2479) | 942392:VisualizationIcon | — | 对 Shapes 基础图标增加线宽的包装；本地图标待核对 |
| [942392:VisualizationIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-942392.tsx:2516) | 942392:VisualizationIcon | — | 对 Shapes 图标增加尺寸和线宽的包装，不是独立业务卡；本地图标待核对 |
| [944921:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-944921.tsx:21) | 944921:default | — | 图标工厂生成的 arrow-right-left 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [944921:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-944921.tsx:24) | 944921:default | — | 图标工厂生成的 arrow-right-left 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [95057:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-95057.tsx:29) | 95057:default | — | 图标工厂生成的 package-search 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [95057:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-95057.tsx:32) | 95057:default | — | 图标工厂生成的 package-search 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [954494:CircleAlertIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-954494.tsx:1027) | 954494:CircleAlertIcon | — | 静态图标别名 circle-alert，目标 515328；本地实现与视觉待核查 |
| [954494:CircleCheckIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-954494.tsx:1028) | 954494:CircleCheckIcon | — | 静态图标别名 circle-check，目标 394466；本地实现与视觉待核查 |
| [954494:LockIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-954494.tsx:1017) | 954494:LockIcon | — | 静态图标别名 lock，目标 907465；本地实现与视觉待核查 |
| [954494:UsersIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-954494.tsx:1018) | 954494:UsersIcon | — | 静态图标别名 users，目标 778497；本地实现与视觉待核查 |
| [954937:UserCircleIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-954937.tsx:365) | 954937:UserCircleIcon | — | 静态图标别名 circle-user，目标 441228；本地实现与视觉待核查 |
| [966653:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-966653.tsx:15) | 966653:default | — | 图标工厂生成的 circle-check-big 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [966653:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-966653.tsx:18) | 966653:default | — | 图标工厂生成的 circle-check-big 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [977892:Gamepad2Icon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-977892.tsx:19) | 977892:Gamepad2Icon | — | 静态图标别名 gamepad-2，目标 535271；本地实现与视觉待核查 |
| [977892:LaptopIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-977892.tsx:22) | 977892:LaptopIcon | — | 静态图标别名 laptop，目标 829483；本地实现与视觉待核查 |
| [991339:Anchor](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-991339.tsx:552) | 991339:Anchor | — | 链接组件分派网页、引用、任务深链及授权的本地文件，并支持桌面菜单与预览；本地引用及外链已有部分能力，真实桌面文件、深链和 PR 状态仍缺 |
| [991339:DComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-991339.tsx:307) | 991339:Anchor | onAuxClick、onClick、onContextMenu、onError、onLoad、onMouseEnter、onMouseLeave | 网页、引用、任务深链及授权本地文件的链接处理；本地只实现部分网页和引用能力，桌面专有行为待实现 |
| [991339:Z10](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-991339.tsx:131) | 991339:Anchor | onClick、onContextMenu、onVisibleChange | PR 等链接的状态图标映射，真实远程状态未接入 |
| [994950:PlayIcon](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-994950.tsx:9) | 994950:PlayIcon | — | 静态图标别名 play，目标 259866；本地实现与视觉待核查 |
| [997110:d](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-997110.tsx:23) | 997110:default | — | 图标工厂生成的 file-search-corner 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [997110:default](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-997110.tsx:26) | 997110:default | — | 图标工厂生成的 file-search-corner 图标，属于基础图标而非独立对话业务组件；本地图标视觉待统一校准 |
| [997473:A10](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-997473.tsx:10) | 997473:Radio | — | 单选已选且禁用状态的静态 SVG |
| [997473:L12](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-997473.tsx:24) | 997473:Radio | — | 单选未选且禁用状态的静态 SVG |
| [997473:N12](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-997473.tsx:17) | 997473:Radio | — | 单选已选且可用状态的静态 SVG |
| [997473:Radio](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-997473.tsx:43) | 997473:Radio | — | 单选控件按选中与禁用组合选择四种图形；本地单选交互存在，图形和焦点状态待核对 |
| [997473:S10](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-997473.tsx:31) | 997473:Radio | — | 单选未选且可用状态的静态 SVG |

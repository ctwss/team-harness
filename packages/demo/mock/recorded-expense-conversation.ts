import type {ShowcaseExample} from '../showcase-types'
import type {RecordedTraceAction,WorkTraceItem} from '../model'
import {recordedExpensePolicyActions,recordedExpenseProjectCode} from './recorded-expense-tool'
import {recordedReceiptJob} from './recorded-expense-job'
import {recordedExpensePlan} from './recorded-expense-plan'

// Visible text recorded from the private Manus task on 2026-10-30. The
// transcript is a local simulation; it does not contain the original app.
const prefix='expense-recording'
const chat=(id:string,text:string):WorkTraceItem=>({id:prefix+':'+id,type:'chat',text})
const summary=(id:string,title:string,observedActions?:RecordedTraceAction[]):WorkTraceItem=>({id:prefix+':'+id,type:'tool',tool:'file',title,status:'succeeded',summaryOnly:true,...(observedActions?{observedActions}:{})})
const job=(id:string,title:string,durationSeconds:number,kind:'agent'|'exec'='agent',recorded?:typeof recordedReceiptJob):WorkTraceItem=>({
 id:prefix+':'+id,type:'job',jobId:prefix+':job:'+id,kind,title,agent:'本地回放',status:'succeeded',durationSeconds,
 detail:recorded?.assignment??'本地回放：仅记录了官方可见的任务名称、耗时和状态，未采集该子任务面板的完整内容。',
 ...(recorded?{steps:[...recorded.steps],resultPreview:recorded.result}:{}),
})

export const expenseOriginalPrompt='构建一个报销及审批应用，具备收据扫描、政策合规检查、多级审批流程以及与会计系统集成功能。包括预算跟踪和分析。 目的：帮助目标用户在手机上快速完成主要任务。核心功能：引导流程、直观的导航、主要的创建与管理流程、必要时的搜索或筛选、通知、设置，以及合理的数据持久化。体验：设计关键界面，并覆盖加载、空状态、离线、权限、错误、成功和恢复状态，配以响应式、无障碍且精致的移动端界面。'
export const expenseBudgetPrompt='完善预算占用与政策校验，覆盖超预算、重复报销等情况，并继续预留会计系统接口。'
export const expenseTravelPrompt='请基于目前的本机演示，增加出差行程信息，并用虚构数据演示从选择或拍摄收据、手动核对金额、日期和商户，到提交和两级审批的流程。保留既有预算规则，不连接真实服务、不发布；如设备不支持相机，请明确提示。'

export const recordedExpenseConversation:ShowcaseExample={turns:[
 {
  key:'initial',startedAt:Date.UTC(2026,9,30,8,9),duration:62000,messageFeature:'mobile-app',
  prompt:expenseOriginalPrompt,answer:{text:''},
  contentStream:{schema:1,items:[
   chat('initial-intro','我会先梳理移动端的核心报销与审批流程，再用 webdev 构建可交互的应用，并覆盖数据保存和常见异常状态。'),
   summary('initialize','初始化报销与审批移动应用项目'),
   {id:prefix+':project',type:'card',kind:'project',title:'费阅 · 报销与审批',summary:'项目已初始化',project:{id:'expense-project',status:'succeeded',platform:'mobile'}},
   summary('plan-file','已运行 1 个命令 · 编辑了 1 个文件'),
   {id:prefix+':accounting-question',type:'question',question:{schema:1,id:prefix+':accounting-question',multiple:false,selectSends:true,replyInNextTurn:true,
    introduction:'我计划先构建“费阅”移动应用：以工作台、报销、审批、预算和我的为主导航，提供报销创建、合规提示、多级审批、预算分析、通知及设置，并覆盖常见异常状态。详细的界面与技术思路见实施方案。',
    prompt:'会计系统尚未指定。是否先按上述方案构建可体验版本，并将会计系统接入标记为“未连接”，待你指定系统后再完成真实对接？',
    preview:{title:'费阅移动应用：实施方案',excerpt:recordedExpensePlan,project:{id:recordedExpenseProjectCode.id,title:recordedExpenseProjectCode.title,tree:recordedExpenseProjectCode.tree.filter(entry=>!['.expo','TODO.md','expo-env.d.ts'].includes(entry.name)),file:{id:'plan',path:'plan.md',notice:'根据官方可见内容转录的实施方案摘录，完整原文件未采集。'}}},
    options:[{id:'continue',label:'按方案继续，先预留会计系统接入'},{id:'provide',label:'我会提供要对接的会计系统'}],
    response:{selected:['continue'],text:'',at:Date.UTC(2026,9,30,8,11)}}},
  ]},
 },
 {
  key:'build',startedAt:Date.UTC(2026,9,30,8,11),duration:434000,
  projectCode:recordedExpenseProjectCode,development:{stage:'build',expenseRelease:1,name:'费阅 · 报销与审批',direction:'clear',changes:{}},deliverable:{key:'expense',title:'费阅 · 报销与审批'},
  prompt:'按方案继续，先预留会计系统接入',
  answer:{text:'已构建“费阅”移动端演示版，可在预览中体验报销、两级审批、预算分析、通知和设置。\n\n当前数据保存在本机；收据支持拍照或选择图片，但需手动填写信息，尚未接入 OCR。审批和通知仅为本机演示，会计系统尚未连接；相机等原生功能也尚需真机验证。'},
  contentStream:{schema:1,items:[chat('build-intro','好的，我会先完成可体验的移动端核心流程；会计系统会明确显示为未连接，避免把模拟同步误认为真实集成。'),
   summary('build-1','编辑了 2 个文件 · 已运行 1 个命令 · 读取了 2 个文件'),
   job('camera','安装 Expo 收据拍照与相册选择组件',24,'exec'),
   job('icon','制作并配置移动应用品牌图标',77),
   job('model','实现报销数据模型、规则与本机持久化',138),
   summary('build-2','编辑了 1 个文件'),
   job('budget','实现预算、设置和通知界面',129),
   chat('build-progress','核心界面和报销流程已经搭起，我正在补齐预算、通知等页面，并检查本机保存与审批状态的衔接。'),
   summary('build-3','读取了 3 个文件 · 已运行 8 个命令 · 编辑了 1 个文件'),
   job('review','独立核查移动应用功能与状态边界',71),
   summary('build-4','已运行 5 个命令 · 编辑了 1 个文件'),
   chat('build-final','报销创建、两级演示审批、分类预算与趋势分析已经接通；我也补了本机保存失败的恢复提示和防重复审批检查。接下来会保存版本并做最后的运行检查。'),
   summary('build-5','编辑了 1 个文件 · 已运行 2 个命令')]},
  suggestion:{schema:1,id:prefix+':build-suggestions',commands:[
   {content:'接入收据 OCR，自动提取金额、日期和商户，并支持人工校对与识别失败重试。'},
   {content:'将审批和通知从本机演示升级为多用户后端流程，支持审批记录和消息推送。'},
   {content:expenseBudgetPrompt},
  ]},
 },
 {
  key:'budget',startedAt:Date.UTC(2026,9,30,8,21,50),duration:437000,
  projectCode:recordedExpenseProjectCode,development:{stage:'build',expenseRelease:2,name:'费阅 · 报销与审批',direction:'clear',changes:{}},deliverable:{key:'expense',title:'费阅 · 报销与审批'},
  prompt:expenseBudgetPrompt,
  answer:{text:'已完善，可在预览中体验：\n\n- 待审批预占预算，通过后转为已用，退回后释放；草稿不占用。\n- 增加超预算、疑似重复报销及凭证检查。超预算或疑似重复时，需确认后才能提交。\n- 会计系统适配接口已预留，当前保持未连接，不会发送数据。\n\n目前仍为本机演示，月预算使用示例额度 20,000 元。类型检查和自动化测试已通过。'},
  contentStream:{schema:1,items:[chat('budget-intro','我会在现有演示版上补充预算占用规则和重复报销检查，并让超预算、疑似重复的提交有明确提示，同时保留未连接的会计系统接口。'),
   summary('budget-1','读取了 5 个文件 · 已运行 5 个命令 · 编辑了 1 个文件'),
   job('accounting','预留不可误报连接成功的会计适配接口',78),
   summary('budget-2','已运行 2 个命令 · 读取了 1 个文件'),
   job('policy','实现预算占用与重复报销策略引擎',100),
   chat('budget-progress','预算口径已调整为“待审批预占、通过转已用、退回释放”，同时在提交和审批详情中加入风险提示；我正在验证边界情况和数据层防绕过逻辑。'),
   summary('budget-3','已运行 7 个命令 · 读取了 3 个文件 · 编辑了 2 个文件'),
   job('budget-review','独立复核预算与政策校验的端到端衔接',68),
   summary('budget-4','已运行 4 个命令 · 编辑了 6 个文件'),
   chat('budget-final','边界检查已通过，包括超预算一分钱、疑似重复、退回释放预算，以及未保存数据的恢复提示。现在我会保存本次更新。'),
   summary('budget-5','已运行 1 个命令')]},
 },
 {
  key:'travel',startedAt:Date.UTC(2026,9,30,8,35,40),duration:598000,status:'failed',
  prompt:expenseTravelPrompt,
  answer:{text:'您选择的 Flex 凭据不可用。请更新或选择其他凭据后重试。'},
  contentStream:{schema:1,items:[chat('travel-intro','我会在现有本机演示中加入出差行程和一张明确标注的虚构示例收据，让用户逐项核对后再提交；既有预算规则保持不变，也不会连接真实服务或发布。'),
   summary('travel-1','读取了 4 个文件 · 已运行 1 个命令 · 编辑了 1 个文件',recordedExpensePolicyActions),
   job('receipt-example','制作用于虚构报销流程的示例收据组件',44,'agent',recordedReceiptJob),
   summary('travel-2','编辑了 1 个文件 · 已运行 1 个命令'),
   job('travel-data','为报销数据增加出差行程与核对标记',126),
   job('camera-fallback','实现相机可用性检测及明确的降级提示',128),
   summary('travel-3','读取了 3 个文件 · 已运行 2 个命令'),
   chat('travel-progress','行程、虚构收据和两级审批流程已接通。相机部分我正在特别处理无设备和权限受限的情况，确保可以退回到相册或示例收据。'),
   summary('travel-4','已运行 7 个命令'),
   job('travel-review','复核虚构出差报销流程的实际衔接和相机降级',77),
   summary('travel-5','已运行 13 个命令 · 编辑了 7 个文件 · 读取了 5 个文件')]},
 },
 {
  key:'recovery',recoveryOf:'travel',startedAt:Date.UTC(2026,9,30,8,46,10),duration:1071000,
  projectCode:recordedExpenseProjectCode,development:{stage:'build',expenseRelease:3,name:'费阅 · 报销与审批',direction:'clear',changes:{}},deliverable:{key:'expense',title:'费阅 · 报销与审批'},
  prompt:'请继续。',
  responseSurvey:{status:'offered',allowCollectInfo:false},
  answer:{text:'已完成出差报销的本机演示。请在预览中点击 **“体验出差报销”**，选择虚构收据，核对金额、日期和商户后提交，再依次体验两级审批。\n\n原有预算和政策规则已保留；相机不可用时会提示改用相册或虚构收据。网页演示流程已验证，但原生相机和相册仍需真机验证。\n\n应用未连接真实会计服务，未发布。'},
  contentStream:{schema:1,items:[chat('recovery-intro','我会继续验证虚构收据核对、提交和两级审批，并保留未发布状态。'),
   summary('recovery-1','浏览了 2 个网页 · 已运行 1 个命令',[{title:'运行检查（仅记录命令片段）',icon:'terminal'},{title:'通过虚构报销的一级审批',icon:'browser'}]),
   chat('recovery-progress','虚构报销已进入第二级演示审批；我会完成最后的流程验证，并确认应用没有发布。'),
   summary('recovery-2','浏览了 1 个网页 · 已运行 3 个命令 · 读取了 1 个文件',[{title:'查看已处理审批记录',icon:'browser'}])]},
  suggestion:{schema:1,id:prefix+':recovery-suggestions',commands:[
   {content:'增加审批驳回、修改重提和预算占用释放的本机演示场景。'},
   {content:'制定相机和相册的真机验证清单，覆盖权限拒绝、不支持相机及恢复操作。'},
   {content:'将出差报销演示流程、两级审批和预算规则整理成演示幻灯片。',commandType:'slides'},
  ]},
 },
 ]}

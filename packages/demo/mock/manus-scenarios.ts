import type {AnswerContents,Task,TaskSuggestion,WorkTrace,WorkTraceItem} from '../model'
import {text} from '../i18n'
import {updateContentEvent} from '../conversation/content-stream'
import {recordedResearchExcerpt} from './research-document'
import {recordedCodeExample,recordedCodeScript,recordedDocumentExcerpt} from './recorded-manus-content'
import {recordedManusActions} from './recorded-manus-actions'
import {recordedResearchSearch} from './recorded-research-search'

/** These are explicit, reproducible local examples, not model or tool results. */
export const manusScenarios={
 question:{prompt:text('manusQuestionPrompt'),answer:[
  '浏览器本地存储是浏览器提供的一种功能，允许网页把少量数据保存在用户的设备上。即使关闭网页或浏览器，数据通常仍会保留，下次访问时网页可以读取它。',
  '',
  '常见方式是 `localStorage`，数据以“键值对”形式保存，且只能保存字符串。',
  '',
  '简单例子：',
  '',
  '```JavaScript',
  '// 保存用户名',
  'localStorage.setItem("username", "小明");',
  '',
  '// 读取用户名',
  'const username = localStorage.getItem("username");',
  'console.log(username); // 小明',
  '',
  '// 删除用户名',
  'localStorage.removeItem("username");',
  '```',
  '',
  '它适合保存主题设置、语言选择等非敏感信息，不适合保存密码、身份证号等敏感数据。',
 ].join('\n'),intro:'',action:''},
 research:{prompt:text('manusResearchPrompt'),answer:'已完成公开资料查阅与对比。核心建议是：**服务器需要自动识别状态时用 Cookie；少量简单前端状态用 Web Storage；离线、结构化或较大数据用 IndexedDB。**\n\n详细报告已整理为 Markdown 文件，包含机制差异、容量与性能、安全边界、适用场景、横向比较及来源：\n\n下载《浏览器本地存储三种常见方式比较》',intro:'我会查阅公开资料，重点对比 Cookie、Web Storage（localStorage/sessionStorage）和 IndexedDB 三类浏览器本地存储方式，并整理容量、生命周期、访问方式、安全边界、来源与适用场景，最后给出简短选型建议。',action:'查阅浏览器存储资料'},
 document:{prompt:text('manusDocumentPrompt'),answer:'已完成面向新成员的《浏览器存储入门报告》，内容包括：\n\n- Cookie、`localStorage`、`sessionStorage`、IndexedDB、Cache API、OPFS 对比表\n- origin 隔离、生命周期、容量、同步/异步特性说明\n- Cookie 安全属性示例\n- Web Storage、IndexedDB、Cache API、StorageManager 代码示例\n- 配额、驱逐、持久化存储与隐私安全注意事项\n- 面向新成员的选型清单和练习建议\n- MDN、WHATWG、web.dev 等公开参考来源\n\n可查看或下载报告：浏览器存储入门报告',intro:'我会先查阅权威公开资料，核对浏览器存储各方案的机制与限制，然后整理成带对比表、示例和参考来源的入门报告，并生成可直接查看的文档。',action:'整理入门报告'},
 spreadsheet:{prompt:text('manusSpreadsheetPrompt'),answer:'已生成并验证 Excel 表格文件，包含：\n\n- 12 条虚构任务记录\n- 任务名称、负责人、状态、日期和备注\n- “状态统计”工作表，使用公式统计各状态数量和占比\n- 状态数量：未开始 2、进行中 4、已完成 4、已延期 2\n- 已设置筛选、冻结标题行、状态颜色标识和图表\n\n下载任务记录与状态统计.xlsx',intro:'我会生成一个可下载的 Excel 表格，包含 12 条虚构任务记录、负责人、状态、日期，并附上状态数量统计。先确认表格制作规范，然后创建并检查文件。',action:'整理任务记录与状态汇总'},
 code:{prompt:text('manusCodePrompt'),answer:['已完成，所有操作仅在当前任务目录 `/home/ubuntu/text_stats_task` 内进行，未访问其他项目或发布。','','脚本文件：text_stats.py','','示例输入：example.txt','','运行命令：','','```Bash','python3 text_stats.py example.txt','```','','运行结果：','','- 字符数：75（包含换行符）','- 行数：2','- 单词数：12','- 不重复单词数：9','- 高频词：','  - `text`：2 次','  - `analysis`：2 次','  - `simple`：2 次','  - `python`：1 次','  - `makes`：1 次','','另外已通过 `python3 -m py_compile text_stats.py` 语法检查。'].join('\n'),intro:'我会仅在当前任务的临时目录中创建一个小型 Python 文本统计脚本，运行内置示例，并汇总运行结果；不会访问其他项目或发布。',action:'查看文本统计脚本示例'},
 website:{prompt:text('manusWebsitePrompt'),answer:'已完成「专注清单」网页小程序，并已在预览中验证桌面与手机布局。\n\n请直接打开当前任务的 **Preview 预览入口** 使用。\n\n支持功能：\n\n- 添加、完成、删除任务\n- “全部 / 未完成”筛选\n- 25 分钟番茄钟：开始、暂停、重置\n- 计时器关联任务并显示“专注中”\n- 刷新后保留任务与计时状态\n- 中文浅色响应式界面，无账户、无外部 API\n\n项目入口文件：index.html',intro:'我先读取网页开发规范并检查可用的项目工具，然后直接搭建并在预览中验证核心操作。',action:'查看专注清单预览'},
 websiteRevision:{prompt:'请把未完成筛选的实时数量改为括号形式，例如“未完成（1）”，其余功能和本地数据保持不变，仅在当前任务中预览，不公开发布。',answer:'已完成修改：未完成筛选数量现在显示为“未完成（1）”的括号形式，其余功能与本地数据保持不变。\n\n已在当前 Preview 中复核，未公开发布。\n\n入口文件：index.html',intro:'我会只调整“未完成”筛选标签的显示格式，保持任务数据、交互逻辑与其他界面不变，并在预览中快速复核。',action:'查看筛选数量'},
 decision:{prompt:text('manusDecisionPrompt'),answer:'本地演示：已按两次选择整理报告摘要；没有调用真实服务或生成原始文件。',intro:'本地演示：先检查材料，然后确认报告读者。',action:'整理报告示例'},
} as const
export type ManusScenarioId=keyof typeof manusScenarios
const legacyWebsitePrompt='制作一个本地专注清单网页，可以添加、完成、删除和筛选任务，不发布。'
const legacyWebsiteRevisionPrompt='给未完成筛选增加实时数量'
export function manusScenarioForPrompt(prompt:string):ManusScenarioId|undefined {
 if(prompt===legacyWebsitePrompt)return 'website'
 if(prompt===legacyWebsiteRevisionPrompt)return 'websiteRevision'
 return (Object.keys(manusScenarios) as ManusScenarioId[]).find(id=>manusScenarios[id].prompt===prompt)
}
export function validManusScenario(value:unknown):value is ManusScenarioId{return typeof value==='string'&&Object.prototype.hasOwnProperty.call(manusScenarios,value)}
function recordedWebsite(task:Task):boolean{return task.development?.focusRecordedCounts===true&&(task.manusScenario==='website'&&task.prompt===manusScenarios.website.prompt||task.manusScenario==='websiteRevision'&&task.prompt===manusScenarios.websiteRevision.prompt)}

// Only unfinished pre-recording examples use these identities; saved completed turns are left intact.
function legacyReplay(task:Task):boolean {
 const suffix=task.manusScenario==='research'||task.manusScenario==='document'?'search':task.manusScenario==='spreadsheet'?'rows':task.manusScenario==='code'?'script':undefined
 if(!suffix)return false
 const item=task.contentStream?.items.find(event=>event.id===task.id+':'+task.attempt+':example:'+suffix)
 return item?.type==='tool'&&!item.summaryOnly
}
/** Recorded multi-step samples deliver their answer only after their work. */
export function streamAfterRecordedWork(task:Task):boolean {
 const id=task.manusScenario
 return !!id&&id!=='question'&&id!=='decision'&&!legacyReplay(task)&&((id!=='website'&&id!=='websiteRevision')||recordedWebsite(task))
}
const legacyAnswers={document:'本地演示：已整理浏览器存储入门报告的示例摘要。',spreadsheet:'本地演示：示例包含 12 条虚构记录，状态统计为未开始 3、进行中 4、已完成 4、暂停 1。',code:'本地演示：示例脚本展示如何统计字符、词数和行数；没有实际运行命令。'} as const
function exampleFiles(id:ManusScenarioId,legacy=false){
 if(id==='research')return [{name:'浏览器本地存储三种常见方式比较',type:'text/markdown',excerpt:recordedResearchExcerpt}]
 if(id==='document')return legacy?[{name:'浏览器存储入门.md',type:'text/markdown',excerpt:'# 浏览器存储入门\n\n本地演示摘要。\n\n| 方式 | 适用场景 |\n| --- | --- |\n| LocalStorage | 简单且需要保留的偏好 |\n| SessionStorage | 当前页面会话的临时状态 |\n| IndexedDB | 结构化或较大的数据 |\n\n示例：`localStorage.setItem("theme", "dark")`。\n\n可参考 [MDN Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)。'}]:[{name:'浏览器存储入门报告',type:'text/markdown',excerpt:recordedDocumentExcerpt}]
 if(id==='spreadsheet'&&legacy){
  const states=['未开始','未开始','未开始','进行中','进行中','进行中','进行中','已完成','已完成','已完成','已完成','暂停']
  const rows=states.map((state,index)=>`示例任务 ${index+1},成员 ${index%3+1},${state},2026-10-${String(10+index).padStart(2,'0')}`)
  return [{name:'任务记录.csv',type:'text/csv',excerpt:['任务,负责人,状态,日期',...rows].join('\n')},{name:'状态汇总.md',type:'text/markdown',excerpt:'# 状态汇总\n\n未开始 3；进行中 4；已完成 4；暂停 1。\n\n本地演示数据。'}]
 }
 if(id==='spreadsheet')return [{name:'任务记录与状态统计.xlsx',type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',size:14502,excerpt:'# 状态统计（本地摘要）\n\n| 状态 | 数量 |\n| --- | ---: |\n| 未开始 | 2 |\n| 进行中 | 4 |\n| 已完成 | 4 |\n| 已延期 | 2 |\n\n以上数字来自官方任务的最终回复。原工作簿与 12 条任务明细未取得，此处只提供统计摘要。'}]
 if(id==='code')return legacy?[{name:'text_stats.py',type:'text/x-python',excerpt:'text = "small scripts are useful"\nprint("字符数:", len(text))\nprint("词数:", len(text.split()))\nprint("行数:", len(text.splitlines()))\n\n# 本地演示示例，未实际运行。'},{name:'sample.txt',type:'text/plain',excerpt:'small scripts are useful'}]:[{name:'text_stats.py',type:'text/x-python',excerpt:recordedCodeScript,reconstructedText:true as const},{name:'example.txt',type:'text/plain',excerpt:recordedCodeExample,reconstructedText:true as const}]
 return []
}
export function manusScenarioAnswer(task:Task):string|undefined {
 // A pre-stream question may still be receiving the older example after refresh.
 if(task.manusScenario==='question'&&!task.contentStream)return '本地演示：浏览器本地存储可以让网站在当前浏览器保存少量数据。例如，使用 `localStorage.setItem("theme", "dark")` 保存主题，再用 `localStorage.getItem("theme")` 读取。敏感信息不应放在这里。'
 if(legacyReplay(task)&&task.manusScenario&&task.manusScenario in legacyAnswers)return legacyAnswers[task.manusScenario as keyof typeof legacyAnswers]
 if(task.manusScenario==='website'&&!recordedWebsite(task))return '本地演示：专注清单可以添加、完成、删除和筛选任务，并提供 25 分钟计时器；预览数据保存在当前浏览器。没有发布网站。'
 if(task.manusScenario==='websiteRevision'&&!recordedWebsite(task))return '本地演示：未完成筛选显示当前未完成任务数量，添加、完成和删除时同步更新。没有发布网站。'
 return task.manusScenario?manusScenarios[task.manusScenario].answer:undefined
}
export function manusScenarioSuggestion(task:Task):TaskSuggestion|undefined {
 if(!task.manusScenario)return undefined
 if(recordedWebsite(task))return undefined
 const suggestions:Record<ManusScenarioId,string[]>={
  question:['解释 localStorage 与 sessionStorage 的区别，并给出适用场景。','说明浏览器本地存储的容量限制、同源规则和安全注意事项。','给出一个用 localStorage 保存和读取主题颜色设置的完整示例。'],
  research:['把这份 Markdown 报告整理成一页对比表，并补充 Cookie、Web Storage 与 IndexedDB 的典型代码示例。','基于报告制作一份适合技术分享的演示文稿，突出容量、安全性、性能和选型建议。','将报告改写成面向前端开发者的网页文章，并加入“按业务场景选择存储方式”的决策流程图。'],
  document:['深入核查报告中的容量、驱逐策略和隐私安全结论，补充浏览器差异、兼容性说明及对应参考链接。','把《浏览器存储入门报告》改编成一套适合新成员培训的演示文稿，突出对比表、选型清单和安全注意事项。','为报告补充一个可直接运行的综合示例：实现离线缓存、IndexedDB 数据读写、Cookie 登录态和存储配额检查。'],
  spreadsheet:['分析 2 条已延期任务和 4 条进行中任务，提出具体的优先级调整与推进建议。','基于这份任务记录生成一页汇报用 PPT，展示各状态数量、占比和关键结论。','将任务记录中的状态分布制作成清晰的柱状图和饼图，并导出可下载的可视化文件。'],
  code:['为 text_stats.py 增加可选参数，支持忽略大小写、过滤停用词并自定义显示高频词数量。','将当前脚本整理成一个简洁的 Markdown 使用说明，包含统计规则、运行命令和示例输出。','为 text_stats.py 编写一组本地单元测试，覆盖空文件、中文文本、标点符号和不存在的输入文件等情况。'],
  website:['给未完成筛选增加实时数量'],
  websiteRevision:['继续优化清单交互'],
  decision:['补充一份简短的入门清单','将摘要整理为分享提纲'],
 }
 if(legacyReplay(task)){
  suggestions.document=['将这份入门报告整理为演示提纲','补充代码示例']
  suggestions.spreadsheet=['为示例任务添加更多记录','将状态统计整理成图表']
  suggestions.code=['补充更多文本统计示例','说明脚本的输入和输出']
 }
 return {schema:1,id:task.id+':'+task.attempt+':example-suggestions',commands:suggestions[task.manusScenario].map(content=>({content}))}
}
export function manusScenarioContents(task:Task):AnswerContents|undefined {
 if(!task.manusScenario)return undefined
 const legacy=legacyReplay(task),files=exampleFiles(task.manusScenario,legacy)
 if(!files.length)return undefined
 const prefix=task.id+':'+task.attempt+':example'
 let answer=manusScenarioAnswer(task)!
 if(task.manusScenario==='research')answer=answer.replace('下载《浏览器本地存储三种常见方式比较》',`[下载《浏览器本地存储三种常见方式比较》](attachment:${encodeURIComponent(prefix+':file:0')}) （本地演示：仅提供内容预览）`)
 if(!legacy&&task.manusScenario==='document')answer=answer.replace('可查看或下载报告：浏览器存储入门报告',`可查看或下载报告：[浏览器存储入门报告](attachment:${encodeURIComponent(prefix+':file:0')}) （本地演示：仅提供内容预览）`)
 if(!legacy&&task.manusScenario==='spreadsheet')answer=answer.replace('下载任务记录与状态统计.xlsx',`[下载任务记录与状态统计.xlsx](attachment:${encodeURIComponent(prefix+':file:0')}) （本地演示：仅提供统计摘要）`)
 if(!legacy&&task.manusScenario==='code')answer=answer.replace('脚本文件：text_stats.py',`脚本文件：[text_stats.py](attachment:${encodeURIComponent(prefix+':file:0')})`).replace('示例输入：example.txt',`示例输入：[example.txt](attachment:${encodeURIComponent(prefix+':file:1')})`)
 return {schema:1,blocks:[{id:prefix+':text',type:'text',value:answer},...files.map((file,index)=>({id:prefix+':block:'+index,type:'attachment' as const,...((task.manusScenario==='research'||task.manusScenario==='document'&&!legacy)?{presentation:'document' as const}:{}),attachment:{id:prefix+':file:'+index,...file,size:'size' in file?file.size:new TextEncoder().encode(file.excerpt).length}})),{id:prefix+':boundary',type:'text',value:'以上为本地演示摘要，未实际联网、执行命令或生成原始文件。'}]}
}
export function manusScenarioTrace(task:Task,now=(task.executionStartedAt??task.started)+task.step*2000):WorkTrace|undefined {
 const id=task.manusScenario
 if(!id||id==='question')return undefined
 const scenario=manusScenarios[id],prefix=task.id+':'+task.attempt+':example'
 const elapsed=Math.max(0,now-(task.executionStartedAt??task.started))
 const status=(finishedAt:number):'running'|'succeeded'|'failed'=>task.step>=finishedAt?'succeeded':task.status==='failed'?'failed':'running'
 const recordedSummary=(suffix:string,title:string,finishedAt:number,tool:'browser'|'file'|'terminal',finishedAtMs?:number):WorkTraceItem=>{
  const state=finishedAtMs===undefined?status(finishedAt):task.status==='succeeded'||elapsed>=finishedAtMs?'succeeded':task.status==='failed'?'failed':'running'
  const captured=recordedManusActions(id,suffix)
  const runningTitle=id==='spreadsheet'&&(suffix==='count-tool'||suffix==='files')?'已运行 1 个命令':title
  return {id:prefix+':'+suffix,type:'tool',tool,title:state==='running'?runningTitle:title,status:state,summaryOnly:true,...(captured?{observedActions:state==='succeeded'?captured:captured.slice(0,1).map(({detail,...action})=>action)}:{})}
 }
 const chat=(suffix:string,value:string):WorkTraceItem=>({id:prefix+':'+suffix,type:'chat',text:value})
 if(id==='website'||id==='websiteRevision'){
  if(recordedWebsite(task)){
   const recordedItems:WorkTraceItem[]=[chat('intro',scenario.intro)]
   if(id==='website'){
    // Compress elapsed time for the local replay, but preserve observed order.
    const at=(millis:number,...items:WorkTraceItem[])=>{if(task.status==='succeeded'||elapsed>=millis)recordedItems.push(...items)}
    at(600,chat('setup','规范已确认：这是一个无后端、无需账户的本地状态网页，我会采用轻量前端实现并启用预览诊断。现在初始化项目并获取完整参数定义。'))
    at(1000,{id:prefix+':project',type:'card',kind:'project',title:'专注清单',summary:'项目已初始化',action:'初始化专注清单网页项目'})
    at(1400,{id:prefix+':blueprint',type:'card',kind:'blueprint',title:'蓝图',summary:'专注清单',items:['添加任务','标记任务完成','删除任务','按全部或未完成筛选任务','25 分钟番茄钟，支持开始、暂停和重置','将番茄钟关联到一项任务并展示关联状态','通过本地持久化在刷新后保留任务清单与计时状态','简洁清晰的浅色界面，并可在预览中直接验证核心操作']})
    at(1800,chat('blueprint-note','蓝图已确认，我按其设计直接进入实现：先写清验收目标并检查诊断状态，再一次性落地页面、交互与本地持久化。'))
    at(2200,recordedSummary('build','已运行 1 个命令 · 编辑了 7 个文件',2,'file',3200))
    at(3200,chat('preview-note','核心文件已落地，诊断注册正常。接下来启动预览服务，检查首页与路由清单，再用桌面和手机视口验证布局与核心操作可用性。'))
    at(3400,{id:prefix+':preview',type:'tool',tool:'browser',title:'启动专注清单预览服务',status:task.status==='failed'&&elapsed<4000?'failed':elapsed>=4000||task.status==='succeeded'?'succeeded':'running'})
    at(4000,recordedSummary('preview-commands','已运行 2 个命令',3,'terminal',4400))
    at(4400,chat('verify-note','桌面和手机布局都已渲染正常，移动端还自动调整了计时器与任务区顺序。刚才首页探测发生在服务刚启动的瞬间，我再复核 HTTP 响应并检查文件状态，然后完成保存。'))
    at(4600,recordedSummary('verify','读取了 1 个文件 · 已运行 2 个命令',3,'file',5000))
    at(5000,chat('fix-note','复核发现两个小问题：路由清单需要由服务器显式映射到 public，以及计时器在刷新时应恢复“进行中”的时间进度而不是只保存按钮状态。我现在修正这两处并重新检查。'))
    at(5200,recordedSummary('fix','编辑了 4 个文件 · 已运行 2 个命令',3,'file',5600))
    at(5600,chat('restart-note','页面本身已通过截图验证，路由探测仍命中旧的常驻进程；我会重启一次预览服务让刚才的路由修复生效，再完成最终保存。'))
    at(5800,chat('terminal-note','处理终端问题'))
    at(6000,{id:prefix+':restart-failed',type:'tool',tool:'terminal',title:'重启预览服务并加载最新代码',status:'failed'})
    at(6200,recordedSummary('restart-command','已运行 1 个命令',4,'terminal',6600))
    at(6600,chat('recover-note','预览画面仍正常；平台限制了在复合命令中终止旧进程，所以我采用兼容方式：在项目根目录补一份同内容路由清单，让当前预览进程也能直接返回它，然后保存版本。'))
    at(6800,recordedSummary('finish','编辑了 3 个文件 · 已运行 1 个命令',4,'file',7200))
   }else{
    if(task.step>=1)recordedItems.push(recordedSummary('edit','编辑了 1 个文件 · 已运行 1 个命令',2,'file'))
    if(task.step>=2)recordedItems.push(chat('verify-note','格式已改为“未完成（数量）”，数据与逻辑未动。现在保存这一处修改并确认预览仍可访问。'),recordedSummary('verify','已运行 1 个命令',3,'terminal'))
   }
   return {schema:1,groups:[{id:prefix+':group',title:scenario.action,items:recordedItems}]}
  }
  const firstStatus=task.step>=2?'succeeded' as const:task.status==='failed'?'failed' as const:'running' as const
  const lastStatus=task.status==='failed'?'failed' as const:task.status==='succeeded'?'succeeded' as const:'running' as const
  const intro=id==='website'?'本地演示：先整理清单的交互，再展示可操作预览。':'本地演示：保留当前清单数据，为未完成筛选增加数量。'
  return {schema:1,groups:[{id:prefix+':group',title:scenario.action,items:[
   {id:prefix+':intro',type:'chat',text:intro},
   ...(task.step>=1?[{id:prefix+':project',type:'card' as const,kind:'project' as const,title:'专注清单',summary:'本地演示网页'},...(id==='website'?[{id:prefix+':blueprint',type:'card' as const,kind:'blueprint' as const,title:'页面蓝图',summary:'任务清单与专注计时',items:['添加、完成和删除任务','按状态筛选任务','25 分钟计时，支持暂停与重置','关联任务并在浏览器中保存状态']}]:[]),{id:prefix+':first',type:'tool' as const,tool:'file' as const,title:'整理页面结构',status:firstStatus,output:{kind:'file' as const,operation:'write' as const,content:'本地演示：未写入真实项目。'}}]:[]),
   ...(task.step>=2?[{id:prefix+':next',type:'chat' as const,text:'准备完成，接下来检查本地预览。'},{id:prefix+':last',type:'tool' as const,tool:'browser' as const,title:scenario.action,status:lastStatus,output:{kind:'browser' as const,title:'专注清单',summary:'可在成果预览中操作，未发布。'}}]:[])
  ]}]}
 }
 const browser=(suffix:string,title:string,finishedAt:number,query?:string):WorkTraceItem=>({id:prefix+':'+suffix,type:'tool',tool:'browser',title,status:status(finishedAt),output:{kind:'browser',title:'本地演示',summary:'示例资料；本次未访问网页。',...(query?{query}:{url:'https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API'})}})
 const terminal=(suffix:string,title:string,finishedAt:number,command:string,output:string):WorkTraceItem=>({id:prefix+':'+suffix,type:'tool',tool:'terminal',title,status:status(finishedAt),output:{kind:'terminal',command,output:'本地演示，命令未实际执行。\n'+output}})
 const file=(suffix:string,title:string,finishedAt:number,content:string):WorkTraceItem=>({id:prefix+':'+suffix,type:'tool',tool:'file',title,status:status(finishedAt),output:{kind:'file',operation:'write',content:'本地演示摘要，没有生成原始文件。\n'+content}})
 const legacy=legacyReplay(task)
 const legacyIntros={document:'先整理读者需要了解的存储方式，再准备示例报告。',spreadsheet:'先整理虚构任务和状态统计，再生成示例文件摘要。',code:'先准备一个可阅读的文本统计脚本示例。'} as const
 const intro=legacy&&id in legacyIntros?legacyIntros[id as keyof typeof legacyIntros]:scenario.intro
 const items:WorkTraceItem[]=[chat('intro',intro)]
 if(id==='research'){
  // In-flight examples created before summary-only records keep their saved tool details.
  if(task.step>=1)items.push(legacy?browser('search','已搜索 3 个查询',2,'浏览器存储方式'):recordedSummary('search','已搜索 3 个查询',2,'browser'))
  if(task.step>=2)items.push(chat('sources','我已找到 MDN、WHATWG 和 web.dev 等一手或高可信资料。接下来会核对它们对生命周期、网络传输、容量与数据类型的表述，尤其避免把不同浏览器的容量上限误写成统一固定值。'),legacy?browser('browse','浏览了 6 个网页 · 已搜索 3 个查询',3):recordedSummary('browse','浏览了 6 个网页 · 已搜索 3 个查询',3,'browser'))
  if(task.step>=3)items.push(chat('compare','资料已核对完毕：Cookie 适合让服务器参与状态管理；Web Storage 适合少量、简单的字符串配置；IndexedDB 适合较大规模、结构化且需要离线访问的数据。下面我将把这些结论整理成一份带近邻引用和来源清单的 Markdown 报告。'),legacy?file('report','编辑了 1 个文件 · 读取了 1 个文件',4,'本地演示：展示已记录的报告预览。'):recordedSummary('report','编辑了 1 个文件 · 读取了 1 个文件',4,'file'))
 }else if(id==='document'){
  if(legacy){
   if(task.step>=1)items.push(browser('search','检索示例资料',2,'浏览器存储入门'))
   if(task.step>=2)items.push(chat('outline','已整理示例资料，继续准备报告提纲。'),browser('sources','查看示例参考来源',3))
   if(task.step>=3)items.push(file('report','整理入门报告',4,'包含对比表、示例和参考来源。'))
  }else{
   if(task.step>=1)items.push(recordedSummary('search','已搜索 3 个查询 · 浏览了 6 个网页',2,'browser'))
   if(task.step>=2)items.push(chat('outline','资料已覆盖核心机制。接下来我会补充 Cookie 与持久化存储的权威说明，并把“配额不是固定值、浏览器可能清理、敏感数据与 XSS 风险”这些容易被新成员误解的点写进报告。'),recordedSummary('sources','浏览了 3 个网页 · 已搜索 2 个查询',3,'browser'))
   if(task.step>=3)items.push(chat('report-note','我已完成资料核对，结论会按“数据是否需要发给服务器、数据形态、生命周期、性能与安全”这几个新人最常用的判断维度组织。报告将以 Markdown 交付，便于直接查看、复制到知识库或继续编辑。'),recordedSummary('report','编辑了 1 个文件 · 已运行 1 个命令 · 读取了 1 个文件',4,'file'))
  }
 }else if(id==='spreadsheet'){
  if(legacy){
   if(task.step>=1)items.push(terminal('rows','整理虚构任务',2,'准备 12 条任务记录','12 条示例记录。'))
   if(task.step>=2)items.push(chat('count','已整理记录，继续统计各状态数量。'),terminal('count-tool','统计示例状态',3,'统计任务状态','未开始 3；进行中 4；已完成 4；暂停 1。'))
   if(task.step>=3)items.push(chat('files-note','接下来展示表格和统计摘要。'),file('files','整理表格示例',4,'任务记录.csv 与状态汇总.md。'))
  }else{
   if(task.step>=1)items.push(chat('workbook','我已确认制作规范。现在创建工作簿：一张明细表记录 12 条任务，一张统计表用公式汇总各状态数量，并设置筛选、冻结标题行、日期格式和适合查看的列宽。'),recordedSummary('rows','已运行 1 个命令',2,'terminal'))
   if(task.step>=2)items.push(chat('count','创建脚本在设置统计表表头时遇到一个小的变量命名问题，文件尚未生成。我会修正后重新创建并继续验证。'),recordedSummary('count-tool','已运行 2 个命令',3,'terminal'))
   if(task.step>=3)items.push(chat('files-note','公式结果已验证为：未开始 2、进行中 4、已完成 4、已延期 2，合计 12。预览显示打印时备注列会单独分页，我会调整页面为横向并设置按宽度适配，让表格更便于查看和打印。'),recordedSummary('files','已运行 3 个命令',4,'terminal'))
  }
 }else if(id==='code'){
  if(legacy){
   if(task.step>=1)items.push(file('script','准备文本统计脚本',2,'示例脚本统计字符、词数和行数。'))
   if(task.step>=2)items.push(chat('run-note','脚本示例已整理，接下来展示运行输出。'),terminal('run','查看脚本示例输出',3,'python3 text_stats.py','示例输出：\n字符数: 24\n词数: 4\n行数: 1'))
   if(task.step>=3)items.push(file('sample','查看示例文本',4,'small scripts are useful'))
  }else{
   if(task.step>=1)items.push(recordedSummary('script','已运行 1 个命令',2,'terminal'))
   if(task.step>=2)items.push(chat('run-note','当前工作目录为 `/home/ubuntu`，未发现项目文件。我将在其中新建一个独立的 `text_stats_task` 子目录，只放置脚本和示例输入，随后直接运行验证。'),recordedSummary('run','编辑了 2 个文件 · 已运行 1 个命令',3,'file'))
  }
 }
 return {schema:1,groups:[{id:prefix+':group',title:scenario.action,items}]}
}

/** Advance the recorded sample without replacing earlier event identities. */
export function syncManusScenario(task:Task,now?:number):void {
 const stream=task.contentStream
 if(!stream||!task.manusScenario)return
 if(task.manusScenario==='decision'){syncDecisionScenario(task);return}
 for(const group of manusScenarioTrace(task,now)?.groups??[])for(const item of group.items)updateContentEvent(stream,item)
 if(task.manusScenario==='question'||task.step>=3&&(!streamAfterRecordedWork(task)||!!task.answer))updateContentEvent(stream,{id:task.id+':'+task.attempt+':example:answer',type:'answer',...(task.manusScenario==='research'?{searchSources:{state:'ready' as const,simulated:true,citations:[{domain:'developer.mozilla.org'},{domain:'storage.spec.whatwg.org'},{domain:'web.dev'}],queries:[recordedResearchSearch.query],results:recordedResearchSearch.results}}:{})})
}

function syncDecisionScenario(task:Task):void {
 const stream=task.contentStream!,prefix=task.id+':'+task.attempt+':decision'
 const first=stream.items.find(item=>item.id===prefix+':audience'),second=stream.items.find(item=>item.id===prefix+':format')
 const question=(id:string,prompt:string,labels:string[])=>({schema:1 as const,id,prompt,multiple:false,options:labels.map((label,index)=>({id:String(index+1),label}))})
 if(!first){
  updateContentEvent(stream,{id:prefix+':intro',type:'chat',text:manusScenarios.decision.intro})
  if(task.step>=1)updateContentEvent(stream,{id:prefix+':read',type:'tool',tool:'file',title:'检查示例材料',status:task.step>=2?'succeeded':'running',output:{kind:'file',operation:'read',content:'本地演示：此记录没有读取真实文件。'}})
  if(task.step>=2)updateContentEvent(stream,{id:prefix+':audience',type:'question',question:question(prefix+':audience','这份示例报告面向谁？',['新成员','项目负责人'])})
  return
 }
 if(first.type!=='question'||!first.question.response)return
 if(!second){
  if(task.step>=1){
   updateContentEvent(stream,{id:prefix+':between',type:'chat',text:'已记录读者选择，继续整理示例结构。'})
   updateContentEvent(stream,{id:prefix+':job-card',type:'job',jobId:prefix+':job',kind:'agent',title:'整理示例提纲',agent:'示例协作者',status:task.status==='failed'?'failed':task.step>=2?'succeeded':'running',detail:'本地演示：只展示示例协作过程，没有调用真实 Agent。'})
   updateContentEvent(stream,{id:prefix+':outline',type:'tool',tool:'terminal',title:'整理示例提纲',status:task.status==='failed'?'failed':task.step>=2?'succeeded':'running',output:{kind:'terminal',command:'准备入门提纲','output':'本地演示：命令未实际执行。'}})
  }
  if(task.step>=2&&task.status!=='failed'){
   updateContentEvent(stream,{id:prefix+':job-summary',type:'job-summary',jobId:prefix+':job',agent:'示例协作者',content:'本地演示：已整理**示例提纲**，没有调用真实 Agent。'})
   updateContentEvent(stream,{id:prefix+':format',type:'question',question:question(prefix+':format','你希望示例采用哪种格式？',['简短清单','分节报告'])})
  }
  return
 }
 if(second.type!=='question'||!second.question.response)return
 if(task.step>=1){
  updateContentEvent(stream,{id:prefix+':thought',type:'thought',text:'本地演示：根据已选读者和格式组织内容，不代表真实模型推理。'})
  updateContentEvent(stream,{id:prefix+':finish',type:'chat',text:'已记录两次选择，接下来展示示例摘要。'})
  updateContentEvent(stream,{id:prefix+':write',type:'tool',tool:'file',title:'整理示例摘要',status:task.step>=2?'succeeded':task.status==='failed'?'failed':'running',output:{kind:'file',operation:'write',content:'本地演示：没有生成原始文件。'}})
  const excerpt='# 入门报告摘要\n\n本地演示：这是可回看的摘要，不是原始报告文件。'
  updateContentEvent(stream,{id:prefix+':resource',type:'resource',preventAutoCollapse:true,file:{id:prefix+':file',name:'入门报告摘要.md',type:'text/markdown',size:new TextEncoder().encode(excerpt).length,excerpt}})
 }
 if(task.step>=2){
  updateContentEvent(stream,{id:prefix+':review-note',type:'chat',text:'已展示摘要，接下来核对一份配套清单。'})
  updateContentEvent(stream,{id:prefix+':review',type:'tool',tool:'file',title:'核对示例清单',status:task.step>=3?'succeeded':task.status==='failed'?'failed':'running',output:{kind:'file',operation:'read',content:'本地演示：核对示例条目，未读取真实文件。'}})
 }
 if(task.step>=3){
  const excerpt='# 入门清单\n\n- 了解存储方式\n- 阅读安全边界\n\n本地演示内容。'
  updateContentEvent(stream,{id:prefix+':checklist',type:'resource',file:{id:prefix+':checklist-file',name:'入门清单.md',type:'text/markdown',size:new TextEncoder().encode(excerpt).length,excerpt}})
 }
 if(task.step>=3)updateContentEvent(stream,{id:prefix+':answer',type:'answer'})
}

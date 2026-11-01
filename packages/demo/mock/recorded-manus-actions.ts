import type {RecordedTraceAction} from '../model'
import type {ManusScenarioId} from './manus-scenarios'
import {recordedCodeExample,recordedCodeScript} from './recorded-manus-content'
import {recordedResearchSearch} from './recorded-research-search'

// Only actions with separately captured detail expose inputs and outputs.
const terminal=(...titles:string[]):RecordedTraceAction[]=>titles.map(title=>({title,icon:'terminal'}))
const browser=(...titles:string[]):RecordedTraceAction[]=>titles.map(title=>({title,icon:'browser'}))
const search=(title:string):RecordedTraceAction=>({title,icon:'search'})
const file=(name:string,added:number):RecordedTraceAction=>({title:'编辑文件',icon:'file',file:{name,added}})

const actions:Partial<Record<ManusScenarioId,Record<string,RecordedTraceAction[]>>>=
{
 research:{
  search:[{title:'检索浏览器本地存储三种常见方式的权威公开资料',icon:'search',detail:recordedResearchSearch}],
  browse:[...browser('读取 web.dev 的浏览器存储实践建议与 Cookie 网络开销说明','读取 MDN 对存储配额、持久化与淘汰规则的说明','读取 WHATWG Web Storage 标准，核对 localStorage 与 sessionStorage 定义','读取 MDN 对客户端存储机制的总览与用途说明'),search('检索 MDN IndexedDB API 事务、结构化数据与异步特征说明'),search('检索 MDN Cookie 属性与网络发送行为的权威说明'),...browser('读取 MDN IndexedDB API 说明，核对结构化数据、索引和异步特征','读取 MDN Cookie 指南，核对 Cookie 的服务端协作与安全属性')],
  report:terminal('核对报告文件已成功写入且包含完整正文与来源'),
 },
 document:{
  search:[search('检索浏览器存储入门所需的权威公开资料'),...browser('阅读MDN IndexedDB API，核对结构化数据、事务与异步特征','阅读MDN Web Storage API，核对localStorage与sessionStorage行为','阅读web.dev浏览器存储指南，核对配额、持久化与Cache API建议','阅读MDN客户端存储总览，提取方案定位与适用场景','阅读WHATWG Web Storage规范，核对origin与存储区定义','阅读OWASP关于HTML5存储的安全建议')],
  sources:[...browser('阅读MDN存储配额与驱逐标准，核对持久化存储说明','阅读MDN StorageManager API，核对estimate与persist示例','阅读MDN Cookie指南，核对发送机制与安全属性'),...terminal('补充Cookie属性与安全边界的权威资料')],
  report:[file('browser-storage-guide.md',245),...terminal('检查报告文件是否存在并统计内容规模','抽查报告开头、对比表和参考来源，确认文档完整','正在处理文件读取问题','抽查报告末尾，确认示例与参考来源已写入')],
 },
 spreadsheet:{
  'count-tool':terminal('修正表格生成脚本并重新生成 Excel 文件','检查 Excel 公式结果与可视化导出内容'),
  files:terminal('优化 Excel 页面布局并完成最终验证','定位页面布局保存后公式缓存变化并确认最终文件内容','重新计算公式缓存并执行最终文件校验'),
 },
 code:{
  script:terminal('确认当前临时目录并查看其现有内容范围'),
  run:[
   {title:'创建独立的 Python 文本统计脚本和示例输入',icon:'file',detail:{kind:'file',path:'text_stats_task/text_stats.py',content:recordedCodeScript}},
   {title:'写入用于演示脚本功能的示例文本',icon:'file',detail:{kind:'file',path:'text_stats_task/example.txt',content:recordedCodeExample}},
   {title:'运行文本统计脚本并检查生成文件',icon:'terminal',detail:{kind:'terminal',prompt:'ubuntu@sandbox:~$',command:["set -e","python3 text_stats.py example.txt","printf '\\n-- files --\\n'","find . -maxdepth 1 -type f -printf '%f\\n' | sort","printf '\\n-- syntax check --\\n'","python3 -m py_compile text_stats.py"].join('\n'),output:['文件：example.txt','字符数：75','行数：2','单词数：12','不重复单词数：9','高频词：','  text: 2','  analysis: 2','  simple: 2','  python: 1','  makes: 1','-- files --','example.txt','text_stats.py','-- syntax check --'].join('\n'),endPrompt:'ubuntu@sandbox:~/text_stats_task$'}},
  ],
 },
 website:{
  build:[{title:'检查项目诊断注册状态',icon:'diagnostics'},...terminal('查看初始化项目文件'),file('TODO.md',6),...terminal('写入前端依赖与启动配置','写入预览路由清单','写入静态服务器','写入专注清单页面结构','写入专注清单视觉样式','写入专注清单交互逻辑'),{title:'启用项目语言诊断',icon:'diagnostics'}],
  verify:terminal('复核任务验收文件','复核预览 HTTP 响应与路由文件','检查关键交互代码与持久化逻辑'),
 },
}

export function recordedManusActions(scenario:ManusScenarioId,suffix:string):RecordedTraceAction[]|undefined {
 return actions[scenario]?.[suffix]
}

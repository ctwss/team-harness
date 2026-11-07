import type {ShowcaseExample} from '../showcase-types'
import type {JobTraceItem} from '../model'
import type {WideResearchEvent} from '../conversation/wide-research'

// 并行研究的历史示例：并发上限、子任务状态和任务组都只在本机模拟。
const prefix='parallel-research'
const chat=(id:string,text:string)=>({id:prefix+':'+id,type:'chat' as const,text})
const job=(id:string,title:string,status:'succeeded'|'running',agent:string):JobTraceItem=>({id:prefix+':'+id,type:'job',jobId:prefix+':job:'+id,kind:'agent',title,agent,status,detail:'本地模拟：仅记录子任务名称、状态与耗时，未运行真实子任务。',durationSeconds:status==='succeeded'?42:0})

const researchPending:WideResearchEvent={id:prefix+':1:wide-research',type:'wide-research',actionId:prefix+':1:research-run',title:'核对四个市场的发布窗口',status:'need_accept',tasks:[
 {id:prefix+':1:research:cn',index:0,title:'中国区发布窗口',status:'pending'},
 {id:prefix+':1:research:jp',index:1,title:'日本区发布窗口',status:'pending'},
 {id:prefix+':1:research:de',index:2,title:'德国区发布窗口',status:'pending'},
 {id:prefix+':1:research:us',index:3,title:'美国区发布窗口',status:'pending'},
],estimatedCost:{min:3,max:8},limit:{current:3,max:5,upgrade:true},owner:true}

const researchRunning:WideResearchEvent={id:prefix+':2:wide-research',type:'wide-research',actionId:prefix+':1:research-run',title:'核对四个市场的发布窗口',status:'running',tasks:[
 {id:prefix+':1:research:cn',index:0,title:'中国区发布窗口',status:'success',sessionId:prefix+':2:session:cn',progress:'已核对 11 月窗口',steps:['读取发布日历','核对监管窗口']},
 {id:prefix+':1:research:jp',index:1,title:'日本区发布窗口',status:'running',sessionId:prefix+':2:session:jp',progress:'正在核对节假日窗口',steps:['读取发布日历','核对节假日']},
 {id:prefix+':1:research:de',index:2,title:'德国区发布窗口',status:'pending'},
 {id:prefix+':1:research:us',index:3,title:'美国区发布窗口',status:'pending'},
],limit:{current:3,max:5,upgrade:true},owner:true}

const researchDone:WideResearchEvent={id:prefix+':3:wide-research',type:'wide-research',actionId:prefix+':1:research-run',title:'核对四个市场的发布窗口',status:'success',tasks:[
 {id:prefix+':1:research:cn',index:0,title:'中国区发布窗口',status:'success',sessionId:prefix+':2:session:cn',progress:'11 月 12 日可用',steps:['读取发布日历','核对监管窗口']},
 {id:prefix+':1:research:jp',index:1,title:'日本区发布窗口',status:'success',sessionId:prefix+':2:session:jp',progress:'11 月 14 日可用',steps:['读取发布日历','核对节假日']},
 {id:prefix+':1:research:de',index:2,title:'德国区发布窗口',status:'success',sessionId:prefix+':2:session:de',progress:'11 月 18 日可用',steps:['读取发布日历','核对节假日']},
 {id:prefix+':1:research:us',index:3,title:'美国区发布窗口',status:'success',sessionId:prefix+':2:session:us',progress:'11 月 20 日可用',steps:['读取发布日历','核对节假日']},
],limit:{current:4,max:5,upgrade:true},owner:true}

export const parallelResearchConversation:ShowcaseExample={turns:[
 {
  key:'plan',startedOffset:0,duration:38000,bot:'designer',
  prompt:'帮我并行核对中国、日本、德国、美国四个市场的发布窗口；如果并发上限不够，先显示升级提示，但不要真的改变账号。',
  answer:{text:'四个市场的核对任务已列好，当前并发上限为 3 / 5，可以直接开始；升级按钮只记录本地模拟操作，不会开通订阅或修改账号设置。'},
  contentStream:{schema:1,items:[
   chat('1:intro','我把四个市场拆成独立子任务，先记录待开始状态；并发上限也按本地记录展示。'),
   researchPending,
  ]},
 },
 {
  key:'run',startedOffset:76000,duration:74000,bot:'developer',
  prompt:'先开始吧，已完成的中国区先记录，其他三个继续跑；暂停和重试入口也要留在过程里。',
  answer:{text:'并行研究已开始：中国区完成，日本区进行中，德国区与美国区等待。过程中保留暂停、继续和失败重试入口，全部只更新本地研究记录。'},
  contentStream:{schema:1,items:[
   chat('2:intro','我开始本地模拟研究，四个子任务按各自状态进入过程组；并发上限仍是本地记录。'),
   researchRunning,
   {id:prefix+':2:jobs',type:'job-group',title:'四个市场的发布窗口检查',jobs:[job('2:cn','中国区发布窗口','succeeded','Atlas · 代码与交付审核'),job('2:jp','日本区发布窗口','running','Aria · 产品与设计'),job('2:de','德国区发布窗口','running','Nova · 前端开发')]},
  ]},
 },
 {
  key:'done',startedOffset:156000,duration:42000,bot:'reviewer',
  prompt:'四个市场都跑完了，汇总可用窗口，并把升级提示保留在记录里。',
  answer:{text:'四个市场都已完成：中国 11 月 12 日、日本 11 月 14 日、德国 11 月 18 日、美国 11 月 20 日可用。并发上限仍显示 4 / 5，升级入口保留为本地模拟，不会改变真实账号。'},
  contentStream:{schema:1,items:[
   chat('3:intro','四个子任务已完成，我把结果汇总成可回看的并行任务记录；升级提示继续保留。'),
   researchDone,
   {id:prefix+':3:summary',type:'job-summary',jobId:prefix+':job:summary',agent:'Atlas · 代码与交付审核',content:'四个市场的发布窗口均已核对，结果仅来自本地模拟研究，不代表真实排期。'},
  ]},
 },
 ],
 work:{revision:1,summary:'并行核对四个市场的发布窗口',items:['列出四个子任务','并行核对发布窗口','汇总可用时间与并发上限']},
}

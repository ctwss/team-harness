import type {JobTraceItem,Snapshot} from '../model'
import {taskAtAttempt} from './attempts'
import {conversationTasks} from './queries'
import type {ToolSelection} from './tool-detail'
import {taskWorkGroups} from './work-trace'
import {jobIsWorking} from './job-status'

export interface JobResultView {summary?:string;output?:{kind:'terminal'|'json'|'markdown';content:string;collapsed:boolean}}
export function jobActivityVisible(item:JobTraceItem):boolean{return !!item.steps?.length||!!item.activity?.length||item.kind!=='exec'&&jobIsWorking(item.status)}
/** Preserve recorded output while applying the source reader's JSON and terminal presentation. */
export function jobResultView(item:JobTraceItem):JobResultView|undefined {
 if(item.kind==='exec'){
  const terminal=[item.detail,item.resultPreview].filter(Boolean).join('\n')
  return terminal?{output:{kind:'terminal',content:terminal,collapsed:false}}:undefined
 }
 const summary=item.kind==='agent'?item.completionMarkdown||undefined:undefined,output=item.resultPreview||undefined
 if(!summary&&!output)return
 if(!output)return {summary}
 let json:string|undefined
 if(/^[\s]*[\[{]/.test(output))try{json=JSON.stringify(JSON.parse(output),null,2)}catch{}
 return {summary,output:{kind:json?'json' as const:'markdown' as const,content:json??output,collapsed:!!summary||!!json}}
}

/** Group and child readers share the same task and attempt identity. */
export function jobGroupDetail(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 if(!selection)return
 const source=conversationTasks(data,scope).find(task=>task.id===selection.taskId)
 const task=source&&taskAtAttempt(source,selection.attempt??source.attempt)
 if(!task)return
 const item=taskWorkGroups(task).flatMap(group=>group.items).find(item=>item.type==='job-group'&&item.id===selection.itemId)
 return item?.type==='job-group'?{task,item}:undefined
}

/** Resolve the actual saved event in the selected attempt; never borrow another job's output. */
export function jobDetail(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 if(!selection)return
 const source=conversationTasks(data,scope).find(task=>task.id===selection.taskId)
 const task=source&&taskAtAttempt(source,selection.attempt??source.attempt)
 if(!task)return
 const item=taskWorkGroups(task).flatMap(group=>group.items.flatMap(item=>item.type==='job-group'?item.jobs:[item])).find(item=>item.type==='job'&&item.id===selection.itemId)
 if(!item||item.type!=='job')return
 return {task,item,assignment:item.detail,steps:item.steps??[],activity:item.activity??[],showActivity:jobActivityVisible(item),result:item.resultPreview}
}

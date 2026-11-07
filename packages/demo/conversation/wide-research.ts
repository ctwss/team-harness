import {validLocalImageData} from '../local-image'

/** A recorded wide-research tool event; commands only change local mock state. */
export interface WideResearchTask {
 id:string;index:number;title:string;status:'pending'|'running'|'success'|'error';sessionId?:string;input?:string;progress?:string;steps?:string[];error?:string;cover?:string;detailState?:'loading'|'error'
}
export interface WideResearchEvent {
 id:string;type:'wide-research';actionId:string;title:string;status:'need_accept'|'running'|'paused'|'success'|'interrupted'|'error';tasks:WideResearchTask[]
 estimatedCost?:{min:number;max:number};limit?:{current:number;max:number;upgrade?:boolean};readOnly?:boolean;owner?:boolean;error?:string;skipped?:boolean;autoStart?:true
}
export type WideResearchCommand={type:'start';autoStart?:true}|{type:'pause'|'resume'|'skip'}|{type:'retry';taskId:string}
const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
export function validWideResearch(event:WideResearchEvent):boolean {
 if(!event||typeof event!=='object'||event.type!=='wide-research'||!bounded(event.id,200)||!event.id||!bounded(event.actionId,200)||!event.actionId||!bounded(event.title,500)||!event.title||!['need_accept','running','paused','success','interrupted','error'].includes(event.status)||!Array.isArray(event.tasks)||event.tasks.length>100||event.readOnly!==undefined&&typeof event.readOnly!=='boolean'||event.owner!==undefined&&typeof event.owner!=='boolean'||event.error!==undefined&&!bounded(event.error,2000)||event.skipped!==undefined&&(event.skipped!==true||event.status!=='interrupted'))return false
 const cost=event.estimatedCost,limit=event.limit
 if(event.autoStart!==undefined&&(event.autoStart!==true||event.status==='need_accept'||event.skipped))return false
 if(cost!==undefined&&(!cost||typeof cost!=='object'||!Number.isSafeInteger(cost.min)||!Number.isSafeInteger(cost.max)||cost.min<0||cost.max<cost.min||cost.max>1000000000))return false
 if(limit!==undefined&&(!limit||typeof limit!=='object'||!Number.isSafeInteger(limit.current)||!Number.isSafeInteger(limit.max)||limit.current<0||limit.max<limit.current||limit.max>1000||limit.upgrade!==undefined&&typeof limit.upgrade!=='boolean'))return false
 const ids=new Set<string>(),indices=new Set<number>()
 for(const task of event.tasks){
  if(!task||typeof task!=='object'||!bounded(task.id,200)||!task.id||ids.has(task.id)||!Number.isSafeInteger(task.index)||task.index<0||indices.has(task.index)||!bounded(task.title,500)||!task.title||!['pending','running','success','error'].includes(task.status)||task.sessionId!==undefined&&(!bounded(task.sessionId,200)||!task.sessionId)||task.input!==undefined&&!bounded(task.input,2000)||task.progress!==undefined&&!bounded(task.progress,2000)||task.error!==undefined&&!bounded(task.error,2000)||task.cover!==undefined&&!validLocalImageData(task.cover)||task.detailState!==undefined&&!['loading','error'].includes(task.detailState)||task.steps!==undefined&&(!Array.isArray(task.steps)||task.steps.length>50||task.steps.some(step=>!bounded(step,2000))))return false
  ids.add(task.id);indices.add(task.index)
 }
 return true
}
export function wideResearchCounts(event:WideResearchEvent){return {total:event.tasks.length,finished:event.tasks.filter(task=>task.status==='success'||task.status==='error').length}}
export function canInspectWideResearchTask(event:WideResearchEvent,task:WideResearchTask){return !!task.sessionId&&task.status!=='pending'&&!event.readOnly&&task.detailState!=='error'}
export function applyWideResearchCommand(event:WideResearchEvent,command:WideResearchCommand){
 if(!validWideResearch(event)||event.readOnly||event.owner===false||!command||typeof command!=='object')throw new Error('该模拟研究当前不可操作')
 if(command.type==='start'&&event.status==='need_accept'&&Object.keys(command).every(key=>key==='type'||key==='autoStart')&&(command.autoStart===undefined||command.autoStart===true)){event.status='running';if(command.autoStart)event.autoStart=true}
 else if(command.type==='skip'&&event.status==='need_accept'){event.status='interrupted';event.skipped=true}
 else if(command.type==='pause'&&event.status==='running')event.status='paused'
 else if(command.type==='resume'&&event.status==='paused')event.status='running'
 else if(command.type==='retry'&&['running','paused'].includes(event.status)&&!event.error){const task=event.tasks.find(item=>item.id===command.taskId);if(!task||task.status!=='error')throw new Error('该子任务当前不可重试');task.status='running';delete task.error}
 else throw new Error('该模拟研究当前不可操作')
}

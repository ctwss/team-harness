import type {ContentStream} from './content-stream'
import type {JobTraceItem} from '../model'
import {singleLoadedGroupJob} from './job-status'

/** Local records of a workflow request and a delivered job, without a workflow runtime. */
export interface WorkflowConfirmationEvent {
 id:string;type:'workflow-confirmation';jobId:string;brief:string;estimatedAgentCalls:number
 status:'required'|'approved'|'rejected';owner:boolean;readOnly?:boolean;resolved?:boolean;absorbed?:boolean
 jobStatus?:'pending'|'queued'|'running'|'paused'|'succeeded'|'failed'|'stopped'|'cancelled'
}
export interface WorkflowDeliveryEvent {id:string;type:'workflow-delivery';jobId:string;kind:'agent'|'process'|'workflow'|'media';brief:string;readOnly?:boolean}
export type WorkflowCommand={kind:'decide';decision:'approve'|'reject'}
const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
const named=(value:unknown,max:number)=>bounded(value,max)&&!!(value as string).trim()
export function validWorkflowConfirmation(event:WorkflowConfirmationEvent):boolean {
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','jobId','brief','estimatedAgentCalls','status','owner','readOnly','resolved','absorbed','jobStatus'].includes(key))&&named(event.id,200)&&event.type==='workflow-confirmation'&&named(event.jobId,200)&&named(event.brief,2000)&&Number.isSafeInteger(event.estimatedAgentCalls)&&event.estimatedAgentCalls>=0&&event.estimatedAgentCalls<=10000&&['required','approved','rejected'].includes(event.status)&&typeof event.owner==='boolean'&&[event.readOnly,event.resolved,event.absorbed].every(value=>value===undefined||typeof value==='boolean')&&(event.jobStatus===undefined||['pending','queued','running','paused','succeeded','failed','stopped','cancelled'].includes(event.jobStatus))
}
export function validWorkflowDelivery(event:WorkflowDeliveryEvent):boolean {
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','jobId','kind','brief','readOnly'].includes(key))&&named(event.id,200)&&event.type==='workflow-delivery'&&named(event.jobId,200)&&['agent','process','workflow','media'].includes(event.kind)&&named(event.brief,2000)&&(event.readOnly===undefined||typeof event.readOnly==='boolean')
}
export function workflowVisible(event:WorkflowConfirmationEvent,embedded=!!event.absorbed):boolean{return !event.resolved&&!embedded&&(event.jobStatus===undefined||event.jobStatus==='pending')}
/** An embedded request needs one unambiguous pending workflow in the same attempt. */
export function embeddedWorkflowConfirmations(stream?:ContentStream):Map<string,WorkflowConfirmationEvent>{
 const jobs=new Map<string,JobTraceItem|null>(),eligible=new Set<string>(),requests=new Map<string,WorkflowConfirmationEvent|null>()
 for(const item of stream?.items??[]){
  for(const job of item.type==='job'?[item]:item.type==='job-group'?item.jobs:[])jobs.set(job.jobId,jobs.has(job.jobId)?null:job)
  if(item.type==='job')eligible.add(item.id)
  if(item.type==='job-group'){const single=singleLoadedGroupJob(item);if(single)eligible.add(single.id)}
  if(item.type==='workflow-confirmation'&&!item.resolved&&item.status==='required'&&(item.jobStatus===undefined||item.jobStatus==='pending'))requests.set(item.jobId,requests.has(item.jobId)?null:item.absorbed?item:null)
 }
 const result=new Map<string,WorkflowConfirmationEvent>()
 for(const [jobId,event] of requests){const job=jobs.get(jobId);if(event&&job?.kind==='workflow'&&job.status==='pending'&&eligible.has(job.id))result.set(job.id,event)}
 return result
}
/** Check the live job as well as the recorded request before exposing a decision. */
export function workflowConfirmationPlacement(stream:ContentStream|undefined,event:WorkflowConfirmationEvent):'embedded'|'standalone'|'ambiguous'|'hidden'{
 if(!workflowVisible(event,false))return 'hidden'
 const pending=(stream?.items??[]).filter(item=>item.type==='workflow-confirmation'&&item.jobId===event.jobId&&!item.resolved&&item.status==='required'&&(item.jobStatus===undefined||item.jobStatus==='pending'))
 if(pending.length>1)return 'ambiguous'
 const matches=(stream?.items??[]).flatMap(item=>item.type==='job'?[item]:item.type==='job-group'?item.jobs:[]).filter(job=>job.jobId===event.jobId)
 if(matches.length>1)return 'ambiguous'
 if(matches[0]&&matches[0].status!=='pending')return 'hidden'
 if([...embeddedWorkflowConfirmations(stream).values()].some(item=>item.id===event.id))return 'embedded'
 return 'standalone'
}
export function applyWorkflowCommand(event:WorkflowConfirmationEvent,command:WorkflowCommand,embedded=false):void {
 if(event.resolved||(event.jobStatus!==undefined&&event.jobStatus!=='pending')||!event.owner||event.readOnly||event.status!=='required'||!command||command.kind!=='decide'||Object.keys(command).some(key=>!['kind','decision'].includes(key))||!['approve','reject'].includes(command.decision))throw new Error('模拟工作流确认不可操作')
 event.status=command.decision==='approve'?'approved':'rejected'
 if(embedded)event.resolved=true
}

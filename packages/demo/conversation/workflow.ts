/** Local records of a workflow request and a delivered job, without a workflow runtime. */
export interface WorkflowConfirmationEvent {
 id:string;type:'workflow-confirmation';jobId:string;brief:string;estimatedAgentCalls:number
 status:'required'|'approved'|'rejected';owner:boolean;readOnly?:boolean;resolved?:boolean;absorbed?:boolean
 jobStatus?:'pending'|'running'|'succeeded'|'failed'|'cancelled'
}
export interface WorkflowDeliveryEvent {id:string;type:'workflow-delivery';jobId:string;kind:'agent'|'process'|'workflow'|'media';brief:string;readOnly?:boolean}
export type WorkflowCommand={kind:'decide';decision:'approve'|'reject'}
const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
const named=(value:unknown,max:number)=>bounded(value,max)&&!!(value as string).trim()
export function validWorkflowConfirmation(event:WorkflowConfirmationEvent):boolean {
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','jobId','brief','estimatedAgentCalls','status','owner','readOnly','resolved','absorbed','jobStatus'].includes(key))&&named(event.id,200)&&event.type==='workflow-confirmation'&&named(event.jobId,200)&&named(event.brief,2000)&&Number.isSafeInteger(event.estimatedAgentCalls)&&event.estimatedAgentCalls>=0&&event.estimatedAgentCalls<=10000&&['required','approved','rejected'].includes(event.status)&&typeof event.owner==='boolean'&&[event.readOnly,event.resolved,event.absorbed].every(value=>value===undefined||typeof value==='boolean')&&(event.jobStatus===undefined||['pending','running','succeeded','failed','cancelled'].includes(event.jobStatus))
}
export function validWorkflowDelivery(event:WorkflowDeliveryEvent):boolean {
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','jobId','kind','brief','readOnly'].includes(key))&&named(event.id,200)&&event.type==='workflow-delivery'&&named(event.jobId,200)&&['agent','process','workflow','media'].includes(event.kind)&&named(event.brief,2000)&&(event.readOnly===undefined||typeof event.readOnly==='boolean')
}
export function workflowVisible(event:WorkflowConfirmationEvent):boolean{return !event.resolved&&!event.absorbed&&(event.jobStatus===undefined||event.jobStatus==='pending')}
export function applyWorkflowCommand(event:WorkflowConfirmationEvent,command:WorkflowCommand):void {
 if(!workflowVisible(event)||!event.owner||event.readOnly||event.status!=='required'||!command||command.kind!=='decide'||Object.keys(command).some(key=>!['kind','decision'].includes(key))||!['approve','reject'].includes(command.decision))throw new Error('模拟工作流确认不可操作')
 event.status=command.decision==='approve'?'approved':'rejected'
}

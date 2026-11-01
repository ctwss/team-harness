/** A recorded local plan and simulated confirmation, not an execution request. */
export interface PlanOutput {kind:'plan';title:string;path:string;content:string;status:'pending'|'accepted'|'cancelled'|'failed';error?:string}
export type PlanCommand={kind:'edit';content:string}|{kind:'decide';decision:'accept'|'cancel'}
const planStatusWords={pending:'planCardPending',accepted:'planCardAccepted',cancelled:'planCardCancelled',failed:'planCardFailed'} as const
export function planStatusWord(status:PlanOutput['status']){return planStatusWords[status]}
/** An unfinished tool from a terminated process is not an actionable plan. */
export function planToolState(status:'running'|'succeeded'|'failed',state:'running'|'waiting'|'stopped'|'failed'|'completed'):'failed'|'stopped'|undefined {
 if(status==='failed'||status==='running'&&state==='failed')return 'failed'
 if(status==='running'&&(state==='stopped'||state==='completed'))return 'stopped'
}
export function validPlanOutput(output:PlanOutput):boolean {
 const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
 return !!output&&typeof output==='object'&&Object.keys(output).every(key=>['kind','title','path','content','status','error'].includes(key))&&output.kind==='plan'&&bounded(output.title,500)&&!!output.title.trim()&&bounded(output.path,2000)&&bounded(output.content,32000)&&['pending','accepted','cancelled','failed'].includes(output.status)&&(output.error===undefined||output.status==='failed'&&bounded(output.error,2000))
}
export function applyPlanCommand(output:PlanOutput,command:PlanCommand):void {
 if(output.status!=='pending'||!command||typeof command!=='object')throw new Error('模拟计划已结束')
 const next={...output}
 if(command.kind==='edit'){
  if(Object.keys(command).some(key=>!['kind','content'].includes(key)))throw new Error('无效的模拟计划操作')
  next.content=command.content
 }
 else if(command.kind==='decide'){
  if(Object.keys(command).some(key=>!['kind','decision'].includes(key))||!['accept','cancel'].includes(command.decision)||command.decision==='accept'&&!output.content.trim())throw new Error('请检查模拟计划')
  next.status=command.decision==='accept'?'accepted':'cancelled'
 }else throw new Error('无效的模拟计划操作')
 if(!validPlanOutput(next))throw new Error('无效的模拟计划')
 Object.assign(output,next)
}

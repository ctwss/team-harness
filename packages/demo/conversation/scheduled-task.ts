/** A recorded schedule snapshot, never an actual scheduler or permission. */
export interface ScheduleOutput {
 kind:'schedule'
 placement:'reply'|'tool'
 uid:string
 name:string
 detail:string
 readOnly?:boolean
 snapshot?:{owner:boolean;status:'active'|'paused'|'deleted';repeat:string;nextRun?:string;timezone?:string;autoApprove:boolean;testRunRequested?:boolean}
}
export type ScheduleCommand=
 | {kind:'auto-approve';enabled:boolean}
 | {kind:'pause'|'resume'|'delete'|'test-run'}
 | {kind:'edit';name:string;detail:string;repeat:string;timezone:string}

export function validScheduleOutput(value:ScheduleOutput):boolean {
 const bounded=(item:unknown,max:number)=>typeof item==='string'&&item.length<=max
 if(!value||typeof value!=='object'||Object.keys(value).some(key=>!['kind','placement','uid','name','detail','readOnly','snapshot'].includes(key))||value.kind!=='schedule'||!['reply','tool'].includes(value.placement)||!bounded(value.uid,200)||!value.uid.trim()||!bounded(value.name,500)||!value.name.trim()||!bounded(value.detail,4000)||value.readOnly!==undefined&&typeof value.readOnly!=='boolean')return false
 const snapshot=value.snapshot
 return snapshot===undefined||!!snapshot&&typeof snapshot==='object'&&Object.keys(snapshot).every(key=>['owner','status','repeat','nextRun','timezone','autoApprove','testRunRequested'].includes(key))&&typeof snapshot.owner==='boolean'&&['active','paused','deleted'].includes(snapshot.status)&&bounded(snapshot.repeat,500)&&typeof snapshot.autoApprove==='boolean'&&(snapshot.nextRun===undefined||bounded(snapshot.nextRun,200))&&(snapshot.timezone===undefined||bounded(snapshot.timezone,200))&&(snapshot.testRunRequested===undefined||typeof snapshot.testRunRequested==='boolean')
}
export function visibleSchedule(status:'running'|'succeeded'|'failed',output:ScheduleOutput):boolean{return status==='succeeded'&&!output.readOnly}
export function canManageSchedule(output:ScheduleOutput):boolean{return !output.readOnly&&!!output.snapshot?.owner&&output.snapshot.status!=='deleted'}
export function applyScheduleCommand(output:ScheduleOutput,command:ScheduleCommand):void {
 if(!canManageSchedule(output)||!command||typeof command!=='object')throw new Error('模拟定时任务不可操作')
 const next:ScheduleOutput={...output,snapshot:{...output.snapshot!}},snapshot=next.snapshot!
 switch(command.kind){
  case 'auto-approve':
   if(Object.keys(command).some(key=>!['kind','enabled'].includes(key))||typeof command.enabled!=='boolean')throw new Error('无效的模拟操作')
   snapshot.autoApprove=command.enabled;break
  case 'pause':case 'resume':case 'delete':
   if(Object.keys(command).length!==1||command.kind==='pause'&&snapshot.status!=='active'||command.kind==='resume'&&snapshot.status!=='paused')throw new Error('无效的模拟操作')
   snapshot.status=command.kind==='pause'?'paused':command.kind==='resume'?'active':'deleted';break
  case 'test-run':
   if(Object.keys(command).length!==1)throw new Error('无效的模拟操作')
   snapshot.testRunRequested=true;break
  case 'edit':
   if(Object.keys(command).some(key=>!['kind','name','detail','repeat','timezone'].includes(key)))throw new Error('无效的模拟操作')
   next.name=command.name;next.detail=command.detail;snapshot.repeat=command.repeat;snapshot.timezone=command.timezone
   // Without a scheduler a changed rule cannot have a computed next run.
   delete snapshot.nextRun;break
  default:throw new Error('无效的模拟操作')
 }
 if(!validScheduleOutput(next))throw new Error('无效的模拟定时任务')
 Object.assign(output,next)
}

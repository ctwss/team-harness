/** Explicitly recorded local controls; they do not authorize connectors or change schedules. */
export type SessionEvent=
 |{id:string;type:'mcp-authorization';connectorId:string;connectorName:string;status:'required'|'completed'|'failed';owner:boolean;readOnly?:boolean;simulated?:boolean}
 |{id:string;type:'schedule-mode-notice';scheduleId:string;status:'pending'|'selected'|'canceled';mode:'auto'|'confirm';owner:boolean;readOnly?:boolean}
 |{id:string;type:'collaboration-invite';inviter:string;invitee:string;inviterIsSelf?:boolean;inviteeIsSelf?:boolean;inviteeKind:'user'|'agent'}
 |{id:string;type:'addon-notice';addonId:string;addonName:string;message:string}
export type SessionEventCommand={kind:'mcp-login'}|{kind:'schedule-mode';mode:'auto'|'confirm'}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
const optionalBool=(value:unknown)=>value===undefined||typeof value==='boolean'
const keys=(value:object,allowed:string[])=>Object.keys(value).every(key=>allowed.includes(key))
export function validSessionEvent(event:SessionEvent):boolean {
 if(!event||typeof event!=='object'||!named(event.id,200))return false
 switch(event.type){
  case 'mcp-authorization':return keys(event,['id','type','connectorId','connectorName','status','owner','readOnly','simulated'])&&named(event.connectorId,200)&&named(event.connectorName,200)&&['required','completed','failed'].includes(event.status)&&typeof event.owner==='boolean'&&optionalBool(event.readOnly)&&optionalBool(event.simulated)
  case 'schedule-mode-notice':return keys(event,['id','type','scheduleId','status','mode','owner','readOnly'])&&named(event.scheduleId,200)&&['pending','selected','canceled'].includes(event.status)&&['auto','confirm'].includes(event.mode)&&typeof event.owner==='boolean'&&optionalBool(event.readOnly)
  case 'collaboration-invite':return keys(event,['id','type','inviter','invitee','inviterIsSelf','inviteeIsSelf','inviteeKind'])&&named(event.inviter,200)&&named(event.invitee,200)&&optionalBool(event.inviterIsSelf)&&optionalBool(event.inviteeIsSelf)&&!(event.inviterIsSelf&&event.inviteeIsSelf)&&['user','agent'].includes(event.inviteeKind)
  case 'addon-notice':return keys(event,['id','type','addonId','addonName','message'])&&named(event.addonId,200)&&named(event.addonName,200)&&named(event.message,2000)
  default:return false
 }
}
export function sessionEventVisible(event:SessionEvent,laterEvents:readonly {type:string}[],laterTurn:boolean):boolean {
 if(event.type==='schedule-mode-notice')return event.status!=='canceled'
 if(event.type==='collaboration-invite')return laterTurn||laterEvents.some(item=>item.type!=='collaboration-invite')
 return true
}
export function applySessionEventCommand(event:SessionEvent,command:SessionEventCommand):void {
 if(!command||typeof command!=='object')throw new Error('模拟会话操作不可用')
 if(event.type==='mcp-authorization'&&event.status==='required'&&event.owner&&!event.readOnly&&!event.simulated&&command.kind==='mcp-login'&&Object.keys(command).length===1){event.simulated=true;return}
 if(event.type==='schedule-mode-notice'&&event.status==='pending'&&event.owner&&!event.readOnly&&command.kind==='schedule-mode'&&Object.keys(command).every(key=>['kind','mode'].includes(key))&&(command.mode==='auto'||command.mode==='confirm')){event.mode=command.mode;event.status='selected';return}
 throw new Error('模拟会话操作不可用')
}
export function invitationText(event:Extract<SessionEvent,{type:'collaboration-invite'}>):string {
 const who=event.inviterIsSelf?'你':event.inviter,target=event.inviteeIsSelf?'你':event.invitee
 return `${who}邀请${target}加入${event.inviteeKind==='agent'?'群聊':'此任务'}`
}

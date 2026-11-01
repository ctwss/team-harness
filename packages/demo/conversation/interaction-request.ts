/** An explicitly simulated UI decision; no deployment, hosting or browser control is changed. */
export type InteractionKind='public-deploy'|'hosting'|'browser-takeover'|'browser-confirm'
export type InteractionDecision='allow-task'|'allow-all'|'deny'|'switch'|'skip'|'take'|'later'|'confirm'
export interface InteractionRequestEvent {id:string;type:'interaction-request';requestId:string;kind:InteractionKind;owner:boolean;readOnly?:boolean;subject?:string;published?:boolean;defaultAllow?:'task'|'all';decision?:InteractionDecision}
export type InteractionCommand={kind:'decide';decision:InteractionDecision}
export type DeployAllowDecision=Extract<InteractionDecision,'allow-task'|'allow-all'>
const decisions:Record<InteractionKind,readonly InteractionDecision[]>={'public-deploy':['allow-task','allow-all','deny'],hosting:['switch','skip'],'browser-takeover':['take','later'],'browser-confirm':['confirm']}
export function validInteractionRequest(event:InteractionRequestEvent):boolean {
 const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','requestId','kind','owner','readOnly','subject','published','defaultAllow','decision'].includes(key))&&named(event.id,200)&&event.type==='interaction-request'&&named(event.requestId,200)&&Object.hasOwn(decisions,event.kind)&&typeof event.owner==='boolean'&&(event.readOnly===undefined||typeof event.readOnly==='boolean')&&(event.subject===undefined||named(event.subject,500))&&(event.published===undefined||event.kind==='hosting'&&typeof event.published==='boolean')&&(event.defaultAllow===undefined||event.kind==='public-deploy'&&(event.defaultAllow==='task'||event.defaultAllow==='all'))&&(event.decision===undefined||decisions[event.kind].includes(event.decision))
}
/** An explicitly recorded default affects this mock card only, not account settings. */
export function deployAllowChoices(event:InteractionRequestEvent):[DeployAllowDecision,DeployAllowDecision] {
 return event.defaultAllow==='all'?['allow-all','allow-task']:['allow-task','allow-all']
}
/** The source exposes current suggestions, while the deploy result remains a record. */
export function interactionVisible(event:InteractionRequestEvent,laterEvents:readonly {type:string}[],laterTurn:boolean):boolean {
 if(event.readOnly)return false
 if(event.kind==='public-deploy')return event.decision!==undefined||!laterTurn
 return event.decision===undefined&&!laterTurn&&!laterEvents.some(item=>item.type!=='status-update')
}
export function applyInteractionCommand(event:InteractionRequestEvent,command:InteractionCommand):void {
 if(!event||event.readOnly||event.decision!==undefined||!command||command.kind!=='decide'||Object.keys(command).some(key=>!['kind','decision'].includes(key))||!decisions[event.kind]?.includes(command.decision)||!event.owner&&!(event.kind==='hosting'&&command.decision==='skip'))throw new Error('模拟操作不可用')
 event.decision=command.decision
}

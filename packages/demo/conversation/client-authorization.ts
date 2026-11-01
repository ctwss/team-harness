/** A recorded authorization error and simulated recovery, never device authorization. */
export interface ClientAuthorizationEvent {
 id:string;type:'client-authorization';requestId:string;message:string;targetDevice:string;sourceDevice?:string
 status:'required'|'authorized'|'unavailable'|'other-device';owner:boolean;readOnly?:boolean;bindingValid:boolean
 decision?:'authorize'|'retry'
}
export type ClientAuthorizationCommand={kind:'decide';decision:'authorize'|'retry'}
export function validClientAuthorization(event:ClientAuthorizationEvent):boolean {
 const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','requestId','message','targetDevice','sourceDevice','status','owner','readOnly','bindingValid','decision'].includes(key))&&named(event.id,200)&&event.type==='client-authorization'&&named(event.requestId,200)&&named(event.message,4000)&&named(event.targetDevice,200)&&(event.sourceDevice===undefined||named(event.sourceDevice,200))&&['required','authorized','unavailable','other-device'].includes(event.status)&&typeof event.owner==='boolean'&&typeof event.bindingValid==='boolean'&&(event.readOnly===undefined||typeof event.readOnly==='boolean')&&(event.decision===undefined||event.decision==='authorize'&&event.status==='required'||event.decision==='retry'&&event.status==='authorized')
}
export function canRecoverAuthorization(event:ClientAuthorizationEvent,laterEvents:readonly {type:string}[],laterTurn:boolean):boolean {
 return event.owner&&!event.readOnly&&event.bindingValid&&!event.decision&&!laterTurn&&!laterEvents.some(item=>item.type!=='status-update')&&(event.status==='required'||event.status==='authorized')
}
export function applyClientAuthorizationCommand(event:ClientAuthorizationEvent,command:ClientAuthorizationCommand):void {
 if(!canRecoverAuthorization(event,[],false)||!command||command.kind!=='decide'||Object.keys(command).some(key=>!['kind','decision'].includes(key))||command.decision!== (event.status==='required'?'authorize':'retry'))throw new Error('模拟客户端授权不可操作')
 event.decision=command.decision
}

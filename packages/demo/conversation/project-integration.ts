import type {Snapshot} from '../model'
import {conversationScopes,latestTask} from '../collaboration'

/** Recorded project integrations and decisions are local simulations only. */
export interface ProjectIntegrationEvent {
 id:string;type:'project-integration';integrationId:string;provider:'shopify'|'stripe';status:'pending'|'error'|'available'|'connected'|'claimed'|'expired';owner:boolean;readOnly?:boolean;shopifySource?:'oauth'|'development';error?:string;claimedAt?:number;expiresAt?:number;simulation?:'claimed'
}
export type ProjectIntegrationCommand={kind:'simulate-claim'}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
export function validProjectIntegration(event:ProjectIntegrationEvent):boolean {
 if(!event||typeof event!=='object'||Object.keys(event).some(key=>!['id','type','integrationId','provider','status','owner','readOnly','shopifySource','error','claimedAt','expiresAt','simulation'].includes(key))||!named(event.id,200)||event.type!=='project-integration'||!named(event.integrationId,200)||!['shopify','stripe'].includes(event.provider)||!['pending','error','available','connected','claimed','expired'].includes(event.status)||typeof event.owner!=='boolean'||event.readOnly!==undefined&&typeof event.readOnly!=='boolean'||event.error!==undefined&&(event.status!=='error'||!named(event.error,2000))||event.claimedAt!==undefined&&(!Number.isSafeInteger(event.claimedAt)||event.claimedAt<=0||event.claimedAt>8640000000000000||event.status!=='claimed')||event.expiresAt!==undefined&&(!Number.isSafeInteger(event.expiresAt)||event.expiresAt<=0||event.expiresAt>8640000000000000||event.status!=='expired')||event.simulation!==undefined&&(event.simulation!=='claimed'||event.status!=='available'))return false
 if(event.provider==='stripe')return event.shopifySource===undefined&&event.status!=='connected'
 return ['oauth','development'].includes(event.shopifySource??'')&&(event.shopifySource==='oauth'?['pending','error','connected'].includes(event.status):event.status!=='connected')
}
export function projectIntegrationState(event:ProjectIntegrationEvent){return event.simulation==='claimed'?'simulated-claimed':event.status}
export function projectIntegrationTitle(event:ProjectIntegrationEvent):string {
 const state=projectIntegrationState(event)
 if(event.provider==='stripe')return ({pending:'正在设置 Stripe 沙盒',error:'Stripe 集成设置失败',available:'Stripe 沙盒已创建',claimed:'Stripe 沙盒已认领',expired:'Stripe 沙盒已过期','simulated-claimed':'已模拟认领 Stripe 沙盒',connected:''} as const)[state]
 if(state==='pending')return event.shopifySource==='oauth'?'正在连接 Shopify 商店':'正在设置 Shopify 商店'
 return ({error:'Shopify 集成失败',available:'Shopify 开发商店已创建',connected:'Shopify 商店已连接',claimed:'Shopify 开发商店已认领',expired:'Shopify 开发商店已过期','simulated-claimed':'已模拟认领 Shopify 开发商店'} as const)[state]
}
export function projectIntegrationDescription(event:ProjectIntegrationEvent):string {
 const state=projectIntegrationState(event)
 if(state==='error')return event.error??'未记录失败原因。'
 if(state==='pending')return event.provider==='stripe'?'正在准备隔离的测试环境。':event.shopifySource==='oauth'?'正在核对并连接商店。':'正在创建并连接开发商店。'
 if(state==='available')return event.provider==='stripe'?'可模拟认领临时沙盒。':'可模拟认领开发商店。'
 if(state==='connected')return '记录显示已连接商店。'
 if(state==='expired')return '记录显示测试环境已过期。'
 if(state==='claimed')return '记录显示测试环境已认领。'
 return '仅记录本地模拟决定，未认领实际账号。'
}
export function canClaimProjectIntegration(event:ProjectIntegrationEvent):boolean{return event.status==='available'&&!event.simulation&&event.owner&&!event.readOnly}
export function applyProjectIntegrationCommand(event:ProjectIntegrationEvent,command:ProjectIntegrationCommand):void {
 if(!canClaimProjectIntegration(event)||!command||command.kind!=='simulate-claim'||Object.keys(command).length!==1)throw new Error('项目集成当前不可操作')
 event.simulation='claimed'
}

/** Only the current attempt of the latest task can accept a simulated decision. */
export function projectIntegrationActionable(data:Snapshot,taskId:string,attempt:number):boolean {
 const source=data.tasks.find(task=>task.id===taskId),scopes=conversationScopes(data.tasks),scope=scopes.get(taskId)
 if(!source||!scope||source.attempt!==attempt||['failed','cancelled'].includes(source.status))return false
 return latestTask(data.tasks.filter(task=>scopes.get(task.id)===scope))?.id===taskId
}

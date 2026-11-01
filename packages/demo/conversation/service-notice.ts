/** Source-specific local notices, never a connector or data API operation. */
export interface CreditBreakdown {apiName:string;domains:number;months:number;limit:number}
export type ServiceNoticeEvent=
 | {id:string;type:'service-notice';kind:'credit-confirm';totalCredit:number;breakdown:CreditBreakdown[];readOnly?:boolean;running?:boolean;decision?:'continue'|'always'|'reject'}
 | {id:string;type:'service-notice';kind:'credit-overrun';totalCredit:number;readOnly?:boolean;running?:boolean;decision?:'continue'|'alternative'}
 | {id:string;type:'service-notice';kind:'connector-expired';connector:{uid:string;name:string;installed:boolean};owner:boolean;readOnly?:boolean;decision?:'reauth'}
export type ServiceNoticeCommand={kind:'decide';decision:'continue'|'always'|'reject'|'alternative'|'reauth'}
const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
const count=(value:unknown)=>Number.isSafeInteger(value)&&Number(value)>=0&&Number(value)<=1_000_000_000
const allowed={ 'credit-confirm':['continue','always','reject'],'credit-overrun':['continue','alternative'],'connector-expired':['reauth']} as const
export function validServiceNotice(event:ServiceNoticeEvent):boolean {
 if(!event||typeof event!=='object'||!bounded(event.id,200)||!event.id.trim()||event.type!=='service-notice'||!Object.hasOwn(allowed,event.kind)||event.readOnly!==undefined&&typeof event.readOnly!=='boolean'||event.decision!==undefined&&!(allowed[event.kind] as readonly string[]).includes(event.decision))return false
 if(event.kind==='connector-expired')return Object.keys(event).every(key=>['id','type','kind','connector','owner','readOnly','decision'].includes(key))&&typeof event.owner==='boolean'&&!!event.connector&&typeof event.connector==='object'&&Object.keys(event.connector).every(key=>['uid','name','installed'].includes(key))&&bounded(event.connector.uid,200)&&!!event.connector.uid.trim()&&bounded(event.connector.name,200)&&!!event.connector.name.trim()&&typeof event.connector.installed==='boolean'
 if(!count(event.totalCredit)||event.running!==undefined&&typeof event.running!=='boolean')return false
 if(event.kind==='credit-overrun')return Object.keys(event).every(key=>['id','type','kind','totalCredit','readOnly','running','decision'].includes(key))
 return Object.keys(event).every(key=>['id','type','kind','totalCredit','breakdown','readOnly','running','decision'].includes(key))&&Array.isArray(event.breakdown)&&event.breakdown.length<=100&&!event.breakdown.some(row=>!row||typeof row!=='object'||Object.keys(row).some(key=>!['apiName','domains','months','limit'].includes(key))||!bounded(row.apiName,300)||!row.apiName.trim()||!count(row.domains)||!count(row.months)||!count(row.limit))
}
export function creditBreakdownSummary(rows:readonly CreditBreakdown[]){
 const totals={domains:0,months:0,keywords:0,referrals:0,pages:0,regions:0}
 for(const row of rows){
  totals.domains=Math.max(totals.domains,row.domains);totals.months=Math.max(totals.months,row.months)
  const api=row.apiName.toLowerCase()
  if(['similarweb/website_analysis_keywords','similarweb/keywords_overview'].includes(api))totals.keywords+=row.limit
  else if(['similarweb/incoming_traffic_desktop_referrals','similarweb/incoming_traffic_mobile_web_referrals','similarweb/outgoing_traffic_mobile_web_referrals'].includes(api))totals.referrals+=row.limit
  else if(['similarweb/keywords_landing_pages','similarweb/popular_pages'].includes(api))totals.pages+=row.limit
  else if(api==='similarweb/get_total_traffic_by_country')totals.regions+=row.limit
 }
 return totals
}
export function serviceNoticeVisible(event:ServiceNoticeEvent,laterEvents:readonly {type:string}[],laterTurn:boolean):boolean {
 if(event.kind==='connector-expired')return event.decision===undefined
 if(event.kind==='credit-confirm')return true
 return event.decision===undefined&&!laterTurn&&!laterEvents.some(item=>item.type!=='status-update')&&!event.running
}
export function serviceNoticeActionable(event:ServiceNoticeEvent,laterEvents:readonly {type:string}[],laterTurn:boolean):boolean {
 return serviceNoticeVisible(event,laterEvents,laterTurn)&&!event.readOnly&&!event.decision&&(event.kind==='connector-expired'?event.owner:!event.running&&!laterTurn&&!laterEvents.some(item=>item.type!=='status-update'))
}
export function applyServiceNoticeCommand(event:ServiceNoticeEvent,command:ServiceNoticeCommand):void {
 if(!event||event.readOnly||event.decision||!command||command.kind!=='decide'||Object.keys(command).some(key=>!['kind','decision'].includes(key))||!(allowed[event.kind] as readonly string[])?.includes(command.decision)||event.kind==='connector-expired'&&!event.owner||event.kind!=='connector-expired'&&event.running)throw new Error('模拟服务提示不可操作')
 ;(event as {decision?:ServiceNoticeCommand['decision']}).decision=command.decision
}

/** A saved mock trigger. No scheduler, source connector or remote action is implied. */
export interface AutomationTriggerOutput {
 kind:'automation';placement:'reply'|'tool';uid:string;title:string;state:'loading'|'ready'|'unavailable'|'deleted';owner:boolean
 snapshot?:{title:string;status:'active'|'paused'|'expired';sources:string[];condition?:string;conditionState?:'ready'|'loading'|'error';description?:string;code?:string}
}
const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
const keys=(value:object,allowed:string[])=>Object.keys(value).every(key=>allowed.includes(key))
export function validAutomationTrigger(value:AutomationTriggerOutput):boolean {
 if(!value||typeof value!=='object'||Array.isArray(value)||!keys(value,['kind','placement','uid','title','state','owner','snapshot'])||value.kind!=='automation'||!['reply','tool'].includes(value.placement)||!bounded(value.uid,200)||!value.uid.trim()||!bounded(value.title,500)||!value.title.trim()||!['loading','ready','unavailable','deleted'].includes(value.state)||typeof value.owner!=='boolean')return false
 const snapshot=value.snapshot
 if(value.state!=='ready')return snapshot===undefined
 return !!snapshot&&typeof snapshot==='object'&&!Array.isArray(snapshot)&&keys(snapshot,['title','status','sources','condition','conditionState','description','code'])&&bounded(snapshot.title,500)&&['active','paused','expired'].includes(snapshot.status)&&Array.isArray(snapshot.sources)&&snapshot.sources.length<=20&&snapshot.sources.every(item=>bounded(item,200)&&!!item.trim())&&(snapshot.condition===undefined||bounded(snapshot.condition,4000))&&(snapshot.conditionState===undefined||['ready','loading','error'].includes(snapshot.conditionState))&&(snapshot.description===undefined||bounded(snapshot.description,4000))&&(snapshot.code===undefined||bounded(snapshot.code,16000))
}

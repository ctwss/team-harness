import {validateReadyAttachments,type ChatAttachment} from '../attachments'

/** Saved search results only; no social network, creator service or email is accessed. */
export interface SocialSearchResult {id:string;name:string;description?:string;metrics?:string;contact?:string;media?:ChatAttachment}
export interface SocialSearchEvent {id:string;type:'social-search';source:'instagram-hashtag'|'creator-search';query:string;status:'running'|'succeeded'|'failed';error?:string;total?:number;results:SocialSearchResult[]}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
const optional=(value:unknown,max:number)=>value===undefined||typeof value==='string'&&value.length<=max
const keys=(value:object,allowed:string[])=>Object.keys(value).every(key=>allowed.includes(key))
export function validSocialSearch(event:SocialSearchEvent):boolean {
 if(!event||typeof event!=='object'||!keys(event,['id','type','source','query','status','error','total','results'])||!named(event.id,200)||event.type!=='social-search'||!['instagram-hashtag','creator-search'].includes(event.source)||!named(event.query,500)||!['running','succeeded','failed'].includes(event.status)||!optional(event.error,2000)||event.total!==undefined&&(!Number.isSafeInteger(event.total)||event.total<0||event.total>1000000)||!Array.isArray(event.results)||event.results.length>50||event.total!==undefined&&event.total<event.results.length)return false
 const ids=new Set<string>()
 return event.results.every(result=>{
  if(!result||typeof result!=='object'||!keys(result,['id','name','description','metrics','contact','media'])||!named(result.id,200)||ids.has(result.id)||!named(result.name,500)||!optional(result.description,2000)||!optional(result.metrics,500)||result.contact!==undefined&&(!named(result.contact,320)||event.source!=='creator-search'))return false
  ids.add(result.id)
  if(result.media!==undefined){if(!result.media)return false;try{validateReadyAttachments([result.media])}catch{return false};if(!result.media.type.startsWith('image/'))return false}
  return true
 })
}
export function socialSearchState(event:SocialSearchEvent,groupState:'running'|'waiting'|'stopped'|'failed'|'completed'):'loading'|'stopped'|'failed'|'empty'|'ready' {
 if(event.status==='failed'||event.error)return 'failed'
 if(event.status==='running')return groupState==='running'||groupState==='waiting'?'loading':'stopped'
 return event.results.length?'ready':'empty'
}

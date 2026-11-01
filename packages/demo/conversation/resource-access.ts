import type {Word} from '../i18n'
export interface ResourceAccessEvent {
 id:string;type:'resource-access';resourceType:'knowledge'|'data_api'|'other';brief:string
 resources:{id:string;title:string;provider?:string}[];quota?:'available'|'exhausted'
}
export function validResourceAccess(event:ResourceAccessEvent){
 const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.trim().length>0&&value.length<=max
 if(!['knowledge','data_api','other'].includes(event.resourceType)||!bounded(event.brief,500)||!Array.isArray(event.resources)||event.resources.length>50||event.quota!==undefined&&(event.resourceType!=='data_api'||!['available','exhausted'].includes(event.quota)))return false
 const ids=new Set<string>()
 return event.resources.every(item=>{
  if(!item||typeof item!=='object'||!bounded(item.id,200)||ids.has(item.id)||!bounded(item.title,500)||item.provider!==undefined&&!bounded(item.provider,200))return false
  ids.add(item.id);return true
 })
}
export const resourceAccessTitle:Record<ResourceAccessEvent['resourceType'],Word>={knowledge:'resourceAccessKnowledge',data_api:'resourceAccessDataApi',other:'resourceAccessOther'}

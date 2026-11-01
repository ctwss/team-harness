import {validLocalImageData} from '../local-image'

/** A message may retain a local template snapshot, without fetching a catalog. */
export interface GameTemplateReference {id:string;title:string;description?:string;prompt?:string;thumbnail?:string;cover?:string;images?:string[];simulated?:true}
export function validGameTemplate(value:unknown):value is GameTemplateReference {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const item=value as Record<string,unknown>,bounded=(v:unknown,max:number)=>typeof v==='string'&&v.length<=max
 return Object.keys(item).every(key=>['id','title','description','prompt','thumbnail','cover','images','simulated'].includes(key))&&bounded(item.id,240)&&!!(item.id as string).trim()&&bounded(item.title,200)&&!!(item.title as string).trim()&&(item.description===undefined||bounded(item.description,4000))&&(item.prompt===undefined||bounded(item.prompt,4000))&&(item.thumbnail===undefined||validLocalImageData(item.thumbnail))&&(item.cover===undefined||validLocalImageData(item.cover))&&(item.images===undefined||Array.isArray(item.images)&&item.images.length<=6&&item.images.every(validLocalImageData))&&(item.simulated===undefined||item.simulated===true)
}
export function gameTemplateImages(item:GameTemplateReference):string[]{return item.images?.length?item.images:item.cover?[item.cover]:[]}

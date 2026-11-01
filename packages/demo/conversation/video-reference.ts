import {validLocalImageData} from '../local-image'

/** A recorded video creation reference; it is not a user video file or a remote service. */
export interface VideoReference {kind:'video-reference';id:string;title:string;referenceKind:'template'|'video-model'|'motion-graphics';thumbnail?:string;simulated:true}
export function validVideoReference(value:unknown):value is VideoReference {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const item=value as Record<string,unknown>,name=(input:unknown,max:number)=>typeof input==='string'&&!!input.trim()&&input.length<=max
 return Object.keys(item).every(key=>['kind','id','title','referenceKind','thumbnail','simulated'].includes(key))&&item.kind==='video-reference'&&name(item.id,240)&&name(item.title,200)&&['template','video-model','motion-graphics'].includes(String(item.referenceKind))&&(item.thumbnail===undefined||validLocalImageData(item.thumbnail))&&item.simulated===true
}

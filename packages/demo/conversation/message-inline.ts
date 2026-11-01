import {validGameTemplate,type GameTemplateReference} from './game-template'
import {validLocalImageData} from '../local-image'
import {validVideoReference,type VideoReference} from './video-reference'
import {isIconName,type IconName} from '../icons'

type Owner='official'|'user'|'team'|'project'|'device'
export type MessageInlineTag=
 | VideoReference
 | {kind:'game';template:GameTemplateReference}
 | {kind:'skill';id:string;name:string;description?:string;owner?:Owner;icon?:IconName;canOpen:boolean;simulated:true}
 | {kind:'mention';mention:'all'|'user'|'agent';name:string}
 | {kind:'local-file';displayName:string;relativePath?:string;devicePath?:string;directory:boolean}
 | {kind:'session';sessionId:string;title:string;summary?:string;available:boolean;simulated:true}
 | {kind:'image-annotation';id:string;name:string;image:string;markedImage?:string;index?:number;bounds?:{x:number;y:number;width:number;height:number;imageWidth:number;imageHeight:number};simulated:true}
 | {kind:'quote';referenceId:string;label:string;quote:string;source?:{prefix?:string;suffix?:string}}
export type MessageInlinePart={kind:'text';text:string}|MessageInlineTag
export interface MessageInlineContents {schema:1;parts:MessageInlinePart[]}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
const optional=(value:unknown,max:number)=>value===undefined||named(value,max)
const keys=(value:object,allow:string[])=>Object.keys(value).every(key=>allow.includes(key))
export function inlinePartText(part:MessageInlinePart):string {
 return part.kind==='text'?part.text:part.kind==='game'?part.template.title:part.kind==='local-file'?part.relativePath||part.displayName:part.kind==='session'||part.kind==='video-reference'?part.title:part.kind==='quote'?part.label:part.name
}
/** The structured sequence is valid only when its plain content matches the persisted prompt. */
export function validMessageInlineContents(value:unknown,plain:string):value is MessageInlineContents {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const record=value as Partial<MessageInlineContents>
 if(!keys(record,['schema','parts'])||record.schema!==1||!Array.isArray(record.parts)||record.parts.length>100)return false
 for(const part of record.parts){
  if(!part||typeof part!=='object'||Array.isArray(part))return false
  if(part.kind==='text'){if(!keys(part,['kind','text'])||typeof part.text!=='string'||part.text.length>8000)return false}
  else if(part.kind==='video-reference'){if(!validVideoReference(part))return false}
  else if(part.kind==='game'){if(!keys(part,['kind','template'])||!validGameTemplate(part.template))return false}
  else if(part.kind==='skill'){if(!keys(part,['kind','id','name','description','owner','icon','canOpen','simulated'])||!named(part.id,240)||!named(part.name,200)||!optional(part.description,4000)||part.owner!==undefined&&!['official','user','team','project','device'].includes(part.owner)||part.icon!==undefined&&!isIconName(part.icon)||typeof part.canOpen!=='boolean'||part.simulated!==true)return false}
  else if(part.kind==='mention'){if(!keys(part,['kind','mention','name'])||!['all','user','agent'].includes(part.mention)||!named(part.name,200))return false}
  else if(part.kind==='local-file'){if(!keys(part,['kind','displayName','relativePath','devicePath','directory'])||!named(part.displayName,240)||!optional(part.relativePath,1000)||!optional(part.devicePath,1000)||typeof part.directory!=='boolean')return false}
  else if(part.kind==='session'){if(!keys(part,['kind','sessionId','title','summary','available','simulated'])||!named(part.sessionId,240)||!named(part.title,200)||!optional(part.summary,600)||typeof part.available!=='boolean'||part.simulated!==true)return false}
  else if(part.kind==='quote'){
   if(!keys(part,['kind','referenceId','label','quote','source'])||!named(part.referenceId,240)||!named(part.label,600)||!named(part.quote,4000))return false
   const source=part.source
   if(source!==undefined&&(!source||typeof source!=='object'||Array.isArray(source)||!keys(source,['prefix','suffix'])||[source.prefix,source.suffix].some(value=>value!==undefined&&(typeof value!=='string'||value.length>4000))))return false
  }
  else if(part.kind==='image-annotation'){
   if(!keys(part,['kind','id','name','image','markedImage','index','bounds','simulated'])||!named(part.id,240)||!named(part.name,200)||!validLocalImageData(part.image)||part.markedImage!==undefined&&!validLocalImageData(part.markedImage)||part.index!==undefined&&(!Number.isInteger(part.index)||part.index<1||part.index>999)||part.simulated!==true)return false
   const b=part.bounds;if(b!==undefined&&(!b||typeof b!=='object'||Array.isArray(b)||!keys(b,['x','y','width','height','imageWidth','imageHeight'])||![b.x,b.y,b.width,b.height,b.imageWidth,b.imageHeight].every(Number.isFinite)||b.x<0||b.y<0||b.width<=0||b.height<=0||b.imageWidth<=0||b.imageHeight<=0||b.x+b.width>b.imageWidth||b.y+b.height>b.imageHeight))return false
  }
  else return false
 }
 return record.parts.map(inlinePartText).join('')===plain
}

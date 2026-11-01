import {sameAttachment,type ChatAttachment} from '../attachments'
import type {ContextReference} from './context'
import type {Task} from '../model'
import {contentFiles} from './content-stream'
import {answerFiles} from './answer-text'

export interface MarkdownResources {attachments?:readonly ChatAttachment[];references?:readonly ContextReference[]}
export type MarkdownResource={kind:'attachment';file:ChatAttachment}|{kind:'reference';reference:ContextReference}
/** Resolve only resources belonging to this attempt, including files emitted during its process. */
export function taskMarkdownResources(task:Pick<Task,'attachments'|'references'|'contentStream'|'answerContents'>,sources:readonly ContextReference[]=[]):MarkdownResources {
 const files=[...(task.attachments??[]),...contentFiles(task.contentStream),...answerFiles(task.answerContents)]
 const byId=new Map<string,ChatAttachment>(),conflicts=new Set<string>()
 for(const file of files){
  if(conflicts.has(file.id))continue
  const previous=byId.get(file.id)
  if(previous&&!sameAttachment(previous,file)){byId.delete(file.id);conflicts.add(file.id)}
  else if(!previous)byId.set(file.id,file)
 }
 return {attachments:[...byId.values()],references:[...(task.references??[]),...sources]}
}
const encodeId=(value:string)=>encodeURIComponent(value).replace(/[!'()*]/g,char=>'%'+char.charCodeAt(0).toString(16).toUpperCase())
export const attachmentHref=(file:ChatAttachment)=>'attachment:'+encodeId(file.id)
export const referenceHref=(reference:ContextReference)=>(reference.kind==='message'?'message:'+encodeId(reference.id):reference.kind==='file'?'file-reference:'+encodeId(reference.id):'artifact:'+encodeId(reference.artifactId))+'?version='+reference.version

/** Internal Markdown addresses can only name resources already attached to this turn. */
export function resourceAddress(value:string):{kind:'attachment';id:string}|{kind:'reference';id:string;version:number;message?:boolean;file?:boolean}|undefined {
 try{
  const attachment=/^attachment:([^?#]+)$/.exec(value)
  if(attachment)return {kind:'attachment',id:decodeURIComponent(attachment[1])}
  const reference=/^(artifact|message|file-reference):([^?#]+)\?version=([1-9]\d*)$/.exec(value)
  if(reference&&Number.isSafeInteger(Number(reference[3])))return {kind:'reference',id:decodeURIComponent(reference[2]),version:Number(reference[3]),...(reference[1]==='message'?{message:true}:reference[1]==='file-reference'?{file:true}:{})}
 }catch{/* Malformed escaping is an unavailable resource, never browser navigation. */}
}
export function resolveMarkdownResource(value:string,resources:MarkdownResources={}):MarkdownResource|undefined {
 const address=resourceAddress(value)
 if(address?.kind==='attachment'){
  const file=resources.attachments?.find(file=>file.id===address.id)
  return file?{kind:'attachment',file}:undefined
 }
 if(address?.kind==='reference'){
  const reference=resources.references?.find(reference=>(address.message?reference.kind==='message'&&reference.id===address.id:address.file?reference.kind==='file'&&reference.id===address.id:reference.kind!=='message'&&reference.kind!=='file'&&reference.artifactId===address.id)&&reference.version===address.version)
  return reference?{kind:'reference',reference}:undefined
 }
}

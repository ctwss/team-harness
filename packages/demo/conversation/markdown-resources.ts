import type {ChatAttachment} from '../attachments'
import type {ContextReference} from './context'

export interface MarkdownResources {attachments?:readonly ChatAttachment[];references?:readonly ContextReference[]}
export type MarkdownResource={kind:'attachment';file:ChatAttachment}|{kind:'reference';reference:ContextReference}
const encodeId=(value:string)=>encodeURIComponent(value).replace(/[!'()*]/g,char=>'%'+char.charCodeAt(0).toString(16).toUpperCase())
export const attachmentHref=(file:ChatAttachment)=>'attachment:'+encodeId(file.id)
export const referenceHref=(reference:ContextReference)=>(reference.kind==='message'?'message:'+encodeId(reference.id):'artifact:'+encodeId(reference.artifactId))+'?version='+reference.version

/** Internal Markdown addresses can only name resources already attached to this turn. */
export function resourceAddress(value:string):{kind:'attachment';id:string}|{kind:'reference';id:string;version:number;message?:boolean}|undefined {
 try{
  const attachment=/^attachment:([^?#]+)$/.exec(value)
  if(attachment)return {kind:'attachment',id:decodeURIComponent(attachment[1])}
  const reference=/^(artifact|message):([^?#]+)\?version=([1-9]\d*)$/.exec(value)
  if(reference&&Number.isSafeInteger(Number(reference[3])))return {kind:'reference',id:decodeURIComponent(reference[2]),version:Number(reference[3]),...(reference[1]==='message'?{message:true}:{})}
 }catch{/* Malformed escaping is an unavailable resource, never browser navigation. */}
}
export function resolveMarkdownResource(value:string,resources:MarkdownResources={}):MarkdownResource|undefined {
 const address=resourceAddress(value)
 if(address?.kind==='attachment'){
  const file=resources.attachments?.find(file=>file.id===address.id)
  return file?{kind:'attachment',file}:undefined
 }
 if(address?.kind==='reference'){
  const reference=resources.references?.find(reference=>(address.message?reference.kind==='message'&&reference.id===address.id:reference.kind!=='message'&&reference.artifactId===address.id)&&reference.version===address.version)
  return reference?{kind:'reference',reference}:undefined
 }
}

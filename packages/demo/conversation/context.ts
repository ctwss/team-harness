import type {Artifact, Snapshot} from '../model'
import {conversationScope} from '../collaboration'
import {anchorLabel,developmentValue,isDevelopmentAnchor,type DevelopmentAnchor,type DevelopmentCommand} from '../development'
import {text} from '../i18n'
import {artifactText,lineRange,validDocumentRange,type DocumentRange} from '../artifacts/content'

/** Data only: a fixed resource and its origin, never a component instance or current selection. */
export interface ContextReference {
 schema:1
 id:string
 conversationId:string
 taskId:string
 contentId:string
 artifactId:string
 version:number
 title:string
 summary:string
 anchor?:DevelopmentAnchor
 range?:DocumentRange
 codeRange?:DocumentRange
 request?:string
}
export type ConversationIntent =
 | {kind:'view';reference:ContextReference}
 | {kind:'reference';reference:ContextReference;prompt?:string}
 | {kind:'submit';reference:ContextReference;command:DevelopmentCommand}

export function validReferences(value:unknown):value is ContextReference[]{
 return Array.isArray(value)&&value.length<=8&&new Set(value.map(item=>item?.id)).size===value.length&&value.every(item=>{
  if(!item||typeof item!=='object'||item.schema!==1||!Number.isSafeInteger(item.version)||item.version<1)return false
  if(!['id','conversationId','taskId','contentId','artifactId','title','summary'].every(key=>typeof Reflect.get(item,key)==='string'&&Reflect.get(item,key).length>0&&Reflect.get(item,key).length<=(key==='summary'?600:key==='title'?120:240)))return false
  if(item.request!==undefined&&(typeof item.request!=='string'||item.request.length>1000))return false
  return (item.anchor===undefined||isDevelopmentAnchor(item.anchor))&&(item.range===undefined||!item.anchor&&!item.codeRange&&validDocumentRange(item.range))&&(item.codeRange===undefined||!item.anchor&&!item.range&&validDocumentRange(item.codeRange))
 })
}
export function artifactReference(data:Snapshot,artifact:Artifact,anchor?:DevelopmentAnchor):ContextReference{
 return fixedArtifactReference(conversationScope(data,artifact.taskId),artifact,anchor)
}
export function fixedArtifactReference(conversationId:string,artifact:Artifact,anchor?:DevelopmentAnchor):ContextReference{
 const sourceTaskId=artifact.taskId
 const summary=anchor&&artifact.development?developmentValue(artifact.development,anchor.element):artifact.content
 return {schema:1,id:artifact.id+':'+(anchor?.element??'document'),conversationId,taskId:sourceTaskId,contentId:sourceTaskId+':artifact:'+artifact.id,artifactId:artifact.id,version:artifact.version,title:artifact.title.slice(0,120),summary:(summary.trim()||artifact.title).slice(0,600),...(anchor?{anchor}:{})}
}
export function documentReference(data:Snapshot,artifact:Artifact,range:DocumentRange):ContextReference{
 if(artifact.development||!validDocumentRange(range)||range.end>artifact.content.length)throw new Error(text('referenceInvalid'))
 const summary=artifact.content.slice(range.start,range.end)
 if(!summary.trim())throw new Error(text('referenceInvalid'))
 return {...artifactReference(data,artifact),id:artifact.id+':text:'+range.start+':'+range.end,summary,range:{...range}}
}
export function lineReference(data:Snapshot,artifact:Artifact,line:number):ContextReference{
 const range=lineRange(artifactText(artifact),line)
 if(!range)throw new Error(text('referenceInvalid'))
 if(!artifact.development)return documentReference(data,artifact,range)
 return {...artifactReference(data,artifact),id:artifact.id+':code:'+range.start+':'+range.end,summary:artifactText(artifact).slice(range.start,range.end),codeRange:range}
}
/** Requests remain visible data; the single submission path materialises them in the user prompt. */
export function referencePrompt(prompt:string,references:readonly ContextReference[]):string{
 const requests=references.filter(ref=>ref.request?.trim()).map(ref=>referenceLabel(ref)+'\n'+ref.request!.trim())
 const value=requests.length?[prompt.trim(),text('referenceRequestPrompt'),...requests].filter(Boolean).join('\n\n'):prompt
 if(value.length>2000)throw new Error(text('restoreDraftLimit'))
 return value
}
export function referenceLabel(reference:ContextReference):string{return reference.title+' · v'+reference.version+(reference.anchor?' · '+anchorLabel(reference.anchor):reference.range?' · '+text('documentPassage'):reference.codeRange?' · '+text('codePassage'):'')}
/** At submission, re-read the actual scope and resource. Draft validation is intentionally structural. */
export function resolveReferences(data:Snapshot,scope:string|undefined,references:ContextReference[]):Artifact[]{
 if(!validReferences(references))throw new Error(text('referenceInvalid'))
 const conversation=scope?conversationScope(data,scope):undefined
 return references.map(reference=>{
  const artifact=data.artifacts.find(item=>item.id===reference.artifactId)
  const source=data.tasks.find(item=>item.id===reference.taskId)
  if(!artifact||!source||(artifact.taskId!==source.id||reference.contentId!==source.id+':artifact:'+artifact.id)||artifact.version!==reference.version||reference.conversationId!==conversation||conversationScope(data,source.id)!==conversation||conversationScope(data,artifact.taskId)!==conversation||reference.anchor&&!artifact.development||reference.range&&(!!artifact.development||reference.range.end>artifact.content.length||artifact.content.slice(reference.range.start,reference.range.end)!==reference.summary))throw new Error(text('referenceUnavailable'))
  if(reference.codeRange&&(!artifact.development||reference.codeRange.end>artifactText(artifact).length||artifactText(artifact).slice(reference.codeRange.start,reference.codeRange.end)!==reference.summary))throw new Error(text('referenceUnavailable'))
  return artifact
 })
}
export function appendReference(references:ContextReference[],reference:ContextReference):ContextReference[]{
 const next=[...references.filter(item=>item.id!==reference.id),reference]
 if(!validReferences(next))throw new Error(text('referenceInvalid'))
 return next
}

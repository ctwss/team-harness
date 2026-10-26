import {taskAtAttempt} from './attempts'
import type {Artifact, Snapshot,Task} from '../model'
import {conversationScope} from '../collaboration'
import {anchorLabel,developmentValue,isDevelopmentAnchor,type DevelopmentAnchor,type DevelopmentCommand} from '../development'
import {text} from '../i18n'
import {artifactText,lineRange,validDocumentRange,type DocumentRange} from '../artifacts/content'
import {messageSource,messagePlainText,type MessageRole} from './message-text'

/** Data only: a fixed resource and its origin, never a component instance or current selection. */
interface ReferenceBase {
 schema:1
 id:string
 conversationId:string
 taskId:string
 contentId:string
 version:number
 title:string
 summary:string
 request?:string
}
export interface ArtifactReference extends ReferenceBase {kind?:'artifact';artifactId:string;anchor?:DevelopmentAnchor;range?:DocumentRange;codeRange?:DocumentRange;role?:never}
export interface MessageReference extends ReferenceBase {kind:'message';role:MessageRole;range:DocumentRange;artifactId?:never;anchor?:never;codeRange?:never}
export type ContextReference=ArtifactReference|MessageReference
export type ConversationIntent =
 | {kind:'view';reference:ContextReference}
 | {kind:'reference';reference:ContextReference;prompt?:string}
 | {kind:'submit';reference:ArtifactReference;command:DevelopmentCommand}

export function validReferences(value:unknown):value is ContextReference[]{
 return Array.isArray(value)&&value.length<=8&&new Set(value.map(item=>item?.id)).size===value.length&&value.every(item=>{
  if(!item||typeof item!=='object'||item.schema!==1||!Number.isSafeInteger(item.version)||item.version<1)return false
  if(!['id','conversationId','taskId','contentId','title','summary'].every(key=>typeof Reflect.get(item,key)==='string'&&Reflect.get(item,key).length>0&&Reflect.get(item,key).length<=(key==='summary'?600:key==='title'?120:240)))return false
  if(item.request!==undefined&&(typeof item.request!=='string'||item.request.length>1000))return false
  if(item.kind==='message')return ['user','assistant'].includes(item.role)&&validDocumentRange(item.range)&&item.range.end-item.range.start===item.summary.length&&item.artifactId===undefined&&item.anchor===undefined&&item.codeRange===undefined
  if(item.kind!==undefined&&item.kind!=='artifact'||typeof item.artifactId!=='string'||!item.artifactId||item.artifactId.length>240)return false
  return (item.anchor===undefined||isDevelopmentAnchor(item.anchor))&&(item.range===undefined||!item.anchor&&!item.codeRange&&validDocumentRange(item.range))&&(item.codeRange===undefined||!item.anchor&&!item.range&&validDocumentRange(item.codeRange))
 })
}
export function artifactReference(data:Snapshot,artifact:Artifact,anchor?:DevelopmentAnchor):ArtifactReference{
 return fixedArtifactReference(conversationScope(data,artifact.taskId),artifact,anchor)
}
export function fixedArtifactReference(conversationId:string,artifact:Artifact,anchor?:DevelopmentAnchor):ArtifactReference{
 const sourceTaskId=artifact.taskId
 const summary=anchor&&artifact.development?developmentValue(artifact.development,anchor.element):artifact.content
 return {schema:1,id:artifact.id+':'+(anchor?.element??'document'),conversationId,taskId:sourceTaskId,contentId:sourceTaskId+':artifact:'+artifact.id,artifactId:artifact.id,version:artifact.version,title:artifact.title.slice(0,120),summary:(summary.trim()||artifact.title).slice(0,600),...(anchor?{anchor}:{})}
}
export function documentReference(data:Snapshot,artifact:Artifact,range:DocumentRange):ArtifactReference{
 if(artifact.development||!validDocumentRange(range)||range.end>artifact.content.length)throw new Error(text('referenceInvalid'))
 const summary=artifact.content.slice(range.start,range.end)
 if(!summary.trim())throw new Error(text('referenceInvalid'))
 return {...artifactReference(data,artifact),id:artifact.id+':text:'+range.start+':'+range.end,summary,range:{...range}}
}
export function lineReference(data:Snapshot,artifact:Artifact,line:number):ArtifactReference{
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
export function referenceBadge(reference:ContextReference):string{return reference.kind==='message'?text('messagePassage')+' · '+text('attempt')+' '+reference.version:'v'+reference.version}
export function referenceLabel(reference:ContextReference):string{return reference.title+' · '+referenceBadge(reference)+(reference.kind==='message'?'':reference.anchor?' · '+anchorLabel(reference.anchor):reference.range?' · '+text('documentPassage'):reference.codeRange?' · '+text('codePassage'):'')}
export function messageReference(scope:string,task:Task,role:MessageRole,range:DocumentRange):MessageReference {
 if(role==='assistant'&&['queued','running'].includes(task.status))throw new Error(text('referenceInvalid'))
 const source=messagePlainText(messageSource(task,role)??'')
 const reference:MessageReference={schema:1,kind:'message',id:task.id+':message:'+role+':'+task.attempt+':'+range.start+':'+range.end,conversationId:scope,taskId:task.id,contentId:task.id+':message:'+role+':'+task.attempt,version:task.attempt,title:text(role==='user'?'userMessage':'assistantReply'),summary:source.slice(range.start,range.end),role,range:{...range}}
 if(!validReferences([reference]))throw new Error(text('referenceInvalid'))
 return reference
}
/** At submission, re-read the actual scope and resource. Draft validation is intentionally structural. */
export function resolveReferences(data:Snapshot,scope:string|undefined,references:ContextReference[]):Artifact[]{
 if(!validReferences(references))throw new Error(text('referenceInvalid'))
 const conversation=scope?conversationScope(data,scope):undefined
 const artifacts:Artifact[]=[]
 for(const reference of references){
  if(reference.kind==='message'){
   const task=data.tasks.find(task=>task.id===reference.taskId),source=task?messageSource(task,reference.role,reference.version):undefined
   if(source===undefined||reference.role==='assistant'&&['queued','running'].includes(taskAtAttempt(task!,reference.version)!.status)||reference.conversationId!==conversation||conversationScope(data,reference.taskId)!==conversation||reference.contentId!==reference.taskId+':message:'+reference.role+':'+reference.version||messagePlainText(source).slice(reference.range.start,reference.range.end)!==reference.summary)throw new Error(text('referenceUnavailable'))
   continue
  }
  const artifact=data.artifacts.find(item=>item.id===reference.artifactId)
  const source=data.tasks.find(item=>item.id===reference.taskId)
  if(!artifact||!source||(artifact.taskId!==source.id||reference.contentId!==source.id+':artifact:'+artifact.id)||artifact.version!==reference.version||reference.conversationId!==conversation||conversationScope(data,source.id)!==conversation||conversationScope(data,artifact.taskId)!==conversation||reference.anchor&&!artifact.development||reference.range&&(!!artifact.development||reference.range.end>artifact.content.length||artifact.content.slice(reference.range.start,reference.range.end)!==reference.summary))throw new Error(text('referenceUnavailable'))
  if(reference.codeRange&&(!artifact.development||reference.codeRange.end>artifactText(artifact).length||artifactText(artifact).slice(reference.codeRange.start,reference.codeRange.end)!==reference.summary))throw new Error(text('referenceUnavailable'))
  artifacts.push(artifact)
 }
 return artifacts
}
export function appendReference(references:ContextReference[],reference:ContextReference):ContextReference[]{
 const next=[...references.filter(item=>item.id!==reference.id),reference]
 if(!validReferences(next))throw new Error(text('referenceInvalid'))
 return next
}

export function cloneReference(reference:ContextReference):ContextReference {return reference.kind==='message'?{...reference,range:{...reference.range}}:{...reference,...(reference.anchor?{anchor:{...reference.anchor}}:{}),...(reference.range?{range:{...reference.range}}:{}),...(reference.codeRange?{codeRange:{...reference.codeRange}}:{})}}

/** Read-only source lists omit only resources that no longer pass submission validation. */
export function availableReferences(data:Snapshot,scope:string,references:ContextReference[]):ContextReference[]{return references.filter(reference=>{try{resolveReferences(data,scope,[reference]);return true}catch{return false}})}

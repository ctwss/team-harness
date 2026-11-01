import {taskAtAttempt} from './attempts'
import type {Artifact, Snapshot,Task} from '../model'
import {conversationScope} from '../collaboration'
import {anchorLabel,developmentValue,isDevelopmentAnchor,type DevelopmentAnchor,type DevelopmentCommand} from '../development'
import {text} from '../i18n'
import {artifactText,lineRange,validDocumentRange,type DocumentRange} from '../artifacts/content'
import {messageSource,messagePlainText,type MessageRole} from './message-text'
import {sameAttachment,validateReadyAttachments,type ChatAttachment} from '../attachments'
import {attachmentDetail,identifiedAttachmentSelection,type AttachmentOrigin,type AttachmentSelection} from './attachment-reader'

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
interface FileReferenceBase extends ReferenceBase {kind:'file';fileId:string;origin:AttachmentOrigin;file:ChatAttachment;artifactId?:never;anchor?:never;codeRange?:never;role?:never}
export interface FilePassageReference extends FileReferenceBase {range:DocumentRange;wholeFile?:never}
export interface WholeFileReference extends FileReferenceBase {wholeFile:true;range?:never}
export type FileReference=FilePassageReference|WholeFileReference
export type ContextReference=ArtifactReference|MessageReference|FileReference
export function isArtifactReference(reference:ContextReference):reference is ArtifactReference{return reference.kind===undefined||reference.kind==='artifact'}
export type ConversationIntent =
 | {kind:'view';reference:ContextReference;viewMode?:'preview'|'dashboard'|'settings'}
 | {kind:'reference';reference:ContextReference;prompt?:string}
 | {kind:'submit';reference:ArtifactReference;command:DevelopmentCommand}

/** JSON detaches Vue proxies as well as nested attachment metadata. */
function copyReferenceFile(file:ChatAttachment):ChatAttachment{return JSON.parse(JSON.stringify(file)) as ChatAttachment}

export function validReferences(value:unknown):value is ContextReference[]{
 return Array.isArray(value)&&value.length<=8&&new Set(value.map(item=>item?.id)).size===value.length&&value.every(item=>{
  if(!item||typeof item!=='object'||item.schema!==1||!Number.isSafeInteger(item.version)||item.version<1)return false
  if(!['id','conversationId','taskId','contentId','title','summary'].every(key=>typeof Reflect.get(item,key)==='string'&&Reflect.get(item,key).length>0&&Reflect.get(item,key).length<=(key==='summary'?600:key==='title'?120:240)))return false
  if(item.request!==undefined&&(typeof item.request!=='string'||item.request.length>1000))return false
  if(item.kind==='message')return ['user','assistant'].includes(item.role)&&validDocumentRange(item.range)&&item.range.end-item.range.start===item.summary.length&&item.artifactId===undefined&&item.anchor===undefined&&item.codeRange===undefined
  if(item.kind==='file'){
   if(typeof item.fileId!=='string'||!item.fileId||!['upload','reply'].includes(item.origin)||!item.file||item.file.id!==item.fileId||item.contentId!==item.id||item.artifactId!==undefined||item.anchor!==undefined||item.codeRange!==undefined||item.role!==undefined)return false
   if(item.wholeFile===true){if(item.range!==undefined||typeof item.file.name!=='string'||item.summary!==item.file.name.slice(0,120))return false}
   else if(item.wholeFile!==undefined||!validDocumentRange(item.range)||item.range.end-item.range.start!==item.summary.length)return false
   try{validateReadyAttachments([item.file]);return true}catch{return false}
  }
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
export function codeReference(data:Snapshot,artifact:Artifact,range:DocumentRange):ArtifactReference{
 const source=artifactText(artifact)
 if(!artifact.development||!validDocumentRange(range)||range.end>source.length||range.end-range.start>600||!source.slice(range.start,range.end).trim())throw new Error(text('referenceInvalid'))
 return {...artifactReference(data,artifact),id:artifact.id+':code:'+range.start+':'+range.end,summary:source.slice(range.start,range.end),codeRange:{...range}}
}
export function lineReference(data:Snapshot,artifact:Artifact,line:number):ArtifactReference{
 const range=lineRange(artifactText(artifact),line)
 if(!range)throw new Error(text('referenceInvalid'))
 if(!artifact.development)return documentReference(data,artifact,range)
 return codeReference(data,artifact,range)
}
/** Requests remain visible data; the single submission path materialises them in the user prompt. */
export function referencePrompt(prompt:string,references:readonly ContextReference[]):string{
 const requests=references.filter(ref=>ref.request?.trim()).map(ref=>referenceLabel(ref)+'\n'+ref.request!.trim())
 const value=requests.length?[prompt.trim(),text('referenceRequestPrompt'),...requests].filter(Boolean).join('\n\n'):prompt
 if(value.length>2000)throw new Error(text('restoreDraftLimit'))
 return value
}
export function referenceBadge(reference:ContextReference):string{return reference.kind==='message'?text('messagePassage')+' · '+text('attempt')+' '+reference.version:reference.kind==='file'?text(reference.wholeFile?'wholeFile':'filePassage')+' · '+text('attempt')+' '+reference.version:'v'+reference.version}
export function referenceLabel(reference:ContextReference):string{return reference.title+' · '+referenceBadge(reference)+(reference.kind==='message'||reference.kind==='file'?'':reference.anchor?' · '+anchorLabel(reference.anchor):reference.range?' · '+text('documentPassage'):reference.codeRange?' · '+text('codePassage'):'')}
export function fileReference(data:Snapshot,scope:string,selection:AttachmentSelection,range:DocumentRange,id:string,request=''):FilePassageReference{
 const identified=identifiedAttachmentSelection(data,scope,selection),detail=attachmentDetail(data,scope,identified),file=detail?.file
 if(!identified?.origin||!file?.excerpt||!validDocumentRange(range)||range.end>file.excerpt.length||!file.excerpt.slice(range.start,range.end).trim())throw new Error(text('referenceInvalid'))
 const reference:FilePassageReference={schema:1,kind:'file',id,conversationId:conversationScope(data,scope),taskId:identified.taskId,contentId:id,version:identified.attempt,title:file.name.slice(0,120),summary:file.excerpt.slice(range.start,range.end),fileId:file.id,origin:identified.origin,file:copyReferenceFile(file),range:{...range},request}
 if(!validReferences([reference]))throw new Error(text('referenceInvalid'))
 return reference
}
/** A whole-file reference retains the recorded identity without claiming an excerpt is the full file. */
export function wholeFileReference(data:Snapshot,scope:string,selection:AttachmentSelection,id:string):WholeFileReference{
 const identified=identifiedAttachmentSelection(data,scope,selection),file=attachmentDetail(data,scope,identified)?.file
 if(!identified?.origin||!file)throw new Error(text('referenceInvalid'))
 const title=file.name.slice(0,120)
 const reference:WholeFileReference={schema:1,kind:'file',wholeFile:true,id,conversationId:conversationScope(data,scope),taskId:identified.taskId,contentId:id,version:identified.attempt,title,summary:title,fileId:file.id,origin:identified.origin,file:copyReferenceFile(file)}
 if(!validReferences([reference]))throw new Error(text('referenceInvalid'))
 return reference
}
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
  if(reference.kind==='file'){
   const selected=attachmentDetail(data,scope??'',{taskId:reference.taskId,attempt:reference.version,fileId:reference.fileId,origin:reference.origin})
   if(!selected||reference.conversationId!==conversation||!sameAttachment(selected.file,reference.file)||!reference.wholeFile&&selected.file.excerpt?.slice(reference.range.start,reference.range.end)!==reference.summary)throw new Error(text('referenceUnavailable'))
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
 if(reference.kind==='file'&&reference.wholeFile){
  const previous=references.find(item=>item.kind==='file'&&item.wholeFile&&item.conversationId===reference.conversationId&&item.taskId===reference.taskId&&item.version===reference.version&&item.fileId===reference.fileId&&item.origin===reference.origin)
  if(previous?.kind==='file'&&previous.wholeFile){
   if(!sameAttachment(previous.file,reference.file))throw new Error(text('referenceUnavailable'))
   const retained=reference.request===undefined?previous:{...previous,request:reference.request}
   const next=[...references.filter(item=>item.id!==previous.id&&item.id!==reference.id),retained]
   if(!validReferences(next))throw new Error(text('referenceInvalid'))
   return next
  }
 }
 const next=[...references.filter(item=>item.id!==reference.id),reference]
 if(!validReferences(next))throw new Error(text('referenceInvalid'))
 return next
}

export function cloneReference(reference:ContextReference):ContextReference {
 if(reference.kind==='message')return {...reference,range:{...reference.range}}
 if(reference.kind==='file'){
  const file=copyReferenceFile(reference.file)
  return reference.wholeFile?{...reference,file}:{...reference,file,range:{...reference.range}}
 }
 return {...reference,...(reference.anchor?{anchor:{...reference.anchor}}:{}),...(reference.range?{range:{...reference.range}}:{}),...(reference.codeRange?{codeRange:{...reference.codeRange}}:{})}
}

/** Read-only source lists omit only resources that no longer pass submission validation. */
export function availableReferences(data:Snapshot,scope:string,references:ContextReference[]):ContextReference[]{return references.filter(reference=>{try{resolveReferences(data,scope,[reference]);return true}catch{return false}})}

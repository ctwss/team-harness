import {attachmentReaderKind,sameAttachment,type ChatAttachment} from '../attachments'
import type {Snapshot} from '../model'
import {text} from '../i18n'
import {attachmentDetail,identifiedAttachmentSelection,type AttachmentSelection} from './attachment-reader'
import {resolveReferences,validReferences,type ContextReference,type FilePassageReference} from './context'
import type {DocumentRange} from '../artifacts/content'

export interface FileAnnotationMark {id:string;number:number;range:DocumentRange}
export interface HtmlAnnotationAvailability {file:ChatAttachment;available:boolean}

/** Annotation is limited to the code actually displayed and its unique recorded source. */
export function fileAnnotationTarget(data:Snapshot,scope:string,selection:AttachmentSelection|undefined,file:ChatAttachment|undefined,allowHtml=false){
 const identified=identifiedAttachmentSelection(data,scope,selection),detail=attachmentDetail(data,scope,identified),kind=file&&attachmentReaderKind(file)
 if(!identified?.origin||!file?.excerpt||kind!=='code'&&!(allowHtml&&kind==='html')||!detail||!sameAttachment(file,detail.file))return
 return identified
}
export function fileAnnotationMarks(data:Snapshot,scope:string,selection:AttachmentSelection|undefined,file:ChatAttachment|undefined,references:readonly ContextReference[],allowHtml=false):FilePassageReference[]{
 const target=fileAnnotationTarget(data,scope,selection,file,allowHtml)
 if(!target||!file)return []
 return references.filter((reference):reference is FilePassageReference=>{
  if(reference.kind!=='file'||reference.wholeFile||reference.taskId!==target.taskId||reference.version!==target.attempt||reference.fileId!==target.fileId||reference.origin!==target.origin||!sameAttachment(reference.file,file))return false
  try{resolveReferences(data,scope,[reference]);return true}catch{return false}
 })
}
/** Editing a draft never overwrites a newer edit or a removed reference. */
export function editFileAnnotation(references:ContextReference[],id:string,expected:string,next:string|null):ContextReference[]{
 const reference=references.find(item=>item.id===id)
 if(reference?.kind!=='file'||reference.wholeFile||(reference.request??'')!==expected||next!==null&&next.length>1000)throw new Error(text('fileAnnotateUnavailable'))
 const result=next===null?references.filter(item=>item.id!==id):references.map(item=>item.id===id?{...item,request:next}:item)
 if(!validReferences(result))throw new Error(text('fileAnnotateUnavailable'))
 return result
}

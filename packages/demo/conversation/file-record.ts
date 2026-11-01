import type {Snapshot} from '../model'
import {sameAttachment,validateReadyAttachments,type ChatAttachment} from '../attachments'
import {attachmentDetail,identifiedAttachmentSelection,type AttachmentOrigin,type AttachmentSelection} from './attachment-reader'

/** Recorded file metadata prevents a reused ID from inheriting another file's state. */
export interface RecordedFileIdentity {taskId:string;attempt:number;fileId:string;origin:AttachmentOrigin;file:ChatAttachment}
const named=(value:unknown)=>typeof value==='string'&&!!value.trim()&&value.length<=240
export function validRecordedFileIdentity(value:unknown):value is RecordedFileIdentity{
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const item=value as Partial<RecordedFileIdentity>
 if(!named(item.taskId)||!named(item.fileId)||!Number.isSafeInteger(item.attempt)||Number(item.attempt)<1||!item.origin||!['upload','reply'].includes(item.origin)||!item.file||item.file.id!==item.fileId)return false
 try{validateReadyAttachments([item.file]);return true}catch{return false}
}
export function recordedFileKey(item:RecordedFileIdentity){return JSON.stringify([item.taskId,item.attempt,item.fileId,item.origin])}
export function recordedFileRecord<T extends RecordedFileIdentity>(data:Snapshot,scope:string,selection:AttachmentSelection|undefined,records:readonly T[]|undefined):T|undefined{
 const identified=identifiedAttachmentSelection(data,scope,selection),selected=attachmentDetail(data,scope,identified)
 if(!identified||!selected)return
 const matches=(records??[]).filter(record=>record.taskId===identified.taskId&&record.attempt===identified.attempt&&record.fileId===identified.fileId&&record.origin===identified.origin).filter(record=>{
  const resolved=attachmentDetail(data,scope,{...identified,origin:record.origin})
  return resolved&&sameAttachment(selected.file,resolved.file)&&sameAttachment(record.file,resolved.file)
 })
 return matches.length===1?matches[0]:undefined
}

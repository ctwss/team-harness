import type {Snapshot} from '../model'
import {sameAttachment,type ChatAttachment} from '../attachments'
import {attachmentDetail,identifiedAttachmentSelection,type AttachmentSelection} from './attachment-reader'

export interface ImageGalleryItem {key:string;file:ChatAttachment;selection:AttachmentSelection}
export interface ImageGallery {items:ImageGalleryItem[];current:string}
const key=(selection:AttachmentSelection)=>JSON.stringify([selection.taskId,selection.attempt,selection.origin,selection.fileId])
/** Only the explicitly attached image group from one recorded user turn can be traversed. */
export function attachedImageGallery(data:Snapshot,scope:string,selection:AttachmentSelection|undefined,displayed?:ChatAttachment):ImageGallery|undefined{
 const current=identifiedAttachmentSelection(data,scope,selection)
 if(current?.origin!=='upload'||!displayed||!displayed.type.startsWith('image/'))return
 const detail=attachmentDetail(data,scope,current)
 if(!detail||!sameAttachment(detail.file,displayed))return
 const items=(detail.task.attachments??[]).flatMap(file=>{
  if(!file.type.startsWith('image/'))return []
  const target={...current,fileId:file.id},resolved=attachmentDetail(data,scope,target)
  return resolved&&sameAttachment(resolved.file,file)?[{key:key(target),file,selection:target}]:[]
 })
 const active=key(current)
 return items.length>1&&items.some(item=>item.key===active)?{items,current:active}:undefined
}

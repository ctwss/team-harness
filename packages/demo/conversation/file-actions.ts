import {attachmentReaderKind,attachmentReady,isChatTextFile,type ChatAttachment} from '../attachments'
import type {Snapshot} from '../model'
import {attachmentDetail,type AttachmentSelection} from './attachment-reader'
import {conversationKey} from './queries'

/** Copies only the locally recorded content; a summary is labelled as such. */
export function attachmentCopyContent(file:ChatAttachment){
 if(!attachmentReady(file)||file.excerpt===undefined||!file.type.startsWith('text/')&&!isChatTextFile(file.name))return
 if(!['markdown','code','html','latex'].includes(attachmentReaderKind(file)))return
 return {content:file.excerpt,label:file.reconstructedText?'fileCopyContent' as const:'fileCopyExcerpt' as const}
}

/** Revalidate the exact source before navigating away from the reader. */
export function attachmentLocateRequest(data:Snapshot,scope:string,selection:AttachmentSelection|undefined){
 if(!selection||!attachmentDetail(data,scope,selection))return
 return {scope:conversationKey(data,scope),turnId:selection.taskId,attempt:selection.attempt,...(selection.origin?{role:selection.origin==='upload'?'user' as const:'assistant' as const}:{})}
}

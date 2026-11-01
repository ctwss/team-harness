import {sameAttachment,type ChatAttachment} from '../attachments'
import type {Task} from '../model'
import {taskAttachmentDetail} from './attachment-reader'

function answerReadOnly(task:Task,eventId:string|undefined):boolean {
 return task.contentStream.items.some(event=>event.id===eventId&&event.type==='answer'&&event.readOnly===true)
}
export function canActOnAnswer(task:Task,eventId:string|undefined,latest:boolean):boolean {
 return !!eventId&&latest&&!['failed','cancelled'].includes(task.status)&&!answerReadOnly(task,eventId)
}
export function canQuoteAnswerFile(task:Task,eventId:string|undefined,file:ChatAttachment):boolean {
 const detail=taskAttachmentDetail(task,{taskId:task.id,attempt:task.attempt,fileId:file.id,origin:'reply'})
 return !!detail&&sameAttachment(detail.file,file)&&!answerReadOnly(task,eventId)
}

import type {Snapshot,Task} from '../model'
import {conversationTasks} from './ancestry'
import {taskAtAttempt} from './attempts'
import {contentFiles} from './content-stream'
import {attachmentReady,sameAttachment,type ChatAttachment} from '../attachments'
import {answerFiles} from './answer-text'

/** A reader is fixed to its recorded conversation, turn, attempt and attachment. */
export type AttachmentOrigin='upload'|'reply'
export interface AttachmentSelection {taskId:string;attempt:number;fileId:string;origin?:AttachmentOrigin}
export type AttachmentSource=Omit<AttachmentSelection,'fileId'>
/** Resolve against an already scoped task when traversing a conversation's file list. */
export function taskAttachmentDetail(source:Task|undefined,selection:AttachmentSelection|undefined){
 if(!selection||source?.id!==selection.taskId||!Number.isSafeInteger(selection.attempt)||selection.attempt<1||selection.origin!==undefined&&!['upload','reply'].includes(selection.origin))return
 const task=source&&taskAtAttempt(source,selection.attempt)
 if(!task)return
 const uploads=task.attachments??[],replies=[...contentFiles(task.contentStream),...answerFiles(task.answer.contents)]
 const files=selection.origin==='upload'?uploads:selection.origin==='reply'?replies:[...uploads,...replies]
 const matches=files.filter(file=>file.id===selection.fileId)
 if(!matches.length||matches.some(file=>!attachmentReady(file)||!sameAttachment(file,matches[0])))return
 return {task,file:matches[0]}
}
export function attachmentDetail(data:Snapshot,scope:string,selection:AttachmentSelection|undefined){
 if(!selection)return
 return taskAttachmentDetail(conversationTasks(data,scope).find(task=>task.id===selection.taskId),selection)
}

/** File-level actions require an unambiguous upload or reply identity. */
export function identifiedAttachmentSelection(data:Snapshot,scope:string,selection:AttachmentSelection|undefined):AttachmentSelection|undefined{
 const selected=attachmentDetail(data,scope,selection)
 if(!selection||!selected)return
 if(selection.origin)return selection
 const origins=(['upload','reply'] as const).filter(origin=>{const detail=attachmentDetail(data,scope,{...selection,origin});return !!detail&&sameAttachment(selected.file,detail.file)})
 return origins.length===1?{...selection,origin:origins[0]}:undefined
}

/** Resolve ambiguous legacy IDs only when the recorded fields identify one source. */
export function resolveAttachmentSelection(data:Snapshot,scope:string,source:AttachmentSource,file:ChatAttachment):AttachmentSelection|undefined{
 const selection={...source,fileId:file.id},detail=attachmentDetail(data,scope,selection)
 if(detail&&sameAttachment(detail.file,file))return selection
 if(source.origin)return
 const task=conversationTasks(data,scope).find(item=>item.id===source.taskId),attempt=task&&taskAtAttempt(task,source.attempt)
 if(!attempt)return
 const origins:AttachmentOrigin[]=[]
 if((attempt.attachments??[]).some(item=>sameAttachment(item,file)))origins.push('upload')
 if([...contentFiles(attempt.contentStream),...answerFiles(attempt.answer.contents)].some(item=>sameAttachment(item,file)))origins.push('reply')
 if(origins.length!==1)return
 const identified={...selection,origin:origins[0]},resolved=attachmentDetail(data,scope,identified)
 return resolved&&sameAttachment(resolved.file,file)?identified:undefined
}

/** The merged upload list has no turn identity; use a task only when the match is unique. */
export function uploadedAttachmentSelection(data:Snapshot,scope:string,file:ChatAttachment):AttachmentSelection|undefined{
 const tasks=conversationTasks(data,scope).filter(task=>task.attachments?.some(item=>sameAttachment(item,file)))
 if(tasks.length!==1)return
 const selection:AttachmentSelection={taskId:tasks[0].id,attempt:tasks[0].attempt,fileId:file.id,origin:'upload'}
 const detail=attachmentDetail(data,scope,selection)
 return detail&&sameAttachment(detail.file,file)?selection:undefined
}

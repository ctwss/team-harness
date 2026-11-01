import type {Snapshot} from '../model'
import {sameAttachment} from '../attachments'
import {conversationTasks} from './ancestry'
import {attachmentDetail,identifiedAttachmentSelection,type AttachmentSelection} from './attachment-reader'

/** A reader can act only on one unambiguously recorded answer skill. */
export function answerSkillReader(data:Snapshot,scope:string,selection?:AttachmentSelection){
 const identified=identifiedAttachmentSelection(data,scope,selection)
 if(identified?.origin!=='reply')return
 const detail=attachmentDetail(data,scope,identified)
 if(!detail)return
 const blocks=(detail.task.answer.contents?.blocks??[]).filter(block=>block.type==='skill'&&sameAttachment(block.skill.file,detail.file))
 if(blocks.length!==1||blocks[0].type!=='skill')return
 const tasks=conversationTasks(data,scope),current=tasks.find(task=>task.id===identified.taskId)
 const events=detail.task.contentStream?.items.filter(item=>item.type==='answer')??[]
 const event=events.length===1?events[0]:undefined
 const actionEventId=current?.id===tasks.at(-1)?.id&&current?.attempt===identified.attempt&&!['failed','cancelled'].includes(current.status)&&event?.type==='answer'&&!event.readOnly?event.id:undefined
 return {task:detail.task,blockId:blocks[0].id,skill:blocks[0].skill,actionEventId}
}

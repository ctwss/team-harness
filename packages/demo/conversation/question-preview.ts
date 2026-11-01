import type {Snapshot} from '../model'
import {taskAtAttempt} from './attempts'
import {conversationTasks} from './queries'
import type {ToolSelection} from './tool-detail'

/** The document belongs to the recorded question and its original attempt. */
export function questionPreview(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 if(!selection)return
 const source=conversationTasks(data,scope).find(task=>task.id===selection.taskId)
 const task=source&&taskAtAttempt(source,selection.attempt??source.attempt)
 if(!task)return
 const event=task.contentStream?.items.find(item=>item.type==='question'&&item.question.id===selection.itemId)
 const question=event?.type==='question'?event.question:task.question?.id===selection.itemId?task.question:undefined
 return question?.preview?{task,question,preview:question.preview}:undefined
}

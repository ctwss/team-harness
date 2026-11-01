import type {Snapshot} from '../model'
import {taskAtAttempt} from './attempts'
import {conversationTasks} from './queries'
import type {ToolSelection} from './tool-detail'

/** Resolve a link against its exact conversation, turn, attempt and block. */
export function answerLinkDetail(data:Snapshot,scope:string,selection?:ToolSelection){
 if(!selection)return undefined
 const current=conversationTasks(data,scope).find(task=>task.id===selection.taskId)
 const task=current&&taskAtAttempt(current,selection.attempt??current.attempt)
 const block=task?.answer.contents?.blocks.find(item=>item.id===selection.itemId)
 return task&&block?.type==='link'?{task,blockId:block.id,link:block.link}:undefined
}

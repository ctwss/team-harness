import type {Snapshot} from '../model'
import {conversationTasks} from './queries'
import {taskAtAttempt} from './attempts'
import type {ToolSelection} from './tool-detail'
import {answerSearchSources} from './search-sources'

/** A reader remains bound to the precise answer and attempt that opened it. */
export function searchSourcesDetail(data:Snapshot,scope:string,selection?:ToolSelection){
 if(!selection)return undefined
 const current=conversationTasks(data,scope).find(task=>task.id===selection.taskId)
 const task=current&&taskAtAttempt(current,selection.attempt??current.attempt)
 const source=task&&answerSearchSources(task)
 return task&&source?.eventId===selection.itemId?{task,...source}:undefined
}

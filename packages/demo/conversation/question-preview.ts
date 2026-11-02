import type {Snapshot} from '../model'
import {taskAtAttempt} from './attempts'
import {conversationTasks} from './queries'
import type {ToolSelection} from './tool-detail'
import {questionProjectWorkspace} from './question'

/** Extract a first Markdown heading and section for the compact document card. */
export function questionPreviewSummary(excerpt:string):{heading?:string;body:string} {
 const match=excerpt.match(/^#{1,6}[ \t]+([^\n]+)\n+([\s\S]*)$/)
 if(!match)return {body:excerpt}
 const next=match[2].search(/^#{1,6}[ \t]+/m)
 return {heading:match[1].trim(),body:(next<0?match[2]:match[2].slice(0,next)).trimEnd()}
}

/** The document belongs to the recorded question and its original attempt. */
export function questionPreview(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 if(!selection)return
 const source=conversationTasks(data,scope).find(task=>task.id===selection.taskId)
 const task=source&&taskAtAttempt(source,selection.attempt??source.attempt)
 if(!task)return
 const event=task.contentStream?.items.find(item=>item.type==='question'&&item.question.id===selection.itemId)
 const question=event?.type==='question'?event.question:undefined
 return question?.preview?{task,question,preview:question.preview,workspace:questionProjectWorkspace(question.preview)}:undefined
}

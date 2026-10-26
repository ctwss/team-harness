import {markdownDocument,type MarkdownNode} from '../markdown'
import type {Task} from '../model'
import {taskAtAttempt} from './attempts'

export type MessageRole='user'|'assistant'
export const normalizeMessageText=(value:string)=>value.replace(/\s+/gu,' ').trim()
const blockTags=new Set(['p','blockquote','pre','ol','ul','li','table','tr','td','br','hr','h1','h2','h3','h4','h5','h6'])
export function messagePlainText(source:string):string {
 const visit=(node:MarkdownNode):string=>{
  const body=node.text??node.children.map(visit).join('')
  return blockTags.has(node.tag)?' '+body+' ':body
 }
 return normalizeMessageText(markdownDocument(source,true).map(visit).join(' '))
}
export function messageSource(task:Task,role:MessageRole,attempt=task.attempt):string|undefined {
 const source=taskAtAttempt(task,attempt)
 if(!source)return
 if(role==='user')return source.prompt
 return source.answerContents?.blocks.map(block=>block.type==='attachment'?block.attachment.name:block.value).join('\n\n')??source.answer??''
}

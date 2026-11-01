import type {AnswerBlock,AnswerContents,Task} from '../model'
import {text} from '../i18n'

/** Search, copy and historical summaries use the same recorded block text. */
export function answerBlockText(block:AnswerBlock):string {
 return block.type==='attachment'?block.attachment.name:block.type==='link'?block.link.title:block.type==='skill'?block.skill.name:block.value
}

export function answerFiles(contents?:AnswerContents){return contents?.blocks.flatMap(block=>block.type==='attachment'?[block.attachment]:block.type==='skill'?[block.skill.file]:[])??[]}

/** Source errors affect the displayed answer, never the saved event or its raw content. */
export function recordedAnswerView(task:Pick<Task,'answer'|'contentStream'>){
 const event=task.contentStream?.items.find(item=>item.type==='answer')
 const fallback=task.answer.text
 const contents=task.answer.contents?.blocks.length?task.answer.contents:undefined
 if(event?.type==='answer'&&event.errorType==='quota_limit')return {text:text('answerQuotaLimit'),contents:undefined}
 if(!contents&&event?.type==='answer'&&event.errorType==='common_error'&&/^(?:\[internal\]\s*)?internal server error[.!]?$/i.test(fallback.trim()))return {text:text('answerInternalRetry'),contents:undefined}
 return {text:contents?contents.blocks.map(answerBlockText).join('\n\n'):fallback,contents}
}

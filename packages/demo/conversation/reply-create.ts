import type {Task} from '../model'
import {text} from '../i18n'

export type ReplyCreateKind='slides'|'website'

/** The create menu belongs to the latest completed discussion reply. */
export function replyCreateVisible(task:Task,isLatest:boolean,hasFinalMessage:boolean,hasLaterHumanMessage=false):boolean {
 const answer=task.contentStream?.items.find(item=>item.type==='answer')
 return isLatest&&!hasLaterHumanMessage&&(task.mode===undefined||task.mode==='auto'||task.mode==='chat')&&task.chatOnly===true&&['succeeded','approved'].includes(task.status)&&hasFinalMessage&&!(answer?.type==='answer'&&(answer.readOnly||answer.errorType))
}
export function replyCreatePrompt(kind:ReplyCreateKind):string {
 return text(kind==='slides'?'replyCreateSlidesPrompt':'replyCreateWebsitePrompt')
}
export function websiteSuggestionVisible(task:Task,isLatest:boolean,hasFinalMessage:boolean,hasLaterHumanMessage=false):boolean {
 const answer=task.contentStream?.items.find(item=>item.type==='answer')
 return isLatest&&hasFinalMessage&&!hasLaterHumanMessage&&answer?.type==='answer'&&answer.isBuildWebsiteSuggestion===true&&!answer.readOnly
}

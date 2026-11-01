import {resolveBranch} from '../conversation/branch'
import {referenceBadge} from '../conversation/context'
import {questionResponseText} from '../conversation/question'
import type {Snapshot,Task} from '../model'
import {text} from '../i18n'
import {developmentAnswer} from '../development'
import {conversationTasks} from '../conversation/queries'
import {attachmentHref,referenceHref} from '../conversation/markdown-resources'

const label=(value:string)=>value.replace(/\\/g,'\\\\').replace(/([\[\]])/g,'\\$1').replace(/[\r\n]+/g,' ')
export function mockReferenceContext(task:Task):string {
 const references=(task.references??[]).map(ref=>'- ['+label(ref.title)+' · '+referenceBadge(ref)+']('+referenceHref(ref)+')：'+ref.summary).join('\n')
 return references?'\n\n'+text('referenceContext')+'\n\n'+references:''
}

/** Deterministic demo response, produced by the same task scheduler as its artifact. */
export function mockAnswer(data:Snapshot,task:Task):string {
 if(task.development)return developmentAnswer(task.development)
 const chatOnly=task.chatOnly??(!task.artifactId&&!task.output&&!task.development)
 const context=(task.attachments??[]).map(file=>'- '+(file.type.startsWith('image/')?'!':'')+'['+label(file.name)+']('+attachmentHref(file)+')'+(file.excerpt?'：'+file.excerpt.trim().slice(0,160):'')).join('\n')
 const lead=conversationTasks(data,task.id).length>1?text('chatContinueReply'):text('chatFirstReply')
 const answered=task.contentStream.items.filter(item=>item.type==='question'&&item.question.response).at(-1)
 const question=answered?.type==='question'?answered.question:undefined
 const answer=question?.response?'\n\n'+text('questionAnswered')+'：'+questionResponseText(question):''
 const inherited=task.branch?resolveBranch(data,task.branch):undefined
 const branchContext=task.branch&&inherited?'\n\n'+text('branchReply').replace('{title}',task.branch.title).replace('{count}',String(inherited.length)).replace('{goal}',inherited[0].prompt):''
 const contextBlock=branchContext+answer+(context?'\n\n**'+text('chatContextHeading')+'**\n\n'+context:'')
 if(chatOnly)return text('chatQuickReply')+'\n\n'+task.prompt+contextBlock+mockReferenceContext(task)
 const delivered=['succeeded','approved'].includes(task.status)&&!!task.artifactId&&data.artifacts.some(item=>item.id===task.artifactId&&item.taskId===task.id)
 const delivery=delivered&&(task.output||task.development)?'\n\n**'+text('chatDeliveryHeading')+'**\n\n'+text('chatDeliveryReply'):''
 return '**'+lead+'**\n\n'+task.prompt+contextBlock+delivery
}
export function streamedAnswer(data:Snapshot,task:Task,now:number):string {
 const full=mockAnswer(data,task),elapsed=now-(task.executionStartedAt??task.started)
 return full.slice(0,Math.floor(full.length*Math.max(0,Math.min(1,(elapsed-600)/7000))))
}

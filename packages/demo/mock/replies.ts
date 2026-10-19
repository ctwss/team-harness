import type {Snapshot,Task} from '../model'
import {text} from '../i18n'
import {developmentAnswer} from '../development'
import {conversationTasks} from '../conversation/queries'

/** Deterministic demo response, produced by the same task scheduler as its artifact. */
export function mockAnswer(data:Snapshot,task:Task):string {
 if(task.development)return developmentAnswer(task.development)
 const chatOnly=task.chatOnly??(!task.artifactId&&!task.output&&!task.development)
 if(chatOnly){const references=(task.references??[]).map(ref=>'- '+ref.title+' · v'+ref.version+'：'+ref.summary).join('\n');return text('chatQuickReply')+'\n\n'+task.prompt+(references?'\n\n'+text('referenceContext')+'\n\n'+references:'')}
 const context=(task.attachments??[]).map(file=>'- '+file.name+(file.excerpt?'：'+file.excerpt.trim().slice(0,160):'')).join('\n')
 const lead=conversationTasks(data,task.id).length>1?text('chatContinueReply'):text('chatFirstReply')
 const contextBlock=context?'\n\n**'+text('chatContextHeading')+'**\n\n'+context:''
 const delivered=['succeeded','approved'].includes(task.status)&&!!task.artifactId&&data.artifacts.some(item=>item.id===task.artifactId&&item.taskId===task.id)
 const delivery=delivered&&(task.output||task.development)?'\n\n**'+text('chatDeliveryHeading')+'**\n\n'+text('chatDeliveryReply'):''
 return '**'+lead+'**\n\n'+task.prompt+contextBlock+delivery
}
export function answerFor(data:Snapshot,task:Task):string {return task.answer??(['succeeded','approved'].includes(task.status)?mockAnswer(data,task):'')}
export function streamedAnswer(data:Snapshot,task:Task,now:number):string {
 const full=mockAnswer(data,task),elapsed=now-task.started
 return full.slice(0,Math.floor(full.length*Math.max(0,Math.min(1,(elapsed-600)/7000))))
}

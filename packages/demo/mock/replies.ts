import type {Snapshot,Task} from '../model'
import {text} from '../i18n'
import {developmentAnswer} from '../development'
import {conversationTasks} from '../conversation/queries'

/** Deterministic demo response, produced by the same task scheduler as its artifact. */
export function mockAnswer(data:Snapshot,task:Task):string {
 if(task.development)return developmentAnswer(task.development)
 if(task.chatOnly){const references=(task.references??[]).map(ref=>'- '+ref.title+' · v'+ref.version+'：'+ref.summary).join('\n');return text('chatQuickReply')+'\n\n'+task.prompt+(references?'\n\n'+text('referenceContext')+'\n\n'+references:'')}
 const context=(task.attachments??[]).map(file=>'- '+file.name+(file.excerpt?'：'+file.excerpt.trim().slice(0,160):'')).join('\n')
 return (conversationTasks(data,task.id).length>1?text('chatContinueReply'):text('chatFirstReply'))+'\n\n'+task.prompt+(context?'\n\n'+context:'')
}
export function answerFor(data:Snapshot,task:Task):string {return task.answer??(['succeeded','approved'].includes(task.status)?mockAnswer(data,task):'')}
export function streamedAnswer(data:Snapshot,task:Task,now:number):string {
 const full=mockAnswer(data,task),elapsed=now-task.started
 return full.slice(0,Math.floor(full.length*Math.max(0,Math.min(1,(elapsed-600)/7000))))
}

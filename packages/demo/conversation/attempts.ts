import type {Task} from '../model'

export type TaskAttempt=Pick<Task,'attempt'|'status'|'started'|'step'|'answer'|'answerDeliveryKind'|'answerContents'|'workTrace'|'artifactId'|'question'|'executionStartedAt'|'events'>
const fields=['attempt','status','started','step','answer','answerDeliveryKind','answerContents','workTrace','artifactId','question','executionStartedAt','events'] as const

export function archiveAttempt(task:Task):TaskAttempt {
 return structuredClone(Object.fromEntries(fields.filter(key=>task[key]!==undefined).map(key=>[key,task[key]]))) as TaskAttempt
}
export function validAttemptHistory(task:Task):boolean {
 const history=task.attemptHistory
 return history===undefined||Array.isArray(history)&&new Set(history.map(item=>item?.attempt)).size===history.length&&history.every(item=>item&&Object.keys(item).every(key=>fields.some(field=>field===key))&&Number.isSafeInteger(item.attempt)&&item.attempt>0&&item.attempt<task.attempt&&['failed','cancelled','succeeded','approved'].includes(item.status)&&Number.isFinite(item.started)&&Number.isFinite(item.step))
}
/** A historical attempt has its original answer and trace, with the turn's stable identity. */
export function taskAtAttempt(task:Task,attempt:number):Task|undefined {
 if(task.attempt===attempt)return task
 const saved=task.attemptHistory?.find(item=>item.attempt===attempt)
 if(!saved)return
 return {...task,answer:undefined,answerContents:undefined,answerDeliveryKind:undefined,workTrace:undefined,artifactId:undefined,question:undefined,executionStartedAt:undefined,events:undefined,...saved,attemptHistory:undefined}
}

export function attemptViews(task:Task){return (task.attemptHistory??[]).map(attempt=>({attempt:attempt.attempt,status:attempt.status,artifactId:attempt.artifactId,files:attempt.answerContents?.blocks.flatMap(block=>block.type==='attachment'?[block.attachment]:[])??[],answer:attempt.answerContents?.blocks.map(block=>block.type==='attachment'?block.attachment.name:block.value).join('\n\n')??attempt.answer??'',trace:attempt.workTrace?.groups.flatMap(group=>group.items.map(item=>({id:item.id,title:item.type==='chat'?group.title:item.title,status:item.type==='tool'?item.status:undefined,output:item.type==='chat'?item.text:item.output?item.output.kind==='file'?item.output.content:item.output.kind==='terminal'?item.output.command+'\n'+item.output.output:item.output.summary:''})))??[]}))}

import type {Task,WorkTraceItem} from '../model'
import {text,type Word} from '../i18n'
import {contentFiles,contentWorkGroups,jobStatusWord} from './content-stream'
import {toolLabel} from './tool-label'
import {mediaGenerationStatus,mediaGenerationTitle} from './media-generation'
import {imageGenerationCounts} from './image-generation'
import {validResponseFeedback} from './response-feedback'
import {validResponseSurvey} from './response-survey'
import {projectIntegrationTitle,projectIntegrationDescription} from './project-integration'
import {answerSearchSources} from './search-sources'
import {answerFiles,recordedAnswerView} from './answer-text'
import type {CreditNotice} from './credit-notice'

export type TaskAttempt=Pick<Task,'attempt'|'status'|'started'|'step'|'answer'|'answerDeliveryKind'|'answerContents'|'workTrace'|'contentStream'|'artifactId'|'question'|'questionBeforeWork'|'questionAfterItemId'|'executionStartedAt'|'events'|'reaction'|'responseFeedback'|'responseSurvey'>
const fields=['attempt','status','started','step','answer','answerDeliveryKind','answerContents','workTrace','contentStream','artifactId','question','questionBeforeWork','questionAfterItemId','executionStartedAt','events','reaction','responseFeedback','responseSurvey'] as const

export function archiveAttempt(task:Task):TaskAttempt {
 return structuredClone(Object.fromEntries(fields.filter(key=>task[key]!==undefined).map(key=>[key,task[key]]))) as TaskAttempt
}
/** The user message keeps its original place when the execution is retried. */
export function taskPromptStarted(task:Task):number {
 const first=task.attemptHistory?.reduce<TaskAttempt|undefined>((earliest,item)=>!earliest||item.attempt<earliest.attempt?item:earliest,undefined)
 return first?.started??task.started
}
export function validAttemptHistory(task:Task):boolean {
 const history=task.attemptHistory
 return history===undefined||Array.isArray(history)&&new Set(history.map(item=>item?.attempt)).size===history.length&&history.every(item=>item&&Object.keys(item).every(key=>fields.some(field=>field===key))&&Number.isSafeInteger(item.attempt)&&item.attempt>0&&item.attempt<task.attempt&&['failed','cancelled','succeeded','approved'].includes(item.status)&&Number.isFinite(item.started)&&Number.isFinite(item.step)&&(item.reaction===undefined||item.reaction==='up'||item.reaction==='down')&&(item.responseFeedback===undefined||validResponseFeedback(item.responseFeedback,item.attempt,item.reaction))&&(item.responseSurvey===undefined||validResponseSurvey(item.responseSurvey,item.attempt)))
}
/** A historical attempt has its original answer and trace, with the turn's stable identity. */
export function taskAtAttempt(task:Task,attempt:number):Task|undefined {
 if(task.attempt===attempt)return task
 const saved=task.attemptHistory?.find(item=>item.attempt===attempt)
 if(!saved)return
 return {...task,answer:undefined,answerContents:undefined,answerDeliveryKind:undefined,workTrace:undefined,contentStream:undefined,artifactId:undefined,question:undefined,questionBeforeWork:undefined,questionAfterItemId:undefined,executionStartedAt:undefined,events:undefined,reaction:undefined,responseFeedback:undefined,responseSurvey:undefined,...saved,attemptHistory:undefined}
}

function attemptTrace(item:WorkTraceItem,groupTitle:string):{id:string;title:string;status:Word|undefined;output:string;creditNotice?:CreditNotice} {
 if(item.type==='chat')return {id:item.id,title:groupTitle,status:undefined,output:item.text,creditNotice:item.creditNotice}
 if(item.type==='status-update')return {id:item.id,title:text('status'),status:undefined,output:item.description}
 if(item.type==='card')return {id:item.id,title:item.action??item.title,status:undefined,output:[...(item.action?[item.title]:[]),item.summary,...item.items??[]].join('\n')}
 if(item.type==='job')return {id:item.id,title:item.title,status:jobStatusWord(item.status),output:item.detail}
 if(item.type==='job-group')return {id:item.id,title:item.title,status:undefined,output:item.jobs.map(job=>job.title+' · '+job.detail).join('\n')}
 if(item.type==='wide-research')return {id:item.id,title:item.title,status:undefined,output:item.tasks.map(task=>task.title).join('\n')}
 if(item.type==='connector-inspection')return {id:item.id,title:text('inspectionConnector'),status:undefined,output:item.connectors.map(connector=>connector.name).join('\n')}
 if(item.type==='resource-access')return {id:item.id,title:item.brief,status:undefined,output:item.resources.map(resource=>resource.title).join('\n')}
 if(item.type==='media-generation')return {id:item.id,title:mediaGenerationTitle(item),status:undefined,output:mediaGenerationStatus(item)}
 if(item.type==='image-generation'){const count=imageGenerationCounts(item);return {id:item.id,title:text('imageGenerationTitle'),status:undefined,output:count.completed+' / '+count.total}}
 if(item.type==='email-drafts')return {id:item.id,title:'本地模拟邮件草稿',status:undefined,output:item.drafts.map(draft=>draft.subject).join('\n')}
 if(item.type==='calendar-cards')return {id:item.id,title:'本地模拟日程',status:undefined,output:item.cards.map(card=>card.fields.title).join('\n')}
 if(item.type==='feature-plan')return {id:item.id,title:item.title,status:undefined,output:item.features.map(feature=>feature.text).join('\n')}
 if(item.type==='project-integration')return {id:item.id,title:projectIntegrationTitle(item),status:undefined,output:projectIntegrationDescription(item)}
 if(item.type==='shopify-delete')return {id:item.id,title:item.title,status:undefined,output:item.details.join('\n')}
 if(item.type==='browser-choice')return {id:item.id,title:text('browserChoiceTitle'),status:undefined,output:item.message??item.clients.map(client=>client.name).join('\n')}
 if(item.type==='quality-advice')return {id:item.id,title:text('qualityTitle'),status:undefined,output:item.status}
 if(item.type==='social-search')return {id:item.id,title:item.query,status:item.status,output:item.results.map(result=>result.name).join('\n')}
 if(item.type==='social-post')return {id:item.id,title:item.username,status:undefined,output:item.caption}
 if(item.type==='marketing')return {id:item.id,title:item.name??item.action,status:item.status,output:item.results.map(result=>result.name).join('\n')}
 if(item.type==='job-summary')return {id:item.id,title:item.agent,status:undefined,output:item.content}
 if(item.summaryOnly)return {id:item.id,title:item.title,status:item.status,output:item.observedActions?.map(action=>action.title+(action.file?' · '+action.file.name+' +'+action.file.added:'')).join('\n')??''}
 const output=item.output
 if(output?.kind==='slides')return {id:item.id,title:item.title,status:item.status,output:output.pages.map(page=>page.title).join('\n')}
 if(output?.kind==='plan')return {id:item.id,title:output.title,status:item.status,output:output.content}
 if(output?.kind==='schedule')return {id:item.id,title:output.name,status:item.status,output:output.detail}
 if(output?.kind==='automation')return {id:item.id,title:output.title,status:item.status,output:output.snapshot?.description??''}
 if(output?.kind==='addon')return {id:item.id,title:output.title,status:item.status,output:output.error??output.resource?.content??''}
 return {id:item.id,title:toolLabel(item),status:item.status,output:!output?'':output.kind==='file'?output.content:output.kind==='terminal'?output.command+'\n'+output.output:output.kind==='integration'?output.results.map(result=>result.kind==='mail'?result.subject:result.title).join('\n'):output.summary}
}
export function attemptViews(task:Task){return (task.attemptHistory??[]).map(attempt=>{const answer=recordedAnswerView(attempt,attempt.answer??'');return {attempt:attempt.attempt,status:attempt.status,artifactId:attempt.artifactId,searchSources:answerSearchSources(taskAtAttempt(task,attempt.attempt)!),files:[...new Map([...contentFiles(attempt.contentStream),...answerFiles(answer.contents)].map(file=>[file.id,file])).values()],answer:answer.text,answerCreditNotice:attempt.contentStream?.items.find(item=>item.type==='answer')?.creditNotice,trace:(attempt.contentStream?contentWorkGroups(attempt.contentStream):attempt.workTrace?.groups??[]).flatMap(group=>group.items.map(item=>attemptTrace(item,group.title)))}})}

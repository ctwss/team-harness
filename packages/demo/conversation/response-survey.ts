import type {Snapshot,Task} from '../model'
import {conversationScopes,conversationMessages,latestTask,messageAuthor} from '../collaboration'
import {projectTurnDelivery,taskCompletedAt} from './delivery'
import type {Word} from '../i18n'

export const surveyIssues=['bug','loop','missing','simple','ugly','incorrect','instructions','context','cost','inappropriate','other'] as const
export type SurveyIssue=typeof surveyIssues[number]
export type SurveyScore=1|2|3|4|5
export interface ResponseSurvey {attempt:number;status:'offered'|'rated'|'submitted'|'skipped';score?:SurveyScore;issue?:SurveyIssue;comment?:string;allowCollectInfo:boolean;readOnly?:boolean}
export type SurveyCommand={kind:'rate';score:SurveyScore}|{kind:'submit';issue?:SurveyIssue;comment:string;allowCollectInfo:boolean}|{kind:'skip'}
export const surveyIssueLabels:Record<SurveyIssue,Word>={bug:'surveyBug',loop:'surveyLoop',missing:'surveyMissing',simple:'surveySimple',ugly:'surveyUgly',incorrect:'responseIncorrect',instructions:'responseInstructions',context:'surveyContext',cost:'responseCost',inappropriate:'surveyInappropriate',other:'responseOther'}
export function validResponseSurvey(value:unknown,attempt:number):value is ResponseSurvey {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const survey=value as Partial<ResponseSurvey>,scored=[1,2,3,4,5].includes(survey.score as number)
 return Object.keys(survey).every(key=>['attempt','status','score','issue','comment','allowCollectInfo','readOnly'].includes(key))&&survey.attempt===attempt&&['offered','rated','submitted','skipped'].includes(survey.status as string)&&typeof survey.allowCollectInfo==='boolean'&&(survey.readOnly===undefined||typeof survey.readOnly==='boolean')&&
  (survey.status==='offered'?survey.score===undefined:scored)&&
  (survey.issue===undefined||scored&&(survey.score as number)<=3&&surveyIssues.includes(survey.issue))&&
  (survey.comment===undefined||typeof survey.comment==='string'&&survey.comment.length<=2000)&&
  (survey.status==='submitted'||survey.issue===undefined&&survey.comment===undefined)
}
export function canReactToSurvey(survey:ResponseSurvey|undefined){return !survey?.score||!!survey.readOnly}
export function surveyVisible(task:Task,isLatest:boolean,hasFinal:boolean,laterHuman=false){
 const survey=task.responseSurvey
 return !!survey&&!survey.readOnly&&['offered','rated'].includes(survey.status)&&!task.reaction&&isLatest&&hasFinal&&!laterHuman&&['succeeded','approved'].includes(task.status)
}
/** One decision boundary for the visible form and the command handler. */
export function surveyActionable(data:Snapshot,task:Task):boolean {
 if(!task.responseSurvey)return false
 const scopes=conversationScopes(data.tasks),scope=scopes.get(task.id)
 if(!scope)return false
 const latest=latestTask(data.tasks.filter(item=>scopes.get(item.id)===scope)),boundary=taskCompletedAt(task)??task.started
 const laterHuman=conversationMessages(data,task.id).some(message=>messageAuthor(data,message).kind==='human'&&message.created>=boundary)
 return surveyVisible(task,latest?.id===task.id,projectTurnDelivery(task).hasFinalMessage,laterHuman)
}
export function applySurveyCommand(survey:ResponseSurvey,command:SurveyCommand){
 if(survey.readOnly||!['offered','rated'].includes(survey.status)||!command||typeof command!=='object')throw new Error('本地反馈已结束')
 if(command.kind==='rate'&&Object.keys(command).every(key=>['kind','score'].includes(key))&&[1,2,3,4,5].includes(command.score)){survey.score=command.score;survey.status='rated';return}
 if(command.kind==='skip'&&Object.keys(command).every(key=>key==='kind')&&survey.status==='rated'){survey.status='skipped';return}
 if(command.kind==='submit'&&Object.keys(command).every(key=>['kind','issue','comment','allowCollectInfo'].includes(key))&&survey.status==='rated'&&typeof command.comment==='string'&&command.comment.length<=2000&&typeof command.allowCollectInfo==='boolean'&&(command.issue===undefined||!!survey.score&&survey.score<=3&&surveyIssues.includes(command.issue))){survey.status='submitted';survey.comment=command.comment.trim();survey.allowCollectInfo=command.allowCollectInfo;if(command.issue)survey.issue=command.issue;return}
 throw new Error('本地反馈选项无效')
}

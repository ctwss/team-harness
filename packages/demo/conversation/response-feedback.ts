/** Response feedback remains local to the demo and is bound to one attempt. */
import type {Word} from '../i18n'
export const responseFeedbackIssues={
 up:['great-quality','efficient','beyond-expectations','other'],
 down:['poor-quality','incorrect','instructions','cost','other'],
} as const
export type ResponseReaction=keyof typeof responseFeedbackIssues
export type ResponseFeedbackIssue=(typeof responseFeedbackIssues)[ResponseReaction][number]
export interface ResponseFeedback {attempt:number;reaction:ResponseReaction;issue:ResponseFeedbackIssue;comment:string;allowCollectInfo:boolean}
export const responseFeedbackLabels:Record<ResponseFeedbackIssue,Word>={
 'great-quality':'responseGreatQuality','efficient':'responseEfficient','beyond-expectations':'responseBeyondExpectations',
 'poor-quality':'responsePoorQuality','incorrect':'responseIncorrect','instructions':'responseInstructions','cost':'responseCost','other':'responseOther',
}

export function validResponseFeedback(value:unknown,attempt:number,reaction:ResponseReaction|undefined):value is ResponseFeedback {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const feedback=value as Partial<ResponseFeedback>
 return Object.keys(feedback).every(key=>['attempt','reaction','issue','comment','allowCollectInfo'].includes(key))&&
  feedback.attempt===attempt&&!!reaction&&feedback.reaction===reaction&&
  typeof feedback.issue==='string'&&(responseFeedbackIssues[reaction] as readonly string[]).includes(feedback.issue)&&
  typeof feedback.comment==='string'&&feedback.comment.length<=2000&&typeof feedback.allowCollectInfo==='boolean'
}

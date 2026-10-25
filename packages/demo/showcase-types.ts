import type {AnswerContents,ConversationWork,Task,TaskSuggestion,WorkTrace} from './model'
import type {ChatAttachment} from './attachments'
import type {DevelopmentTurn,DevelopmentAnchor} from './development'

export interface ShowcaseTurn {
 key?:string
 startedOffset?:number
 duration?:number
 prompt:string
 answer:string
 bot?:string
 initiator?:string
 recoveryOf?:string
 dependsOn?:string[]
 sources?:string[]
 milestone?:Task['milestone']
 status?:'succeeded'|'failed'|'cancelled'|'approved'
 document?:string
 development?:DevelopmentTurn
 /** Independent deliverables never become revisions of each other. */
 deliverable?:{key:string;title:string}
 annotation?:{source:string;content:string;anchor:DevelopmentAnchor}
 review?:boolean
 attachments?:ChatAttachment[]
 answerContents?:AnswerContents
 workTrace?:WorkTrace
 suggestion?:TaskSuggestion
 teamwork?:boolean
}
export interface ShowcaseExample {
 turns:ShowcaseTurn[]
 messages?:{after:string;author:string;content:string}[]
 discussion?:string
 feedback?:'open'|'resolved'
 share?:boolean|string
 work?:ConversationWork['plan']
 complete?:boolean
}

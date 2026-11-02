import type {ConversationWork,Task,TaskAnswer,TaskSuggestion} from './model'
import type {ChatAttachment} from './attachments'
import type {DevelopmentTurn,DevelopmentAnchor} from './development'
import type {ContentStream} from './conversation/content-stream'
import type {MessageFeature} from './model'
import type {FileShareRecord} from './conversation/file-share'
import type {FileFavoriteRecord} from './conversation/file-favorite'
import type {FileHistoryRecord} from './conversation/file-history'
import type {ProjectCodeWorkspace} from './conversation/project-code'
import type {FileBriefRecord} from './conversation/file-brief'

export interface ShowcaseTurn {
 key?:string
 startedOffset?:number
 /** Captured prompt time; seconds may be approximate when only minutes were visible. */
 startedAt?:number
 duration?:number
 prompt:string
 answer:TaskAnswer
 bot?:string
 initiator?:string
 recoveryOf?:string
 dependsOn?:string[]
 sources?:string[]
 milestone?:Task['milestone']
 status?:'succeeded'|'failed'|'cancelled'|'approved'
 document?:string
 development?:DevelopmentTurn
 projectCode?:ProjectCodeWorkspace
 /** Independent deliverables never become revisions of each other. */
 deliverable?:{key:string;title:string}
 annotation?:{source:string;content:string;anchor:DevelopmentAnchor}
 review?:boolean
 attachments?:ChatAttachment[]
 /** Explicit demo permissions; no real file access is granted. */
 fileShares?:Omit<FileShareRecord,'taskId'|'attempt'|'file'>[]
 fileFavorites?:Omit<FileFavoriteRecord,'taskId'|'attempt'|'file'>[]
 fileHistories?:Omit<FileHistoryRecord,'taskId'|'attempt'|'file'>[]
 fileBriefs?:Omit<FileBriefRecord,'taskId'|'attempt'|'file'>[]
 contentStream?:ContentStream
 messageFeature?:MessageFeature
 suggestion?:TaskSuggestion
 /** An observed offered survey; later responses remain local to the attempt. */
 responseSurvey?:Omit<NonNullable<Task['responseSurvey']>,'attempt'>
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

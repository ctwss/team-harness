import type {ConversationContent} from './presentation'
import {projectInviteEmail} from './project-delivery'

type Project=NonNullable<Extract<ConversationContent,{kind:'artifact'}>['projectDelivery']>
export type ProjectVisibility='private'|'link'|'public'
export type InviteProblem='format'|'duplicate'

/** Derive the local panel from recorded versions and settings, never remote state. */
export function webPublishView(project:Project,visibility:ProjectVisibility){
 const changed=!!project.publishedId&&project.publishedId!==project.activeId
 const publishedPublic=!!project.publishedId&&project.visibility==='public'
 return {
  status:!project.publishedId?'unpublished' as const:changed?'changed' as const:'published' as const,
  canPublish:!project.publishedId||changed||visibility!==project.visibility||!!project.publishError,
  fixPrompt:project.publishError?'发布时出现以下错误：\n'+project.publishError+'\n\n请检查原因，并说明如何修复。':undefined,
  /** A published public site carries the local SEO record; going private turns it off. */
  seoRecorded:publishedPublic,
  /** A published public site needs an explicit confirmation before going invited-only. */
  confirmPrivate:publishedPublic,
  /** The published link still serves an older version than the current preview. */
  outdated:changed,
 }
}

/** Split the recorded invite rejection into the two causes a local demo can know. */
export function inviteProblem(project:Project,value:string):InviteProblem|undefined {
 const address=projectInviteEmail(value)
 if(!address)return 'format'
 return project.invitedEmails.includes(address)?'duplicate':undefined
}

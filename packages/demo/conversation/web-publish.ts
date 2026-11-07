import type {ConversationContent} from './presentation'
import {projectInviteEmail} from './project-delivery'

type Project=NonNullable<Extract<ConversationContent,{kind:'artifact'}>['projectDelivery']>
export type ProjectVisibility='private'|'team'|'link'|'public'
export type InviteProblem='format'|'duplicate'|'teamOnly'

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
  /** Local auto-publish switch state, mirrored as a status line for the panel. */
  autoStatus:project.autoPublish?'enabled' as const:'disabled' as const,
 }
}

/** Split the recorded invite rejection into the causes a local demo can know. */
export function inviteProblem(project:Project,value:string,visibility?:ProjectVisibility):InviteProblem|undefined {
 const address=projectInviteEmail(value)
 if(!address)return 'format'
 /** Team scope invites team members only; the demo has no member address book to verify against. */
 if(visibility==='team')return 'teamOnly'
 return project.invitedEmails.includes(address)?'duplicate':undefined
}

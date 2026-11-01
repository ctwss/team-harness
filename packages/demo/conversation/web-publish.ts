import type {ConversationContent} from './presentation'

type Project=NonNullable<Extract<ConversationContent,{kind:'artifact'}>['projectDelivery']>
export type ProjectVisibility='private'|'link'|'public'

/** Derive the local panel from recorded versions and settings, never remote state. */
export function webPublishView(project:Project,visibility:ProjectVisibility){
 const changed=!!project.publishedId&&project.publishedId!==project.activeId
 return {
  status:!project.publishedId?'unpublished' as const:changed?'changed' as const:'published' as const,
  canPublish:!project.publishedId||changed||visibility!==project.visibility||!!project.publishError,
  fixPrompt:project.publishError?'发布时出现以下错误：\n'+project.publishError+'\n\n请检查原因，并说明如何修复。':undefined,
 }
}

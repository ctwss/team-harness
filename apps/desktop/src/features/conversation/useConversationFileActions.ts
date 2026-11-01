import {conversationFileOrigin} from '../../../../../packages/demo/conversation/queries'
import {fixedArtifactReference} from '../../../../../packages/demo/conversation/context'
import {addStoredAttachment} from '../../../../../packages/demo/browser/composers'
import {revealChatTurn} from '../../../../../packages/demo/web-ui'
import {resolveAttachmentSelection,uploadedAttachmentSelection,type AttachmentSource} from '../../../../../packages/demo/conversation/attachment-reader'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import type {Artifact,Snapshot} from '../../../../../packages/demo/model'
import type {ReplyLink} from '../../../../../packages/demo/conversation/tool-detail'
import type {AnswerLinkCommand} from '../../../../../packages/demo/conversation/answer-link'
import {composerFor,type UIProps} from '../../framework/ui-face'

/** The dialog and workspace use the same file identity and composer actions. */
export function useConversationFileActions(props:UIProps,data:Snapshot,routeId:string,scope:string,taskId?:string,onDone?:()=>void){
 const view=props.useStore(s=>s)
 function onFileOrigin(file:ChatAttachment){
  const id=conversationFileOrigin(data,routeId,file.id)
  if(id){onDone?.();props.actions.context(false);props.actions.preview(false);requestAnimationFrame(()=>revealChatTurn(id))}
 }
 function onLocateLink(reply:ReplyLink){onDone?.();props.actions.context(false);props.actions.preview(false);requestAnimationFrame(()=>revealChatTurn(reply.taskId))}
 function onLinkAction(reply:ReplyLink,command:AnswerLinkCommand){return reply.actionEventId?props.updateWorkCard(reply.taskId,reply.attempt,reply.actionEventId,{kind:'answer-link',childId:reply.blockId,command}):Promise.resolve(undefined)}
 function onUseFile(file:ChatAttachment){
  try{
   const next=addStoredAttachment(composerFor(view.composers,scope),file)
   props.actions.attachments(next.attachments,scope);onDone?.();props.actions.context(false);props.notify(props.t('attachmentAdded'))
   requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())
  }catch(error){props.notify(error instanceof Error?error.message:String(error))}
 }
 function onOpenFile(file:ChatAttachment,source?:AttachmentSource){
  const selection=source?resolveAttachmentSelection(data,routeId,source,file):uploadedAttachmentSelection(data,routeId,file)
  if(!selection)return false
  props.actions.attachment(selection);requestAnimationFrame(()=>document.querySelector<HTMLElement>('aside[data-open=true]')?.focus({preventScroll:true}));return true
 }
 function onOpenArtifact(artifact:Artifact){onDone?.();props.openReference(fixedArtifactReference(scope,artifact),taskId)}
 function onReferenceArtifact(artifact:Artifact){
  try{props.actions.reference(fixedArtifactReference(scope,artifact),scope);onDone?.();props.actions.context(false);props.actions.preview(false);requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}
 }
 return {onFileOrigin,onLocateLink,onLinkAction,onUseFile,onOpenFile,onOpenArtifact,onReferenceArtifact}
}

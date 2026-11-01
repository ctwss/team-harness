import {text} from '../i18n'
import {sameAttachment,validateAttachments,validateReadyAttachments,type ChatAttachment} from '../attachments'
import {answerSkillView,type AnswerSkill} from '../conversation/answer-skill'
import {appendReference,fixedArtifactReference,referenceLabel,cloneReference,validReferences,type ContextReference} from '../conversation/context'
import {artifactText} from '../artifacts/content'
import type {Artifact,Task,StoragePort} from '../model'
import {validBranch,type BranchContext} from '../conversation/branch'
import {canForkWorkspace,type ForkWorkspaceStrategy} from '../conversation/fork-workspace'
import {canvasMarkToken,cloneCanvasDraftMarks,materializeCanvasMarks,validCanvasDraftMarks,type CanvasDraftMark} from '../conversation/canvas-mark'

export interface ComposerDraft {draft:string;attachments:ChatAttachment[];connectorIds?:string[];references?:ContextReference[];canvasMarks?:CanvasDraftMark[];branch?:BranchContext;failed?:SubmittedDraft}
export interface SubmittedDraft {draft:string;attachments:ChatAttachment[];connectorIds?:string[];references?:ContextReference[];canvasMarks?:CanvasDraftMark[];branch?:BranchContext}
export function hasComposerContent(current:Pick<ComposerDraft,'draft'|'attachments'|'references'>):boolean{return !!(current.draft.trim()||current.attachments.length||current.references?.some(ref=>ref.request?.trim()))}
export const emptyComposer=():ComposerDraft=>({draft:'',attachments:[]})
export function composerFor(composers:Record<string,ComposerDraft>,key:string):ComposerDraft{return composers[key]??emptyComposer()}
/** Retain removed marks until submission so the editor's undo can restore them. */
export function addCanvasMark(current:ComposerDraft,draft:string,mark:CanvasDraftMark):ComposerDraft{
 const canvasMarks=[...(current.canvasMarks??[]).filter(item=>draft.includes(canvasMarkToken(item))),mark]
 if(draft.length>2000||!validCanvasDraftMarks(canvasMarks))throw new Error(text('invalid'))
 materializeCanvasMarks(draft,canvasMarks)
 return {...current,draft,canvasMarks}
}
/** ProseMirror history carries the local reference through undo, even after a replacement. */
export function restoreCanvasMarksFromEditor(current:ComposerDraft,draft:string,restored:CanvasDraftMark[]):ComposerDraft{
 if(current.draft!==draft)throw new Error(text('invalid'))
 const canvasMarks=(current.canvasMarks??[]).filter(mark=>draft.includes(canvasMarkToken(mark)))
 for(const mark of restored)if(!canvasMarks.some(item=>item.tag.id===mark.tag.id))canvasMarks.push(mark)
 if(!validCanvasDraftMarks(canvasMarks)||canvasMarks.some(mark=>!draft.includes(canvasMarkToken(mark))))throw new Error(text('invalid'))
 materializeCanvasMarks(draft,canvasMarks)
 return {...current,canvasMarks:cloneCanvasDraftMarks(canvasMarks)}
}
export function appendComposerPrompt(draft:string,prompt:string):string{
 const next=draft.trim()?draft.trimEnd()+'\n\n'+prompt:prompt
 if(next.length>2000)throw new Error(text('followupDraftLimit'))
 return next
}
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
export function addComposerReference(current:ComposerDraft,reference:ContextReference,prompt?:string):ComposerDraft{
 const draft=prompt?(current.draft.trim()?current.draft.trimEnd()+'\n\n'+prompt:prompt):current.draft
 if(draft.length>2000)throw new Error(text('invalid'))
 return {...current,draft,references:appendReference(current.references??[],reference)}
}
/** Cross-conversation material is a bounded frozen excerpt, never an executable source reference. */
export function addArtifactSource(current:ComposerDraft,artifact:Artifact,sourceScope:string,targetScope?:string):ComposerDraft{
 if(sourceScope===targetScope)return addComposerReference(current,fixedArtifactReference(sourceScope,artifact))
 const excerpt=('# '+artifact.title+' · v'+artifact.version+'\n\n'+artifactText(artifact)).slice(0,4000)
 return addStoredAttachment(current,{id:'artifact-excerpt:'+artifact.id+':v'+artifact.version,name:artifact.title.slice(0,220)+' · v'+artifact.version+' · '+text('artifactExcerpt')+'.md',type:'text/markdown',size:new TextEncoder().encode(excerpt).length,excerpt})
}
/** Consume only unchanged submitted fields; later edits belong to the next message. */
export function consumeSubmission(current:ComposerDraft,submitted:SubmittedDraft):ComposerDraft{
 const draft=current.draft===submitted.draft?'':current.draft
 return {...current,draft,...(current.canvasMarks?{canvasMarks:current.canvasMarks.filter(mark=>draft.includes(canvasMarkToken(mark)))}:{}),attachments:current.attachments.filter(item=>!submitted.attachments.some(sent=>same(item,sent))),references:(current.references??[]).filter(item=>!(submitted.references??[]).some(sent=>same(item,sent))),branch:same(current.branch,submitted.branch)?undefined:current.branch,failed:undefined}
}
export function submissionSnapshot(draft:ComposerDraft):SubmittedDraft{
 const activeMarks=draft.canvasMarks?.filter(mark=>draft.draft.includes(canvasMarkToken(mark)))
 return {draft:draft.draft,attachments:draft.attachments.map(item=>({...item})),connectorIds:draft.connectorIds?.slice(),...(activeMarks?{canvasMarks:cloneCanvasDraftMarks(activeMarks)}:{}),branch:draft.branch?{...draft.branch,...(draft.branch.workspace?{workspace:{...draft.branch.workspace}}:{}),messageIds:draft.branch.messageIds?.slice(),turns:draft.branch.turns.map(turn=>({...turn}))}:undefined,references:(draft.references??[]).map(cloneReference)}
}
export function restoreSubmission(current:ComposerDraft):ComposerDraft{
 const failed=current.failed
 if(!failed)return current
 const draft=current.draft===failed.draft||!failed.draft?current.draft:current.draft.trim()?current.draft.trimEnd()+'\n\n'+failed.draft:failed.draft
 const attachments=[...failed.attachments.filter(item=>!current.attachments.some(file=>file.id===item.id)),...current.attachments]
 const references=[...(failed.references??[]).filter(item=>!(current.references??[]).some(ref=>ref.id===item.id)),...(current.references??[])]
 const canvasMarks=[...(failed.canvasMarks??[]).filter(item=>!(current.canvasMarks??[]).some(mark=>mark.tag.id===item.tag.id)),...(current.canvasMarks??[])]
 if(draft.length>2000||!validReferences(references)||!validCanvasDraftMarks(canvasMarks)||(failed.canvasMarks??[]).some(item=>{const existing=current.canvasMarks?.find(mark=>mark.tag.id===item.tag.id);return existing&&!same(existing,item)}))throw new Error(text('restoreDraftLimit'))
 validateAttachments(attachments)
 if(current.branch&&failed.branch&&!same(current.branch,failed.branch))throw new Error(text('restoreDraftLimit'))
 return {...current,draft,attachments,references,...(canvasMarks.length?{canvasMarks}:{}),branch:current.branch??failed.branch,failed:undefined}
}
export function readComposers(storage:StoragePort,key:string):Record<string,ComposerDraft>{
 const raw=storage.getItem(key)
 if(!raw)return {}
 const value:unknown=JSON.parse(raw)
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid composer storage')
 for(const entry of Object.values(value)){
  if(!entry||typeof entry!=='object'||typeof entry.draft!=='string'||entry.draft.length>2000||entry.references!==undefined&&!validReferences(entry.references)||entry.canvasMarks!==undefined&&!validCanvasDraftMarks(entry.canvasMarks)||entry.connectorIds!==undefined&&(!Array.isArray(entry.connectorIds)||entry.connectorIds.some((id:unknown)=>typeof id!=='string')))throw new Error('Invalid composer draft')
  validateAttachments(entry.attachments)
  if(entry.branch!==undefined&&!validBranch(entry.branch))throw new Error(text('branchUnavailable'))
  if(entry.failed?.branch!==undefined&&!validBranch(entry.failed.branch))throw new Error(text('branchUnavailable'))
  if(entry.failed!==undefined){const failed=entry.failed;if(!failed||typeof failed.draft!=='string'||failed.draft.length>2000||failed.connectorIds!==undefined&&(!Array.isArray(failed.connectorIds)||failed.connectorIds.some((id:unknown)=>typeof id!=='string'))||failed.references!==undefined&&!validReferences(failed.references)||failed.canvasMarks!==undefined&&!validCanvasDraftMarks(failed.canvasMarks))throw new Error('Invalid submitted draft');validateAttachments(failed.attachments)}
 }
 return value as Record<string,ComposerDraft>
}

export interface ForkTurn {task:Task;response:string}
export function forkComposer(turns:ForkTurn[],current:ComposerDraft=emptyComposer(),messageIds:string[]=[],workspaceStrategy?:ForkWorkspaceStrategy):ComposerDraft {
 const latest=turns.at(-1)?.task
 if(!latest)return emptyComposer()
 if(workspaceStrategy&&(!latest.forkWorkspace||!canForkWorkspace(latest.forkWorkspace,workspaceStrategy)))throw new Error(text('branchWorkspaceUnavailable'))
 const branch:BranchContext={schema:1,conversationId:turns[0].task.conversationId??turns[0].task.id,taskId:latest.id,title:turns[0].task.title.slice(0,120),messageIds:messageIds.slice(),...(workspaceStrategy&&latest.forkWorkspace?{workspace:{deviceName:latest.forkWorkspace.deviceName,strategy:workspaceStrategy,simulated:true as const}}:{}),turns:turns.map(({task})=>({taskId:task.id,attempt:task.attempt}))}
 if(!validBranch(branch))throw new Error(text('branchUnavailable'))
 return {...current,branch,connectorIds:current.connectorIds??latest.connectors?.map(item=>item.id)??[]}
}

export function continueFromHistory(current:ComposerDraft,task:Task,targetScope?:string):ComposerDraft {
 const external=(task.references??[]).filter(reference=>reference.conversationId!==targetScope)
 const prompt=[text('historyRequest')+'\n'+task.prompt,...external.map(reference=>referenceLabel(reference)+'\n'+reference.summary)].join('\n\n')
 const draft=current.draft.trim()?current.draft.trimEnd()+'\n\n'+prompt:prompt
 if(draft.length>2000)throw new Error(text('restoreDraftLimit'))
 const attachments=[...current.attachments,...(task.attachments??[]).filter(file=>!current.attachments.some(item=>item.id===file.id))]
 let references=current.references??[]
 for(const reference of task.references??[])if(reference.conversationId===targetScope&&!references.some(item=>item.id===reference.id))references=appendReference(references,{...reference,request:undefined})
 validateAttachments(attachments)
 return {...current,draft,attachments,references}
}

/** Reusing a stored attachment must respect the same count and size limits as a new upload. */
export function addStoredAttachment(current:ComposerDraft,file:ChatAttachment):ComposerDraft {
 validateReadyAttachments([file])
 const attachments=current.attachments.some(item=>item.id===file.id)?current.attachments:[...current.attachments,{...file}]
 validateAttachments(attachments)
 return {...current,attachments}
}
/** Trying a simulated skill carries its recorded material into a new draft, without executing it. */
export function trySkillComposer(current:ComposerDraft,skill:AnswerSkill):ComposerDraft {
 if(!answerSkillView(skill).installed)throw new Error(text('answerSkillTryUnavailable'))
 const existing=current.attachments.find(file=>file.id===skill.file.id)
 if(existing&&!sameAttachment(existing,skill.file))throw new Error(text('answerSkillTryConflict'))
 return addStoredAttachment(current,skill.file)
}

export type MarkdownFormat='bold'|'italic'|'inlineCode'|'link'|'bulletList'

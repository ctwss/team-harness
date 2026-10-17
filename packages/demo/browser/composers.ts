import {text} from '../i18n'
import {validateAttachments,type ChatAttachment} from '../attachments'
import {appendReference,validReferences,type ContextReference} from '../conversation/context'
import type {StoragePort} from '../model'

export interface ComposerDraft {draft:string;attachments:ChatAttachment[];connectorIds?:string[];references?:ContextReference[];failed?:SubmittedDraft}
export interface SubmittedDraft {draft:string;attachments:ChatAttachment[];connectorIds?:string[];references?:ContextReference[]}
export const emptyComposer=():ComposerDraft=>({draft:'',attachments:[]})
export function composerFor(composers:Record<string,ComposerDraft>,key:string):ComposerDraft{return composers[key]??emptyComposer()}
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
export function addComposerReference(current:ComposerDraft,reference:ContextReference,prompt?:string):ComposerDraft{
 const draft=prompt?(current.draft.trim()?current.draft.trimEnd()+'\n\n'+prompt:prompt):current.draft
 if(draft.length>2000)throw new Error(text('invalid'))
 return {...current,draft,references:appendReference(current.references??[],reference)}
}
/** Consume only unchanged submitted fields; later edits belong to the next message. */
export function consumeSubmission(current:ComposerDraft,submitted:SubmittedDraft):ComposerDraft{
 return {...current,draft:current.draft===submitted.draft?'':current.draft,attachments:current.attachments.filter(item=>!submitted.attachments.some(sent=>same(item,sent))),references:(current.references??[]).filter(item=>!(submitted.references??[]).some(sent=>same(item,sent))),failed:undefined}
}
export function submissionSnapshot(draft:ComposerDraft):SubmittedDraft{
 return {draft:draft.draft,attachments:draft.attachments.map(item=>({...item})),connectorIds:draft.connectorIds?.slice(),references:(draft.references??[]).map(item=>({...item,...(item.anchor?{anchor:{...item.anchor}}:{}),...(item.range?{range:{...item.range}}:{})}))}
}
export function restoreSubmission(current:ComposerDraft):ComposerDraft{
 const failed=current.failed
 if(!failed)return current
 const draft=current.draft===failed.draft||!failed.draft?current.draft:current.draft.trim()?current.draft.trimEnd()+'\n\n'+failed.draft:failed.draft
 const attachments=[...failed.attachments.filter(item=>!current.attachments.some(file=>file.id===item.id)),...current.attachments]
 const references=[...(failed.references??[]).filter(item=>!(current.references??[]).some(ref=>ref.id===item.id)),...(current.references??[])]
 if(draft.length>2000||!validReferences(references))throw new Error(text('restoreDraftLimit'))
 validateAttachments(attachments)
 return {...current,draft,attachments,references,failed:undefined}
}
export function readComposers(storage:StoragePort,key:string):Record<string,ComposerDraft>{
 const raw=storage.getItem(key)
 if(!raw)return {}
 const value:unknown=JSON.parse(raw)
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid composer storage')
 for(const entry of Object.values(value)){
  if(!entry||typeof entry!=='object'||typeof entry.draft!=='string'||entry.draft.length>2000||entry.references!==undefined&&!validReferences(entry.references)||entry.connectorIds!==undefined&&(!Array.isArray(entry.connectorIds)||entry.connectorIds.some((id:unknown)=>typeof id!=='string')))throw new Error('Invalid composer draft')
  validateAttachments(entry.attachments)
  if(entry.failed!==undefined){const failed=entry.failed;if(!failed||typeof failed.draft!=='string'||failed.draft.length>2000||failed.connectorIds!==undefined&&(!Array.isArray(failed.connectorIds)||failed.connectorIds.some((id:unknown)=>typeof id!=='string'))||failed.references!==undefined&&!validReferences(failed.references))throw new Error('Invalid submitted draft');validateAttachments(failed.attachments)}
 }
 return value as Record<string,ComposerDraft>
}

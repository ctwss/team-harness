import type {StoragePort} from '../model'
import {retiredDefaultRoots} from '../showcase-visibility'
import {readComposers,type ComposerDraft} from './composers'
export const desktopComposerKey='team-harness.composers.desktop.v1'
export const mobileComposerKey='team-harness.composers.mobile.v1'
/** Both clients share one origin; an unsent edit in either client protects an old preset. */
export function retainedComposerScopes(storage:StoragePort,current?:Record<string,ComposerDraft>,additionalRoots:readonly string[]=[]):string[]{
 try {
  const desktop=readComposers(storage,desktopComposerKey)
  const stores=[desktop,...(current?[current]:[]),readComposers(storage,mobileComposerKey)]
  return [...new Set(stores.flatMap(store=>Object.entries(store).filter(([,entry])=>!!(entry.draft.trim()||entry.attachments.length||entry.references?.length||entry.failed||entry.branch||entry.connectorIds?.length)).flatMap(([scope,entry])=>[scope,...(entry.references??[]).map(reference=>reference.conversationId),...(entry.failed?.references??[]).map(reference=>reference.conversationId),...(entry.branch?[entry.branch.conversationId]:[]),...(entry.failed?.branch?[entry.failed.branch.conversationId]:[])])))]
 }catch{
  // Unreadable drafts cannot establish that a preset is untouched. The composer owner reports the error.
  return [...new Set([...retiredDefaultRoots,...additionalRoots])]
 }
}

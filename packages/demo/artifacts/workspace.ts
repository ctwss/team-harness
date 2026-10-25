import {artifactComparison} from './content'
import {artifactCapabilities} from './presentation'
import {artifactVersions,type Artifact,type Snapshot} from '../model'
import type {Word} from '../i18n'

export type PreviewMode='read'|'diff'|'review'
export type PreviewAction='copy-content'|'reference'|'download'|'compare'|'review'|'approve'
/** Fixed-revision presentation policy; command validation remains in the model. */
export function artifactWorkspace(data:Snapshot,artifact:Artifact){
 const capabilities=artifactCapabilities(data,artifact),comparison=artifactComparison(data,artifact),versions=artifactVersions(data,artifact)
 const index=versions.findIndex(item=>item.id===artifact.id)
 const modes:PreviewMode[]=['read',...(comparison?['diff' as const]:[]),...(capabilities.canReview?['review' as const]:[])]
 const actions:{id:PreviewAction;label:Word}[]=[{id:'copy-content',label:'copyContent'},{id:'reference',label:'referenceToChat'},{id:'download',label:'download'}]
 if(comparison)actions.push({id:'compare',label:'compareVersion'})
 if(capabilities.canReview)actions.push({id:'review',label:'reviewFeedback'})
 if(capabilities.canApprove)actions.push({id:'approve',label:'approve'})
 return {kind:artifact.development?'development' as const:artifact.presentation?'presentation' as const:'document' as const,capabilities,comparison,versions,modes,actions,
  previousVersion:index>=0?versions[index+1]:undefined,nextVersion:index>0?versions[index-1]:undefined,
  feedbackCount:data.feedback.filter(item=>item.artifactId===artifact.id&&item.status==='open').length}
}

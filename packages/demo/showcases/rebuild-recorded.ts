import type {Snapshot} from '../model'
import type {ShowcaseExample} from '../showcase-types'
import {conversationScopes,messageScope} from '../collaboration'
import {manusReferenceTask} from '../mock/manus-reference-tasks'
import {legacyShowcaseCatalog,recordedLongCatalog,showcaseCatalog,showcaseRoot} from '../showcase-catalog'
import {appendExamples} from './assemble'

export interface RecordedRebuildResult {removed:string[];retained:string[];created:number}

/** Replace known example roots, while keeping any user work that depends on them. */
export function rebuildRecordedHistories(data:Snapshot,now:number,bodies:Record<string,ShowcaseExample>,protectedIds:readonly string[]):RecordedRebuildResult {
 const scopes=conversationScopes(data.tasks)
 const knownRoots=new Set([...legacyShowcaseCatalog,...showcaseCatalog,...recordedLongCatalog].map(entry=>showcaseRoot(entry.key)))
 const candidates=new Set(data.tasks.filter(task=>{
  const root=scopes.get(task.id)??task.id
  return knownRoots.has(root)||task.id===root&&!!manusReferenceTask(task.manusScenario,task.prompt)
 }).map(task=>scopes.get(task.id)??task.id))
 const protectedRoots=new Set(protectedIds.map(id=>scopes.get(id)??id).filter(id=>candidates.has(id)))
 const ownFixtureTask=(root:string,id:string)=>id===root||knownRoots.has(root)&&id.startsWith(root+'-')&&/^[2-9]\d*$|^1\d+$/.test(id.slice(root.length+1))
 for(const task of data.tasks){const root=scopes.get(task.id)??task.id;if(candidates.has(root)&&!ownFixtureTask(root,task.id))protectedRoots.add(root)}
 for(const message of data.messages){const root=messageScope(data,message,scopes);if(candidates.has(root)&&message.id!==root+'-human'&&!message.id.startsWith(root+'-message-'))protectedRoots.add(root)}
 for(const queued of data.queuedTurns??[]){const root=scopes.get(queued.scope)??queued.scope;if(candidates.has(root))protectedRoots.add(root)}
 const artifactRoots=new Map(data.artifacts.map(artifact=>[artifact.id,scopes.get(artifact.taskId)??artifact.taskId]))
 for(const share of data.shares){const root=artifactRoots.get(share.artifact.id)??scopes.get(share.artifact.taskId);if(root&&candidates.has(root)&&share.id!==root+'-share')protectedRoots.add(root)}
 for(const project of data.projectDeliveries??[]){const root=artifactRoots.get(project.familyId);if(root&&candidates.has(root))protectedRoots.add(root)}
 for(const share of data.fileShares??[]){const root=scopes.get(share.taskId)??share.taskId;if(candidates.has(root)&&share.scope!=='task')protectedRoots.add(root)}
 for(const favorite of data.fileFavorites??[]){const root=scopes.get(favorite.taskId)??favorite.taskId;if(candidates.has(root)&&favorite.favorite)protectedRoots.add(root)}
 for(const history of data.fileHistories??[]){const root=scopes.get(history.taskId)??history.taskId;if(candidates.has(root)&&history.changed)protectedRoots.add(root)}
 for(const feedback of data.feedback){const root=artifactRoots.get(feedback.artifactId);if(root&&candidates.has(root)&&feedback.id!==root+'-feedback'&&!data.tasks.some(task=>ownFixtureTask(root,task.id)&&feedback.id===task.id+'-annotation'))protectedRoots.add(root)}

 // Protect dependencies of ordinary conversations and of examples retained above, transitively.
 let changed=true
 while(changed){
  changed=false
  const retain=(id:string|undefined)=>{if(!id)return;const root=scopes.get(id)??artifactRoots.get(id)??id;if(candidates.has(root)&&!protectedRoots.has(root)){protectedRoots.add(root);changed=true}}
  for(const task of data.tasks){
   const root=scopes.get(task.id)??task.id
   if(candidates.has(root)&&!protectedRoots.has(root))continue
   retain(task.branch?.conversationId);retain(task.branch?.taskId)
   for(const turn of task.branch?.turns??[])retain(turn.taskId)
   for(const id of task.dependsOn??[])retain(id)
   retain(task.previousArtifactId)
   for(const reference of task.references??[]){retain(reference.conversationId);retain(reference.taskId);retain(reference.artifactId)}
  }
  for(const message of data.messages){if(candidates.has(messageScope(data,message,scopes))&&!protectedRoots.has(messageScope(data,message,scopes)))continue;for(const reference of message.references??[]){retain(reference.conversationId);retain(reference.taskId);retain(reference.artifactId)}}
  for(const artifact of data.artifacts){const root=artifactRoots.get(artifact.id);if(root&&candidates.has(root)&&!protectedRoots.has(root))continue;retain(artifact.previousArtifactId);for(const reference of artifact.references??[]){retain(reference.conversationId);retain(reference.taskId);retain(reference.artifactId)}}
  for(const queued of data.queuedTurns??[]){retain(queued.parentTaskId);for(const reference of queued.references??[]){retain(reference.conversationId);retain(reference.taskId);retain(reference.artifactId)}}
 }
 const removed=new Set([...candidates].filter(root=>!protectedRoots.has(root)))
 const taskIds=new Set(data.tasks.filter(task=>removed.has(scopes.get(task.id)??task.id)).map(task=>task.id))
 const artifactIds=new Set(data.artifacts.filter(artifact=>taskIds.has(artifact.taskId)).map(artifact=>artifact.id))
 data.messages=data.messages.filter(message=>!removed.has(messageScope(data,message,scopes)))
 data.conversations=data.conversations.filter(conversation=>!removed.has(conversation.id))
 data.conversationWork=data.conversationWork.filter(work=>!removed.has(work.rootTaskId))
 data.tasks=data.tasks.filter(task=>!taskIds.has(task.id))
 if(data.fileShares)data.fileShares=data.fileShares.filter(record=>!taskIds.has(record.taskId))
 if(data.fileFavorites)data.fileFavorites=data.fileFavorites.filter(record=>!taskIds.has(record.taskId))
 if(data.fileHistories)data.fileHistories=data.fileHistories.filter(record=>!taskIds.has(record.taskId))
 if(data.fileBriefs)data.fileBriefs=data.fileBriefs.filter(record=>!taskIds.has(record.taskId))
 data.artifacts=data.artifacts.filter(artifact=>!artifactIds.has(artifact.id))
 data.feedback=data.feedback.filter(feedback=>!artifactIds.has(feedback.artifactId)&&!taskIds.has(feedback.revisionTaskId??''))
 data.shares=data.shares.filter(share=>!artifactIds.has(share.artifact.id)&&!taskIds.has(share.artifact.taskId))
 data.queuedTurns=(data.queuedTurns??[]).filter(queued=>!removed.has(scopes.get(queued.scope)??queued.scope))
 const mapped=Object.fromEntries(recordedLongCatalog.map(entry=>[entry.key,bodies[entry.source]]))
 const created=appendExamples(data,now,recordedLongCatalog,mapped)
 data.recordedCatalog='manus-long-v1'
 return {removed:[...removed],retained:[...protectedRoots],created}
}

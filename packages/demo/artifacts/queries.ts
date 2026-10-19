import type {Snapshot,Artifact} from '../model'

/** A decision can advance into a different deliverable without making it a revision. */
export function developmentDecisionTask(data:Snapshot,artifact:Artifact){
 return artifact.development&&data.tasks.find(task=>task.development&&task.development.stage!==artifact.development?.stage&&(task.previousArtifactId===artifact.id||task.references?.some(reference=>reference.artifactId===artifact.id)))
}

export function isCurrentArtifact(data:Snapshot,artifact:Artifact):boolean {
 return data.tasks.some(task=>task.id===artifact.taskId&&task.artifactId===artifact.id)&&!data.tasks.some(task=>task.previousArtifactId===artifact.id&&!task.chatOnly&&(!artifact.development||task.artifactId||!['failed','cancelled'].includes(task.status)))
}
/** Connected versions include every descendant when a historical version is selected. */
export function artifactVersions(data:Snapshot,artifact:Artifact):Artifact[] {
 const ids=new Set([artifact.id])
 let changed=true
 while(changed){
  changed=false
  for(const version of data.artifacts){
   if(ids.has(version.id)&&version.previousArtifactId&&!ids.has(version.previousArtifactId)){ids.add(version.previousArtifactId);changed=true}
   if(version.previousArtifactId&&ids.has(version.previousArtifactId)&&!ids.has(version.id)){ids.add(version.id);changed=true}
  }
 }
 return data.artifacts.filter(version=>ids.has(version.id)).sort((a,b)=>b.version-a.version)
}

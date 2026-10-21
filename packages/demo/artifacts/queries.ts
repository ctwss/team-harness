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

export interface ArtifactFamily {artifact:Artifact;versions:Artifact[]}
/** Search results represent one latest artifact per visible version family. */
export function latestArtifactFamilies(artifacts:Artifact[]):ArtifactFamily[] {
 const ids=new Set(artifacts.map(item=>item.id)),parents=new Set(artifacts.map(item=>item.previousArtifactId).filter((id):id is string=>!!id&&ids.has(id)))
 return artifacts.filter(item=>!parents.has(item.id)).map(artifact=>{
  const family=new Set([artifact.id])
  let changed=true
  while(changed){changed=false;for(const version of artifacts){if(family.has(version.id)&&version.previousArtifactId&&!family.has(version.previousArtifactId)){family.add(version.previousArtifactId);changed=true}if(version.previousArtifactId&&family.has(version.previousArtifactId)&&!family.has(version.id)){family.add(version.id);changed=true}}}
  const versions=artifacts.filter(item=>family.has(item.id)).sort((a,b)=>b.version-a.version)
  return {artifact:versions[0]??artifact,versions}
 }).sort((a,b)=>b.artifact.created-a.artifact.created||a.artifact.id.localeCompare(b.artifact.id))
}

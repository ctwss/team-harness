import type {Artifact,Snapshot} from '../model'
import {recordedExpenseConversation} from './recorded-expense-conversation'

/** Add local preview versions only to an untouched, previously imported recording. */
export function upgradeRecordedExpense(data:Snapshot):boolean {
 const root='example-manus-long-expense',entries=[1,2,4].map(index=>({turn:recordedExpenseConversation.turns[index],task:data.tasks.find(item=>item.id===root+'-'+(index+1))}))
 if(entries.some(({turn,task})=>!task||task.attempt!==1||task.status!=='succeeded'||task.chatOnly!==true||task.contentStream!==undefined||task.prompt!==turn.prompt||task.answer!==turn.answer||task.artifactId!==undefined||task.development!==undefined||task.output!==undefined||task.previousArtifactId!==undefined||JSON.stringify(task.workTrace)!==JSON.stringify(turn.workTrace)||data.artifacts.some(artifact=>artifact.id==='artifact-'+task.id)))return false
 let previous:Artifact|undefined
 for(const {turn,task:maybeTask} of entries){
  const task=maybeTask!,development=structuredClone(turn.development!)
  const artifact:Artifact={id:'artifact-'+task.id,taskId:task.id,title:turn.deliverable!.title,kind:'website',reviewRequired:false,version:(previous?.version??0)+1,approved:false,content:task.answer??'',created:task.events?.at(-1)?.at??task.started,development,...(previous?{previousArtifactId:previous.id}:{})}
  task.output='website';task.chatOnly=false;task.development=development;task.artifactId=artifact.id
  if(previous)task.previousArtifactId=previous.id
  data.artifacts.push(artifact);previous=artifact
 }
 return true
}

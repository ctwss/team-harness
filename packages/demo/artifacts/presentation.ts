import type {Artifact,Snapshot,Task} from '../model'
import {isCurrentArtifact,developmentDecisionTask} from './queries'
import {stageLabel} from '../development'
import type {Word} from '../i18n'
import {plainSummary} from '../turn-navigation'

export function artifactKind(artifact:Artifact):'document'|'website' {return artifact.kind??(artifact.development||artifact.presentation?'website':'document')}
export function artifactIcon(artifact:Artifact):'tasks'|'browser'|'build' {return artifact.development?'build':artifactKind(artifact)==='document'?'tasks':'browser'}
/** Readable cover copy for the library, independent of the full document preview. */
export function artifactLibrarySummary(artifact:Artifact):string {
 const lines=artifact.content.replace(/```[\s\S]*?(?:```|$)/g,'').split('\n').map(line=>line.trim()).filter(line=>line&&!/^#{1,6}\s|^[-*_]{3,}$/.test(line))
 const prose=lines.filter(line=>!line.startsWith('|')).map(line=>line.replace(/^(?:[-*+]\s+|\d+[.)]\s+)/,''))
 const table=lines.filter(line=>line.startsWith('|')&&!/^\|?[\s:|-]+\|$/.test(line)).map(line=>line.split('|').map(cell=>cell.trim()).filter(Boolean).join(' · '))
 return plainSummary(prose.length?prose.join(' '):table.join('；'))
}
export const artifactStatusLabel=(artifact:Artifact):Word=>artifact.development?stageLabel(artifact.development.stage):artifact.approved?'approved':artifact.reviewRequired?'succeeded':'chatSettled'

/** UI capabilities describe a fixed revision; commands still validate in DemoModel. */
export function artifactCapabilities(data:Snapshot,artifact:Artifact){
 const current=isCurrentArtifact(data,artifact)
 return {
  canReview:artifact.reviewRequired===true,
  canApprove:artifact.reviewRequired===true&&!artifact.approved&&current,
  canAnnotateLegacy:!!artifact.presentation&&!artifact.approved&&current,
 }
}

/** One policy for both clients; device, focus and open panels remain local UI state. */
export function developmentWorkspaceView(data:Snapshot,artifact:Artifact,task:Task|undefined,pinned:boolean){
 const busy=!!task&&['queued','running'].includes(task.status)
 const generating=busy&&!pinned
 const live=generating&&task?.development?.stage==='build'&&task.step>=2
 const display=live?task.development:artifact.development
 const feedback=data.feedback.filter(comment=>comment.artifactId===artifact.id)
 const pending=feedback.filter(comment=>comment.status==='open')
 const submitted=feedback.some(comment=>!!comment.revisionTaskId)
 const canAdvance=isCurrentArtifact(data,artifact)&&!developmentDecisionTask(data,artifact)&&!artifact.approved&&!busy
 return {busy,generating,live,display,feedback,pending,canAdvance,canAnnotate:canAdvance&&!submitted,
  failed:!pinned&&!!task&&['failed','cancelled'].includes(task.status)}
}

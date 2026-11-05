import type {Artifact,RecordedTraceDetail} from '../model'
import type {CodeWorkspaceView} from '../artifacts/view-state'

/** A recorded project commit; the hash is shown in the project version history. */
export interface ProjectCommit {hash:string;author:string;created:number;artifactVersion?:number;message?:string}

/** Captured project code; file contents may be partial or locally reconstructed. */
export interface ProjectCodeWorkspace {
 id:string
 title:string
 tree:{name:string;folder:boolean}[]
 files:{id:string;path:string;content:string;language:'typescript'|'markdown'|'text';notice:string;embeddedNotice?:string;minVersion?:number}[]
 commits?:ProjectCommit[]
}

/** An observed file is available only from the version it was recorded for. */
export function projectCodeFiles(workspace:ProjectCodeWorkspace,version?:number):ProjectCodeWorkspace['files'] {
 return workspace.files.filter(file=>file.minVersion===undefined||version!==undefined&&version>=file.minVersion)
}
/** The reference can show an open file while its parent folder remains closed. */
export function toggleProjectFolder(view:CodeWorkspaceView,name:string):CodeWorkspaceView {
 const expanded=view.expandedFolders??[]
 return {...view,expandedFolders:expanded.includes(name)?expanded.filter(folder=>folder!==name):[...expanded,name]}
}
export function validProjectCodeWorkspace(value:unknown):value is ProjectCodeWorkspace {
 if(!value||typeof value!=='object')return false
 const item=value as ProjectCodeWorkspace,bounded=(s:unknown,n:number)=>typeof s==='string'&&s.length>0&&s.length<=n
 return bounded(item.id,200)&&bounded(item.title,255)&&Array.isArray(item.tree)&&item.tree.length<=200&&item.tree.every(entry=>!!entry&&bounded(entry.name,255)&&typeof entry.folder==='boolean')&&Array.isArray(item.files)&&item.files.length>0&&item.files.length<=100&&item.files.some(file=>file&&file.minVersion===undefined)&&new Set(item.files.map(file=>file?.id)).size===item.files.length&&item.files.every(file=>!!file&&bounded(file.id,200)&&bounded(file.path,500)&&typeof file.content==='string'&&file.content.length<=32000&&['typescript','markdown','text'].includes(file.language)&&bounded(file.notice,1000)&&(file.embeddedNotice===undefined||bounded(file.embeddedNotice,1000))&&(file.minVersion===undefined||Number.isSafeInteger(file.minVersion)&&file.minVersion>0))&&(item.commits===undefined||Array.isArray(item.commits)&&item.commits.length<=100&&item.commits.every(commit=>!!commit&&bounded(commit.hash,64)&&bounded(commit.author,200)&&Number.isSafeInteger(commit.created)&&commit.created>=0&&(commit.artifactVersion===undefined||Number.isSafeInteger(commit.artifactVersion)&&commit.artifactVersion>0)&&(commit.message===undefined||typeof commit.message==='string'&&commit.message.length<=500)))
}
export function projectCodeDetail(detail:RecordedTraceDetail|undefined):detail is Extract<RecordedTraceDetail,{kind:'file'}>&{workspace:ProjectCodeWorkspace} {
 return detail?.kind==='file'&&validProjectCodeWorkspace(detail.workspace)
}

/** A captured file can open only the project version it actually came from. */
export function projectCodeArtifact(detail:RecordedTraceDetail|undefined,artifact:Artifact|undefined):artifact is Artifact {
 return projectCodeDetail(detail)&&!!artifact&&artifact.projectCode?.id===detail.workspace.id&&(detail.workspaceVersion===undefined||artifact.version===detail.workspaceVersion)
}

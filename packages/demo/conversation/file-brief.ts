import type {Snapshot} from '../model'
import {sameAttachment} from '../attachments'
import {attachmentDetail,identifiedAttachmentSelection,type AttachmentSelection} from './attachment-reader'
import {recordedFileKey,recordedFileRecord,validRecordedFileIdentity,type RecordedFileIdentity} from './file-record'
import {timelineFullTime} from './timeline-time'
import {text} from '../i18n'

export type FileBriefDetail=
 | {kind:'pasted'}
 | {kind:'local';updatedAt?:number}
 | {kind:'skill';owner:'official'|'team'|'personal';updatedAt?:number;creator?:string}
 | {kind:'editable';state:'saved'|'saving'|'error'|'running'|'running-while-editing'|'outdated'|'idle';location:'local'|'cloud';updatedAt?:number;latest?:RecordedFileIdentity}
export interface FileBriefRecord extends RecordedFileIdentity {detail:FileBriefDetail;simulated:true}
const validTime=(value:unknown)=>value===undefined||typeof value==='number'&&Number.isSafeInteger(value)&&value>0&&value<=8640000000000000
const validName=(value:unknown)=>typeof value==='string'&&!!value.trim()&&value.length<=200
export function validFileBriefs(value:unknown):value is FileBriefRecord[]{
 if(!Array.isArray(value)||value.length>1000)return false
 const seen=new Set<string>()
 for(const item of value){
  if(!validRecordedFileIdentity(item))return false
  const record=item as FileBriefRecord,detail=record.detail
  if(Object.keys(record).some(key=>!['taskId','attempt','fileId','origin','file','detail','simulated'].includes(key))||record.simulated!==true||!detail||typeof detail!=='object'||Array.isArray(detail))return false
  if(detail.kind==='pasted'){if(Object.keys(detail).some(key=>key!=='kind'))return false}
  else if(detail.kind==='local'){if(Object.keys(detail).some(key=>!['kind','updatedAt'].includes(key))||!validTime(detail.updatedAt))return false}
  else if(detail.kind==='skill'){if(Object.keys(detail).some(key=>!['kind','owner','updatedAt','creator'].includes(key))||!['official','team','personal'].includes(detail.owner)||!validTime(detail.updatedAt)||detail.creator!==undefined&&!validName(detail.creator))return false}
  else if(detail.kind==='editable'){if(Object.keys(detail).some(key=>!['kind','state','location','updatedAt','latest'].includes(key))||!['saved','saving','error','running','running-while-editing','outdated','idle'].includes(detail.state)||!['local','cloud'].includes(detail.location)||!validTime(detail.updatedAt)||detail.latest!==undefined&&(detail.state!=='outdated'||!validRecordedFileIdentity(detail.latest)||Object.keys(detail.latest).some(key=>!['taskId','attempt','fileId','origin','file'].includes(key))))return false}
  else return false
  const key=recordedFileKey(record);if(seen.has(key))return false;seen.add(key)
 }
 return true
}
/** Use explicit, scoped local records only; a filename never implies save or skill status. */
export function recordedFileBrief(data:Snapshot,scope:string,selection?:AttachmentSelection){
 const record=recordedFileRecord(data,scope,selection,data.fileBriefs)
 if(!record)return
 const current=identifiedAttachmentSelection(data,scope,selection),detail=record.detail
 const target=detail.kind==='editable'&&detail.state==='outdated'?detail.latest:undefined
 const same=target&&current&&target.taskId===current.taskId&&target.attempt===current.attempt&&target.fileId===current.fileId&&target.origin===current.origin
 const resolved=target&&attachmentDetail(data,scope,target)
 const latest=target&&current&&!same&&resolved&&sameAttachment(target.file,resolved.file)?{taskId:target.taskId,attempt:target.attempt,fileId:target.fileId,origin:target.origin}:undefined
 return {record,latest}
}
export function fileBriefText(detail:FileBriefDetail):string{
 if(detail.kind==='pasted')return text('fileBriefAutosave')
 if(detail.kind==='skill'){
  const parts=[detail.owner==='official'?text('fileBriefOfficial'):detail.owner==='team'?text('fileBriefTeam'):'']
  if(detail.updatedAt)parts.push(text('fileBriefUpdated').replace('{time}',timelineFullTime(detail.updatedAt)))
  if(detail.owner==='team'&&detail.creator)parts.push(text('fileBriefAddedBy').replace('{name}',detail.creator))
  return parts.filter(Boolean).join(' · ')
 }
 if(detail.kind==='local')return detail.updatedAt?text('fileBriefModified').replace('{time}',timelineFullTime(detail.updatedAt)):''
 if(detail.state==='outdated')return text('fileBriefLatest')
 if(detail.state==='idle')return detail.updatedAt?text('fileBriefModified').replace('{time}',timelineFullTime(detail.updatedAt)):''
 return text(detail.state==='saved'?'fileBriefSaved':detail.state==='saving'?'fileBriefSaving':detail.state==='error'?'fileBriefError':detail.state==='running-while-editing'?'fileBriefRunningEditing':'fileBriefRunning')
}

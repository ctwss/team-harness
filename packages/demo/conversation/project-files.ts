import {conversationInfo} from '../collaboration'
import {sameAttachment} from '../attachments'
import type {Snapshot} from '../model'
import {attachmentDetail,identifiedAttachmentSelection,type AttachmentSelection} from './attachment-reader'
import {recordedFileKey,validRecordedFileIdentity,type RecordedFileIdentity} from './file-record'

/** Independent complete text copies for the local demo; never a remote project write. */
export interface ProjectFileCopy extends RecordedFileIdentity {projectId:string;savedAt:number;simulated:true}
export type ProjectFileSaveState='none'|'available'|'saved'|'unavailable'
const key=(item:ProjectFileCopy)=>JSON.stringify([item.projectId,recordedFileKey(item)])

export function validProjectFileCopies(value:unknown):value is ProjectFileCopy[]{
 if(!Array.isArray(value)||value.length>200)return false
 const seen=new Set<string>()
 for(const item of value){
  if(!validRecordedFileIdentity(item))return false
  const record=item as ProjectFileCopy
  if(Object.keys(record).some(field=>!['projectId','taskId','attempt','fileId','origin','file','savedAt','simulated'].includes(field))||typeof record.projectId!=='string'||!record.projectId.trim()||record.projectId.length>240||!Number.isSafeInteger(record.savedAt)||record.savedAt<1||record.simulated!==true||record.file.reconstructedText!==true)return false
  const identity=key(record);if(seen.has(identity))return false;seen.add(identity)
 }
 return true
}

export function projectFileCopies(data:Snapshot,scope:string):ProjectFileCopy[]{
 const projectId=conversationInfo(data,scope)?.projectId
 return projectId?(data.projectFileCopies??[]).filter(record=>record.projectId===projectId):[]
}

export function projectFileSaveState(data:Snapshot,scope:string,selection:AttachmentSelection|undefined):ProjectFileSaveState{
 const projectId=conversationInfo(data,scope)?.projectId
 if(!projectId)return 'none'
 const identified=identifiedAttachmentSelection(data,scope,selection),file=attachmentDetail(data,scope,identified)?.file
 if(!identified?.origin||!file)return 'unavailable'
 const existing=(data.projectFileCopies??[]).find(record=>record.projectId===projectId&&record.taskId===identified.taskId&&record.attempt===identified.attempt&&record.fileId===identified.fileId&&record.origin===identified.origin)
 if(existing)return sameAttachment(existing.file,file)?'saved':'unavailable'
 return file.reconstructedText===true&&(data.projectFileCopies?.length??0)<200?'available':'unavailable'
}

export function saveProjectFileCopy(data:Snapshot,scope:string,projectId:string,selection:AttachmentSelection,savedAt:number):void{
 if(conversationInfo(data,scope)?.projectId!==projectId||projectFileSaveState(data,scope,selection)!=='available'||!Number.isSafeInteger(savedAt)||savedAt<1)throw new Error('Project file unavailable or changed')
 const identified=identifiedAttachmentSelection(data,scope,selection)!,file=attachmentDetail(data,scope,identified)!.file
 data.projectFileCopies??=[]
 data.projectFileCopies.push({projectId,taskId:identified.taskId,attempt:identified.attempt,fileId:identified.fileId,origin:identified.origin!,file:structuredClone(file),savedAt,simulated:true})
}

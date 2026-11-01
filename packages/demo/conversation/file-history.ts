import type {Snapshot} from '../model'
import {validateReadyAttachments,type ChatAttachment} from '../attachments'
import {conversationScopes,latestTask} from '../collaboration'
import type {AttachmentSelection} from './attachment-reader'
import {recordedFileKey,recordedFileRecord,validRecordedFileIdentity,type RecordedFileIdentity} from './file-record'

export interface FileHistoryVersion {id:string;createdAt:number;author:string;file:ChatAttachment}
export interface FileHistoryRecord extends RecordedFileIdentity {
 status:'ready'|'loading'|'error';canRestore:boolean;changed:boolean;currentVersionId?:string;versions:FileHistoryVersion[];simulated:true
}
export type FileHistoryCommand={type:'retry'}|{type:'restore';versionId:string;expectedHead:string}
const name=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
const timestamp=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>0&&value<=8640000000000000
export function validFileHistories(value:unknown):value is FileHistoryRecord[]{
 if(!Array.isArray(value)||value.length>1000)return false
 const seen=new Set<string>()
 for(const item of value){
  if(!validRecordedFileIdentity(item))return false
  const record=item as FileHistoryRecord
  if(Object.keys(record).some(key=>!['taskId','attempt','fileId','origin','file','status','canRestore','changed','currentVersionId','versions','simulated'].includes(key))||!['ready','loading','error'].includes(record.status)||typeof record.canRestore!=='boolean'||typeof record.changed!=='boolean'||record.simulated!==true||!Array.isArray(record.versions)||record.versions.length>100||record.currentVersionId!==undefined&&!name(record.currentVersionId,240))return false
  const ids=new Set<string>(),fileIds=new Set<string>()
  for(const [index,version] of record.versions.entries()){
   if(!version||typeof version!=='object'||Array.isArray(version)||Object.keys(version).some(key=>!['id','createdAt','author','file'].includes(key))||!name(version.id,240)||ids.has(version.id)||!timestamp(version.createdAt)||!name(version.author,200)||index>0&&record.versions[index-1].createdAt<version.createdAt||!version.file||version.file.id===record.fileId||fileIds.has(version.file.id)||!version.file.reconstructedText||typeof version.file.type!=='string'||typeof version.file.name!=='string'||!version.file.type.startsWith('text/')||version.file.type==='text/html'||/\.(html?|zip|docx|xlsx|pptx)$/i.test(version.file.name))return false
   try{validateReadyAttachments([version.file])}catch{return false}
   ids.add(version.id);fileIds.add(version.file.id)
  }
  if(record.versions.length?!record.currentVersionId||!ids.has(record.currentVersionId):record.currentVersionId!==undefined)return false
  const key=recordedFileKey(record);if(seen.has(key))return false;seen.add(key)
 }
 return true
}
export function recordedFileHistory(data:Snapshot,scope:string,selection:AttachmentSelection|undefined){return recordedFileRecord(data,scope,selection,data.fileHistories)}
export function fileHistoryVersion(record:FileHistoryRecord|undefined,id?:string){return record?.status==='ready'?record.versions.find(item=>item.id===(id??record.currentVersionId)):undefined}
/** The latest task in the whole conversation controls restoration, even when reading an old turn. */
export function fileHistoryRunning(data:Snapshot,scope:string){
 const scopes=conversationScopes(data.tasks),root=scopes.get(scope)??scope,latest=latestTask(data.tasks.filter(task=>scopes.get(task.id)===root))
 return !latest||['queued','running'].includes(latest.status)
}
/** Restoration appends a local copy; existing version records never change. */
export function applyFileHistoryCommand(data:Snapshot,scope:string,selection:AttachmentSelection,command:FileHistoryCommand,newId:string,now:number,author:string):void{
 const record=recordedFileHistory(data,scope,selection)
 if(!record)throw new Error('File history unavailable')
 if(command.type==='retry'){if(record.status!=='error')throw new Error('File history unavailable');record.status='ready';return}
 const version=record.versions.find(item=>item.id===command.versionId),head=record.versions[0]
 if(command.type!=='restore'||record.status!=='ready'||!record.canRestore||fileHistoryRunning(data,scope)||!head||record.versions.length>=100||record.currentVersionId!==command.expectedHead||command.versionId===command.expectedHead||!version||!name(newId,220)||record.versions.some(item=>item.id===newId||item.file.id===newId+'-file')||!timestamp(now)||!name(author,200)||head.createdAt>=8640000000000000)throw new Error('File history unavailable or changed')
 const copied=structuredClone(version.file) as ChatAttachment
 record.versions.unshift({id:newId,createdAt:Math.max(now,head.createdAt+1),author,file:{...copied,id:newId+'-file'}})
 record.currentVersionId=newId;record.changed=true
}

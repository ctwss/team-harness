import type {Snapshot} from '../model'
import type {AttachmentSelection} from './attachment-reader'
import {recordedFileKey,recordedFileRecord,validRecordedFileIdentity,type RecordedFileIdentity} from './file-record'

/** Explicit local demo policy. It never represents a real share or access grant. */
export type FileShareScope='task'|'team'|'public'
export interface FileShareRecord extends RecordedFileIdentity {
 owner:boolean;teamAccount:boolean;maxScope:FileShareScope;scope:FileShareScope
 status:'ready'|'loading'|'error'|'blocked';simulated:true
}
export type FileShareCommand={type:'scope';expected:FileShareScope;value:FileShareScope}|{type:'retry'}
const scopes:FileShareScope[]=['task','team','public']
export function fileShareScopes(record:FileShareRecord):FileShareScope[]{
 return scopes.filter(scope=>scopes.indexOf(scope)<=scopes.indexOf(record.maxScope)&&(scope!=='team'||record.teamAccount))
}
export function validFileShares(value:unknown):value is FileShareRecord[]{
 if(!Array.isArray(value)||value.length>1000)return false
 const seen=new Set<string>()
 for(const item of value){
  if(!validRecordedFileIdentity(item))return false
  const record=item as FileShareRecord
  if(Object.keys(record).some(key=>!['taskId','attempt','fileId','origin','file','owner','teamAccount','maxScope','scope','status','simulated'].includes(key))||typeof record.owner!=='boolean'||typeof record.teamAccount!=='boolean'||!scopes.includes(record.maxScope)||!scopes.includes(record.scope)||!['ready','loading','error','blocked'].includes(record.status)||record.simulated!==true||!fileShareScopes(record).includes(record.scope)||!record.teamAccount&&record.maxScope==='team')return false
  const key=recordedFileKey(record);if(seen.has(key))return false;seen.add(key)
 }
 return true
}

/** No policy is inferred for a legacy file or an ambiguous attachment identity. */
export function recordedFileShare(data:Snapshot,scope:string,selection:AttachmentSelection|undefined):FileShareRecord|undefined{
 return recordedFileRecord(data,scope,selection,data.fileShares)
}
export function applyFileShareCommand(data:Snapshot,scope:string,selection:AttachmentSelection,command:FileShareCommand):void{
 const record=recordedFileShare(data,scope,selection)
 if(!record?.owner)throw new Error('File share unavailable')
 if(command.type==='retry'){
  if(record.status!=='error')throw new Error('File share unavailable')
  record.status='ready';return
 }
 if(command.type!=='scope'||record.status!=='ready'||record.scope!==command.expected||!fileShareScopes(record).includes(command.value))throw new Error('File share unavailable or changed')
 record.scope=command.value
}

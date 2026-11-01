import type {Snapshot} from '../model'
import type {AttachmentSelection} from './attachment-reader'
import {recordedFileKey,recordedFileRecord,validRecordedFileIdentity,type RecordedFileIdentity} from './file-record'

/** A favorite belongs to a local demo file, never a real account or library. */
export interface FileFavoriteRecord extends RecordedFileIdentity {favorite:boolean;canChange:boolean;simulated:true}
export function validFileFavorites(value:unknown):value is FileFavoriteRecord[]{
 if(!Array.isArray(value)||value.length>1000)return false
 const seen=new Set<string>()
 for(const item of value){
  if(!validRecordedFileIdentity(item))return false
  const record=item as FileFavoriteRecord
  if(Object.keys(record).some(key=>!['taskId','attempt','fileId','origin','file','favorite','canChange','simulated'].includes(key))||typeof record.favorite!=='boolean'||typeof record.canChange!=='boolean'||record.simulated!==true)return false
  const key=recordedFileKey(record);if(seen.has(key))return false;seen.add(key)
 }
 return true
}
export function recordedFileFavorite(data:Snapshot,scope:string,selection:AttachmentSelection|undefined){return recordedFileRecord(data,scope,selection,data.fileFavorites)}
export function toggleFileFavorite(data:Snapshot,scope:string,selection:AttachmentSelection,expected:boolean):void{
 const record=recordedFileFavorite(data,scope,selection)
 if(!record?.canChange||record.favorite!==expected)throw new Error('File favorite unavailable or changed')
 record.favorite=!record.favorite
}

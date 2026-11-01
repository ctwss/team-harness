import {developmentSource} from '../development'
import type {Artifact} from '../model'
import {attachmentReady,validateReadyAttachments,type ChatAttachment} from '../attachments'
import {localFile} from './local-files'

export const MAX_ARCHIVE_FILES=1000
export type RecordedDownload={key:string;kind:'artifact';artifact:Artifact}|{key:string;kind:'upload';file:ChatAttachment}|{key:string;kind:'reply';file:ChatAttachment;taskTitle:string;attempt:number}
export function artifactMarkdown(artifact:Artifact){return '# '+artifact.title+'\n\n'+artifact.content+(artifact.development?'\n\n```js\n'+developmentSource(artifact.development)+'\n```':'')}
function save(bytes:BlobPart,name:string,type:string){
 const url=URL.createObjectURL(new Blob([bytes],{type})),link=document.createElement('a')
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
/** Exports the saved generated content; uploaded originals are never reconstructed from excerpts. */
export function downloadArtifact(artifact:Artifact):void{save(artifactMarkdown(artifact),'team-harness-'+artifact.id+'.md','text/markdown;charset=utf-8')}
/** A plan download contains only the text recorded in this local mock event. */
export function downloadPlanText(content:string,path:string):void {
 if(!content)throw new Error('No recorded plan content')
 const base=path.split(/[\\/]/).filter(Boolean).at(-1)||'plan.md',name=base.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-')
 save(content,name.toLowerCase().endsWith('.md')?name:name+'.md','text/markdown;charset=utf-8')
}
/** Only complete, explicitly reconstructed local text can be downloaded from an attachment. */
export function downloadReconstructedAttachment(file:ChatAttachment):void {
 validateReadyAttachments([file])
 if(!file.reconstructedText||file.excerpt===undefined)throw new Error('Attachment is only a preview')
 save(file.excerpt,file.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-'),file.type+';charset=utf-8')
}
/** The original local media can be downloaded only while its File is still in this tab. */
export function downloadLocalAttachment(file:ChatAttachment,original:File):void {
 validateReadyAttachments([file])
 if(original.name!==file.name||original.size!==file.size||(original.type||'text/plain')!==file.type)throw new Error('Local attachment is unavailable')
 save(original,file.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-'),file.type||'application/octet-stream')
}
/** A reader can only offer bytes retained in this tab or a complete reconstructed text. */
export function attachmentDownloadKind(file:ChatAttachment):'original'|'reconstructed'|undefined {
 if(!attachmentReady(file))return
 return localFile(file)?'original':file.reconstructedText&&file.excerpt!==undefined?'reconstructed':undefined
}
export function downloadAvailableAttachment(file:ChatAttachment):void {
 const original=localFile(file)
 if(original)return downloadLocalAttachment(file,original)
 if(attachmentDownloadKind(file)==='reconstructed')return downloadReconstructedAttachment(file)
 throw new Error('Local attachment is unavailable')
}
function crc32(bytes:Uint8Array){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^0xffffffff)>>>0}
/** ZIP stored entries, UTF-8 names, CRC32 and central directory; no compression dependency. */
export function recordedFileArchive(items:RecordedDownload[]):Uint8Array<ArrayBuffer>{
 if(!items.length||items.length>MAX_ARCHIVE_FILES||new Set(items.map(item=>item.key)).size!==items.length)throw new Error('Invalid file selection')
 const encoder=new TextEncoder(),parts:Uint8Array[]=[],directory:Uint8Array[]=[];let offset=0,centralSize=0
 items.forEach((item,index)=>{
  let filename:string,content:string
  if(item.kind==='artifact'){filename=item.artifact.title.slice(0,80)+'-v'+item.artifact.version+'.md';content=artifactMarkdown(item.artifact)}
  else {validateReadyAttachments([item.file]);if(!item.file.reconstructedText||item.file.excerpt===undefined)throw new Error('Attachment is only a preview');filename=item.file.name;content=item.file.excerpt}
  const name=encoder.encode(String(index+1).padStart(3,'0')+'-'+filename.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-')),body=encoder.encode(content),crc=crc32(body)
  const header=new Uint8Array(30+name.length),h=new DataView(header.buffer)
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,33,true);h.setUint32(14,crc,true);h.setUint32(18,body.length,true);h.setUint32(22,body.length,true);h.setUint16(26,name.length,true);header.set(name,30)
  const central=new Uint8Array(46+name.length),c=new DataView(central.buffer)
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,body.length,true);c.setUint32(24,body.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);central.set(name,46)
  parts.push(header,body);directory.push(central);offset+=header.length+body.length;centralSize+=central.length
 })
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,items.length,true);e.setUint16(10,items.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true)
 const result=new Uint8Array(offset+centralSize+22);let cursor=0;for(const part of [...parts,...directory,end]){result.set(part,cursor);cursor+=part.length}return result
}
/** Existing artifact callers retain their generated Markdown archive format. */
export function artifactArchive(artifacts:Artifact[]):Uint8Array<ArrayBuffer>{if(!artifacts.length||artifacts.length>MAX_ARCHIVE_FILES)throw new Error('Invalid artifact selection');return recordedFileArchive(artifacts.map((artifact,index)=>({key:String(index),kind:'artifact',artifact})))}
export function downloadArtifacts(artifacts:Artifact[]){save(artifactArchive(artifacts),'team-harness-delivery.zip','application/zip')}
export function downloadRecordedFiles(items:RecordedDownload[]){save(recordedFileArchive(items),'team-harness-delivery.zip','application/zip')}

import {developmentSource} from '../development'
import type {Artifact} from '../model'

export function artifactMarkdown(artifact:Artifact){return '# '+artifact.title+'\n\n'+artifact.content+(artifact.development?'\n\n```js\n'+developmentSource(artifact.development)+'\n```':'')}
function save(bytes:BlobPart,name:string,type:string){
 const url=URL.createObjectURL(new Blob([bytes],{type})),link=document.createElement('a')
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
/** Exports the saved generated content; uploaded originals are never reconstructed from excerpts. */
export function downloadArtifact(artifact:Artifact):void{save(artifactMarkdown(artifact),'team-harness-'+artifact.id+'.md','text/markdown;charset=utf-8')}
function crc32(bytes:Uint8Array){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^0xffffffff)>>>0}
/** ZIP stored entries, UTF-8 names, CRC32 and central directory; no compression dependency. */
export function artifactArchive(artifacts:Artifact[]):Uint8Array<ArrayBuffer>{
 if(!artifacts.length||artifacts.length>1000)throw new Error('Invalid artifact selection')
 const encoder=new TextEncoder(),parts:Uint8Array[]=[],directory:Uint8Array[]=[];let offset=0,centralSize=0
 artifacts.forEach((artifact,index)=>{
  const name=encoder.encode(String(index+1).padStart(3,'0')+'-'+artifact.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').slice(0,80)+'-v'+artifact.version+'.md'),body=encoder.encode(artifactMarkdown(artifact)),crc=crc32(body)
  const header=new Uint8Array(30+name.length),h=new DataView(header.buffer)
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,33,true);h.setUint32(14,crc,true);h.setUint32(18,body.length,true);h.setUint32(22,body.length,true);h.setUint16(26,name.length,true);header.set(name,30)
  const central=new Uint8Array(46+name.length),c=new DataView(central.buffer)
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,body.length,true);c.setUint32(24,body.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);central.set(name,46)
  parts.push(header,body);directory.push(central);offset+=header.length+body.length;centralSize+=central.length
 })
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,artifacts.length,true);e.setUint16(10,artifacts.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true)
 const result=new Uint8Array(offset+centralSize+22);let cursor=0;for(const part of [...parts,...directory,end]){result.set(part,cursor);cursor+=part.length}return result
}
export function downloadArtifacts(artifacts:Artifact[]){save(artifactArchive(artifacts),'team-harness-delivery.zip','application/zip')}

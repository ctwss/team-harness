import {BlobReader,ZipReader,type FileEntry} from '@zip.js/zip.js/index-native.js'
import type {ArchiveNode} from './archive-tree'
export type {ArchiveNode} from './archive-tree'
export type ArchiveContent={kind:'text';text:string}|{kind:'image';blob:Blob}
export interface ArchivePreview {tree:ArchiveNode[];truncated:boolean;skipped:number;read:(path:string,signal?:AbortSignal)=>Promise<ArchiveContent>}
const MAX_ENTRIES=500,MAX_MEMBER=2*1024*1024
const textExtensions=new Set(['txt','md','markdown','json','csv','ts','tsx','js','jsx','py','go','rs','html','css','xml','rels','yaml','yml','sh','log','tex'])
const imageTypes:Record<string,string>={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp'}

/** Read a bounded, local ZIP directory without writing paths to the host filesystem. */
export async function openArchive(file:File):Promise<ArchivePreview> {
 const reader=new ZipReader(new BlobReader(file),{useWebWorkers:false,strictness:'strict'})
 const roots:ArchiveNode[]=[],nodes=new Map<string,ArchiveNode>(),entries=new Map<string,FileEntry>()
 let count=0,skipped=0,truncated=false
 try{
  for await(const entry of reader.getEntriesGenerator()){
   if(++count>MAX_ENTRIES){truncated=true;break}
   const raw=entry.filename,parts=raw.endsWith('/')?raw.slice(0,-1).split('/'):raw.split('/')
   if(!raw||raw.length>1024||raw.startsWith('/')||raw.includes('\\')||/[\x00-\x1f\x7f:]/.test(raw)||parts.some(part=>!part||part==='.'||part==='..')||entry.symlink){skipped++;continue}
   const path=parts.join('/'),existing=nodes.get(path)
   if(existing&&(!existing.directory||!entry.directory)){skipped++;continue}
   let conflict=false,parentPath=''
   for(const part of parts.slice(0,-1)){parentPath=parentPath?parentPath+'/'+part:part;if(nodes.get(parentPath)&&!nodes.get(parentPath)!.directory){conflict=true;break}}
   if(conflict){skipped++;continue}
   let parent:ArchiveNode|undefined,current=''
   for(let index=0;index<parts.length;index++){
    current=current?current+'/'+parts[index]:parts[index]
    let node=nodes.get(current)
    if(!node){node={path:current,name:parts[index],directory:index<parts.length-1||entry.directory,children:[]};nodes.set(current,node);(parent?parent.children:roots).push(node)}
    parent=node
   }
   if(!entry.directory)entries.set(path,entry)
  }
 }finally{await reader.close()}
 const sort=(list:ArchiveNode[])=>{list.sort((a,b)=>Number(b.directory)-Number(a.directory)||a.name.localeCompare(b.name));for(const node of list)sort(node.children)}
 sort(roots)
 async function read(path:string,signal?:AbortSignal):Promise<ArchiveContent>{
  const entry=entries.get(path)
  if(!entry)throw new Error('压缩包成员不存在')
  if(entry.encrypted)throw new Error('加密成员暂不支持预览')
  if(!Number.isSafeInteger(entry.uncompressedSize)||entry.uncompressedSize>MAX_MEMBER)throw new Error('成员超过本地预览大小限制')
  const extension=path.toLowerCase().split('.').at(-1)??'',mime=imageTypes[extension]
  if(!mime&&!textExtensions.has(extension))throw new Error('此成员类型暂不支持预览')
  let size=0;const chunks:Uint8Array[]=[]
  const writer=new WritableStream<Uint8Array>({write(chunk){size+=chunk.byteLength;if(size>MAX_MEMBER)throw new Error('成员超过本地预览大小限制');chunks.push(chunk.slice())}})
  await entry.getData(writer,{signal,checkCrc32:true,checkOverlappingEntry:true,strictness:'strict',useWebWorkers:false})
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
  if(mime)return {kind:'image',blob:new Blob([bytes],{type:mime})}
  try{return {kind:'text',text:new TextDecoder('utf-8',{fatal:true}).decode(bytes)}}catch{throw new Error('成员不是可读取的 UTF-8 文本')}
 }
 return {tree:roots,truncated,skipped,read}
}

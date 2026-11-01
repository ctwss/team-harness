import assert from 'node:assert/strict'
import {BlobReader,BlobWriter,ZipReader} from '@zip.js/zip.js/index-native.js'
import {canvasImageArchive} from '../packages/demo/browser/image-canvas-archive.ts'

const files=[new File(['first'],'receipt.png',{type:'image/png'}),new File(['second'],'receipt.png',{type:'image/png'}),new File(['third'],'../trip.png',{type:'image/png'}),new File(['fourth'],'..',{type:'image/png'})]
const archive=await canvasImageArchive(files),reader=new ZipReader(new BlobReader(archive),{useWebWorkers:false})
try{
 const entries=await reader.getEntries()
 assert.deepEqual(entries.map(entry=>entry.filename),['receipt.png','receipt (2).png','..-trip.png','image'],'duplicate and path-like names cannot overwrite entries or create folders')
 const contents=[]
 for(const entry of entries){assert.ok(!entry.directory&&entry.getData);contents.push(await (await entry.getData(new BlobWriter())).text())}
 assert.deepEqual(contents,['first','second','third','fourth'],'each archive entry contains its actual original bytes')
}finally{await reader.close()}
await assert.rejects(()=>canvasImageArchive(files.slice(0,1)),'a single image is not treated as a multi-image archive')
await assert.rejects(()=>canvasImageArchive([files[0],new File(['x'],'x.txt',{type:'text/plain'})]),'non-image content is rejected')
const abort=new AbortController();abort.abort()
await assert.rejects(()=>canvasImageArchive(files,abort.signal),'an abandoned archive operation does not produce a successful download')
console.log('PASS image canvas archive preserves originals, duplicate names and scope cancellation')

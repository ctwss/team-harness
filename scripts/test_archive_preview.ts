import assert from 'node:assert/strict'
import {File} from 'node:buffer'
import {BlobWriter,TextReader,Uint8ArrayReader,ZipWriter} from '@zip.js/zip.js/index-native.js'
import {openArchive} from '../packages/demo/browser/archive-preview'
import {visibleArchiveNodes} from '../packages/demo/browser/archive-tree'
import {readChatFiles} from '../packages/demo/browser/files'
import {localFile} from '../packages/demo/browser/local-files'
import {attachmentReaderKind} from '../packages/demo/attachments'

const writer=new ZipWriter(new BlobWriter('application/zip'),{useWebWorkers:false})
await writer.add('docs/readme.md',new TextReader('本地文档'))
await writer.add('docs/large.txt',new Uint8ArrayReader(new Uint8Array(2*1024*1024+1)))
await writer.add('image.png',new Uint8ArrayReader(Uint8Array.from([137,80,78,71])))
const zip=new File([await writer.close()],'example.zip',{type:'application/zip',lastModified:200}) as unknown as globalThis.File
const [record]=await readChatFiles([zip]);assert.equal(localFile(record),zip);assert.equal(attachmentReaderKind(record),'archive')
const archive=await openArchive(zip)
assert.equal(archive.skipped,0)
assert.deepEqual(archive.tree.map(node=>node.name),['docs','image.png'])
assert.deepEqual(visibleArchiveNodes(archive.tree,new Set(['docs'])).map(row=>row.node.path),['docs','docs/large.txt','docs/readme.md','image.png'])
assert.deepEqual(await archive.read('docs/readme.md'),{kind:'text',text:'本地文档'})
assert.equal((await archive.read('image.png')).kind,'image')
await assert.rejects(archive.read('docs/large.txt'),/大小限制/)
await assert.rejects(archive.read('../escape.txt'),/不存在/)
const unsafeWriter=new ZipWriter(new BlobWriter('application/zip'),{useWebWorkers:false});await unsafeWriter.add('../escape.txt',new TextReader('untrusted'))
await assert.rejects(openArchive(new File([await unsafeWriter.close()],'unsafe.zip',{type:'application/zip'}) as unknown as globalThis.File),'ambiguous or unsafe archives are rejected')
await assert.rejects(openArchive(new File(['broken'],'broken.zip',{type:'application/zip'}) as unknown as globalThis.File))
console.log('PASS local ZIP: nested entries, bounded reads, rejected paths and malformed archive')

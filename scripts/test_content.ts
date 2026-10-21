import assert from 'node:assert/strict'
import {DemoModel,readPortableArtifact} from '../packages/demo/model'
import {documentBlocks,contentDiff,artifactComparison,validDocumentRange} from '../packages/demo/artifacts/content'
import {latestArtifactFamilies} from '../packages/demo/artifacts/queries'
import {documentReference,validReferences,resolveReferences} from '../packages/demo/conversation/context'
import {submissionSnapshot} from '../packages/demo/browser/composers'
import {conversationData,dataRows} from '../packages/demo/conversation/data-view'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {readChatFiles,readChatFilesPartial} from '../packages/demo/browser/files'
import {imageFile} from '../packages/demo/browser/image-files'
import {File} from 'node:buffer'

const source='# Heading\n\nFirst paragraph\n\n```ts\nconst x=1\n\nconst y=2\n```\n\nLast paragraph'
const blocks=documentBlocks(source)
assert.equal(blocks.length,4)
assert.ok(blocks[2].text.includes('const x=1\n\nconst y=2'))
for(const block of blocks)assert.equal(source.slice(block.range.start,block.range.end).trimEnd(),block.text.trimEnd())
assert.deepEqual(documentBlocks(''),[])
for(const range of [{start:-1,end:2},{start:0,end:601},{start:2,end:2},{start:0.5,end:2},{start:0,end:Infinity}])assert.equal(validDocumentRange(range),false)
assert.deepEqual(contentDiff('a\nb\nc','a\nx\nc').lines,[{kind:'same',text:'a',before:1,after:1},{kind:'remove',text:'b',before:2},{kind:'add',text:'x',after:2},{kind:'same',text:'c',before:3,after:3}])
assert.equal(contentDiff('x\n'.repeat(1000),'x').truncated,true)
assert.ok(contentDiff('same','same').lines.every(line=>line.kind==='same'))
let now=20000
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false,false)
const root=await model.create('编写一份产品说明文档')
now+=8100;model.advance()
const document=model.getSnapshot().artifacts[0],range=documentBlocks(document.content)[0].range
const reference=documentReference(model.getSnapshot(),document,range)
assert.equal(reference.summary,document.content.slice(range.start,range.end))
assert.deepEqual(resolveReferences(model.getSnapshot(),root,[reference]),[document])
assert.equal(validReferences([{...reference,anchor:{page:'home',element:'home.title'}}]),false)
assert.throws(()=>documentReference(model.getSnapshot(),document,{start:0,end:document.content.length+1}))
assert.throws(()=>resolveReferences(model.getSnapshot(),root,[{...reference,summary:'tampered'}]))
const frozen=submissionSnapshot({draft:'调整这一段',attachments:[],references:[reference]})
frozen.references![0].range!.start++
assert.equal(reference.range!.start,range.start,'submitted range never shares mutable draft state')
const next=await model.converse(root,'修改文档并补充说明','developer','workstation',[],[],[reference])
now+=8100;model.advance()
const updated=model.getSnapshot().artifacts[0]
assert.equal(updated.previousArtifactId,document.id)
assert.equal(artifactComparison(model.getSnapshot(),updated)?.previous.id,document.id)
assert.equal(artifactComparison(model.getSnapshot(),document),undefined)
const shared=await model.share(updated.id)
assert.deepEqual(readPortableArtifact(JSON.stringify(model.getSnapshot().shares.find(s=>s.id===shared)!.artifact))?.references,[reference])
assert.equal(new DemoModel(storage,()=>now,false,false).getSnapshot().tasks.find(t=>t.id===next)?.references?.[0].range?.start,range.start)
const csv={id:'csv',name:'sales.csv',type:'text/csv',size:40,excerpt:'渠道,金额\n"搜索,自然",20\n推荐,40\n"跨\n行",10'}
csv.size=new TextEncoder().encode(csv.excerpt).length
const data=conversationData([csv])!
assert.deepEqual(data.rows,[['搜索,自然','20'],['推荐','40'],['跨\n行','10']])
assert.equal(data.numeric,true)
assert.deepEqual(conversationData([{...csv,size:10000,excerpt:'a,b\ncomplete,20\npartial,1'}])?.rows,[['complete','20']], 'never chart a truncated trailing value')
assert.deepEqual(conversationData([{...csv,size:10000,excerpt:'a,b\ncomplete,20\n"quoted\ntail,1'}])?.rows,[['complete','20']], 'quoted excerpt tails retain earlier complete records')
assert.equal(conversationData([{...csv,size:10000,excerpt:'a,b\ncomplete,20\n"quoted\ntail,1'}])?.limited,true)
assert.equal(conversationData([{...csv,size:0,excerpt:'a,b\ncomplete,20\n"unclosed,1'}]),undefined,'an unclosed field in a complete file is malformed')
assert.deepEqual(dataRows(data,true).map(row=>row[1]),['40','20','10'])
assert.equal(data.rows[0][1],'20','sorting never mutates source order')
assert.equal(conversationData([{...csv,size:0,excerpt:'a,b\n"unfinished,2'}]),undefined)
assert.equal(conversationData([{...csv,size:0,excerpt:'a,b\n1,2,3'}]),undefined)
assert.equal(conversationData([{...csv,size:0,excerpt:'a,b\ntext,-1'}])?.numeric,false)
assert.equal(conversationData([{...csv,size:0,excerpt:'a,b\n'+Array.from({length:30},(_,i)=>'row,'+i).join('\n')}])?.rows.length,20)
assert.equal(conversationData([{...csv,size:0,excerpt:'a,b\n'+Array.from({length:30},(_,i)=>'row,'+i).join('\n')}])?.limited,true)
const families=latestArtifactFamilies(model.getSnapshot().artifacts)
assert.equal(new Set(families.map(item=>item.artifact.id)).size,families.length,'one latest artifact per family')
assert.ok(families.some(item=>item.versions.length>1),'version families retain their history count')
const csvTask=await model.create('分析附件数据','developer','workstation',false,undefined,[csv])
now+=8100;model.advance()
assert.equal(presentConversation(model.getSnapshot(),csvTask).turns[0].contents.filter(content=>content.kind==='data').length,1)
const image=new File(['image bytes'],'image.png',{type:'image/png',lastModified:123}) as unknown as globalThis.File
const files=await readChatFiles([image])
assert.equal(imageFile(files[0]),image)
assert.equal(imageFile({...files[0]}),image, 'metadata refresh retains the original file handle')
const duplicate=new File(['other bytes'],'image.png',{type:'image/png',lastModified:123}) as unknown as globalThis.File
assert.equal(duplicate.size,image.size)
assert.deepEqual(await readChatFiles([duplicate],files),files,'the duplicate file is skipped by the attachment reader')
assert.equal(imageFile(files[0]),image,'a skipped duplicate must not replace the accepted image bytes')
assert.equal(files[0].excerpt,undefined,'original image bytes are not persisted')
const progress:number[]=[]
const mixed=await readChatFilesPartial([new File(['valid'],'mixed-note.md',{type:'text/markdown'}),new File(['bad'],'mixed-script.exe',{type:'application/octet-stream'})],[],value=>progress.push(value.current))
assert.equal(mixed.files.length,1,'valid files survive a rejected sibling')
assert.equal(mixed.files[0].name,'mixed-note.md')
assert.equal(mixed.errors.length,1,'the rejected file is reported individually')
assert.equal(mixed.errors[0].name,'mixed-script.exe')
assert.deepEqual(progress,[1,2],'reading reports one-based progress for every selected file')
model.dispose()
console.log('PASS document ranges, exact fixed-version sources, bounded content diff, CSV projection and ephemeral image handles')

import assert from 'node:assert/strict'
import {DemoModel,readPortableArtifact} from '../packages/demo/model'
import {documentBlocks,contentDiff,artifactComparison,validDocumentRange} from '../packages/demo/artifacts/content'
import {latestArtifactFamilies} from '../packages/demo/artifacts/queries'
import {documentReference,validReferences,resolveReferences} from '../packages/demo/conversation/context'
import {submissionSnapshot} from '../packages/demo/browser/composers'
import {conversationData,dataRows} from '../packages/demo/conversation/data-view'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {readChatFiles,readChatFilesPartial} from '../packages/demo/browser/files'
import {localFile} from '../packages/demo/browser/local-files'
import {localPdfBlob,pdfPaginationForFile} from '../packages/demo/browser/pdf-preview'
import {attachmentReaderKind,CHAT_FILE_ACCEPT,fileCardPresentation,fileTypeIcon,sameAttachment,validateAttachments,type ChatAttachment} from '../packages/demo/attachments'
import {agentEmailDate,validAgentEmail} from '../packages/demo/conversation/agent-email'
import {htmlPreviewDocument} from '../packages/demo/conversation/html-preview'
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
assert.equal(localFile(files[0]),image)
assert.equal(localFile({...files[0]}),image, 'metadata refresh retains the original file handle')
const duplicate=new File(['other bytes'],'image.png',{type:'image/png',lastModified:123}) as unknown as globalThis.File
assert.equal(duplicate.size,image.size)
assert.deepEqual(await readChatFiles([duplicate],files),files,'the duplicate file is skipped by the attachment reader')
assert.equal(localFile(files[0]),image,'a skipped duplicate must not replace the accepted image bytes')
assert.equal(files[0].excerpt,undefined,'original image bytes are not persisted')
const audio=new File(['audio bytes'],'voice.wav',{type:'audio/wav',lastModified:124}) as unknown as globalThis.File
const video=new File(['video bytes'],'clip.webm',{type:'video/webm',lastModified:125}) as unknown as globalThis.File
const media=await readChatFiles([audio,video])
assert.equal(attachmentReaderKind(media[0]),'audio')
assert.equal(attachmentReaderKind(media[1]),'video')
assert.equal(fileCardPresentation(media[0]).kind,'audio')
assert.equal(fileCardPresentation(media[1]).kind,'video')
for(const [name,type,kind] of [['budget.xlsx','application/octet-stream','spreadsheet'],['plan.pptx','application/octet-stream','slides'],['brief.docx','application/octet-stream','document'],['report.pdf','application/pdf','pdf'],['archive.zip','application/zip','archive'],['main.py','text/plain','code'],['image.png','image/png','image'],['recording.mp3','audio/mpeg','audio'],['clip.mp4','video/mp4','video'],['missing.bin','application/octet-stream','file']] as const){
 assert.equal(fileTypeIcon({id:name,name,type,size:0}).kind,kind,'file icon uses the recorded extension or media type')
}
assert.equal(fileTypeIcon({id:'query',name:'预算.CSV?version=1',type:'application/octet-stream',size:0}).kind,'spreadsheet','query suffixes do not change the recorded file type')
const conflictingMedia={id:'media-kind',name:'record.xlsx',type:'audio/wav',size:0}
assert.equal(fileTypeIcon(conflictingMedia).kind,'audio');assert.equal(fileCardPresentation(conflictingMedia).kind,'audio','the card label and icon use the same media-first type decision')
const pdf=new File(['%PDF-1.4\nlocal data'],'local.pdf',{type:'application/pdf',lastModified:126}) as unknown as globalThis.File
const [pdfRecord]=await readChatFiles([pdf]);assert.equal(attachmentReaderKind(pdfRecord),'pdf');assert.equal(localFile(pdfRecord),pdf)
assert.equal((await localPdfBlob(pdf))?.type,'application/pdf');assert.equal(await localPdfBlob(new File(['not pdf'],'broken.pdf',{type:'application/pdf'}) as unknown as globalThis.File),undefined)
const pdfControls={file:pdf,page:1,total:2,goTo:(_page:number)=>{}}
assert.equal(pdfPaginationForFile(pdf,pdfControls),pdfControls)
assert.equal(pdfPaginationForFile(new File(['other'],'other.pdf') as unknown as globalThis.File,pdfControls),undefined,'pagination is not shared with a different file')
const office=new File(['local office'],'sample.docx',{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',lastModified:127}) as unknown as globalThis.File
const [officeRecord]=await readChatFiles([office]);assert.equal(attachmentReaderKind(officeRecord),'office');assert.equal(localFile(officeRecord),office)
const mail:ChatAttachment={id:'mail',name:'模拟邮件.email',type:'application/vnd.team-harness.agent-email+json',size:120,agentEmail:{subject:'团队记录',from:'示例发件人',to:['示例收件人'],sentAt:1700000000,bodyText:'已记录的邮件正文',files:[{id:'mail-file',name:'摘要.txt',size:12}]}}
validateAttachments([mail]);assert.equal(attachmentReaderKind(mail),'agent-email')
assert.equal(agentEmailDate(1700000000),agentEmailDate(1700000000000),'seconds and milliseconds describe the same recorded send time')
assert.equal(sameAttachment(mail,structuredClone(mail)),true)
assert.equal(sameAttachment(mail,{...mail,agentEmail:{to:['示例收件人'],subject:'团队记录',from:'示例发件人',sentAt:1700000000,bodyText:'已记录的邮件正文',files:[{size:12,name:'摘要.txt',id:'mail-file'}]}}),true,'metadata property order does not change file identity')
assert.equal(sameAttachment(mail,{...mail,agentEmail:{...mail.agentEmail!,bodyText:'另一封内容'}}),false,'same file ID cannot substitute different recorded mail content')
assert.equal(validAgentEmail({...mail.agentEmail,files:[{id:'x',name:'远程文件',size:1,url:'https://example.invalid'}]}),false,'mail attachments cannot introduce an unrecorded download URL')
assert.throws(()=>validateAttachments([{...mail,type:'text/plain'}]),'mail data requires an explicit reader type')
assert.equal(localFile(media[0]),audio)
assert.equal(localFile(media[1]),video)
assert.ok(media.every(item=>item.excerpt===undefined),'original media bytes do not enter attachment metadata')
const code=await readChatFiles([new File(["print('hello')\n"],'example.PY',{type:'text/x-python'}),new File(['<script>bad()</script>'],'page.html',{type:'text/html'})])
assert.ok(CHAT_FILE_ACCEPT.includes('.py')&&CHAT_FILE_ACCEPT.includes('.html'),'file picker exposes the formats accepted by the reader')
assert.equal(attachmentReaderKind(code[0]),'code')
assert.equal(attachmentReaderKind(code[1]),'html')
assert.equal(code[0].excerpt,"print('hello')\n")
assert.equal(code[1].excerpt,'<script>bad()</script>','HTML source remains available independently of the isolated preview')
assert.equal(await localFile(code[1])?.text(),code[1].excerpt,'the full local HTML handle is available in the current tab')
assert.ok(htmlPreviewDocument('<h1>示例</h1>').includes("default-src 'none'"),'the preview does not fetch remote resources')
assert.ok(htmlPreviewDocument('<!doctype html><h1>示例</h1>').startsWith('<!doctype html>'),'document mode is preserved before injecting the preview policy')
const progress:number[]=[]
const mixed=await readChatFilesPartial([new File(['valid'],'mixed-note.md',{type:'text/markdown'}),new File(['bad'],'mixed-script.exe',{type:'application/octet-stream'})],[],value=>progress.push(value.current))
assert.equal(mixed.files.length,1,'valid files survive a rejected sibling')
assert.equal(mixed.files[0].name,'mixed-note.md')
assert.equal(mixed.errors.length,1,'the rejected file is reported individually')
assert.equal(mixed.errors[0].name,'mixed-script.exe')
assert.deepEqual(progress,[1,2],'reading reports one-based progress for every selected file')
model.dispose()
console.log('PASS document ranges, exact fixed-version sources, bounded content diff, CSV projection and ephemeral media handles')

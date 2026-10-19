import assert from 'node:assert/strict'
import {DemoModel,readPortableArtifact} from '../packages/demo/model'
import {artifactReference,lineReference,referencePrompt,resolveReferences,validReferences} from '../packages/demo/conversation/context'
import {artifactText,lineRange} from '../packages/demo/artifacts/content'
import {hasComposerContent,consumeSubmission,submissionSnapshot,restoreSubmission,readComposers} from '../packages/demo/browser/composers'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {relatedContent} from '../packages/demo/conversation/queries'
let now=10000
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false,false)
const root=await model.create('直接开发一个亲子猜猜应用')
now+=8100;model.advance()
const artifact=model.getSnapshot().artifacts[0]
const first={...artifactReference(model.getSnapshot(),artifact,{page:'home',element:'home.title'}),request:'把标题改为“星空探索”'}
const second={...artifactReference(model.getSnapshot(),artifact,{page:'home',element:'home.action'}),request:'把按钮改为“开始探索”'}
assert.equal(validReferences([first,second]),true)
assert.equal(hasComposerContent({draft:'',attachments:[],references:[first]}),true)
assert.equal(hasComposerContent({draft:'',attachments:[],references:[{...first,request:''}]}),false)
assert.equal(validReferences([{...first,request:12}]),false)
assert.equal(validReferences([{...first,request:'a'.repeat(1001)}]),false)
assert.ok(referencePrompt('',[first,second]).includes('开始探索'))
assert.equal(referencePrompt('普通问题',[{...first,request:''}]),'普通问题')
assert.throws(()=>referencePrompt('a'.repeat(1900),[{...first,request:'b'.repeat(200)}]))
const snapshot=submissionSnapshot({draft:'',attachments:[],references:[first,second]})
const next=await model.converse(root,'','developer','workstation',[],[],snapshot.references)
now+=8100;model.advance()
const updated=model.getSnapshot().artifacts[0]
assert.equal(updated.previousArtifactId,artifact.id)
assert.equal(updated.development?.changes['home.title'],'星空探索')
assert.equal(updated.development?.changes['home.action'],'开始探索')
assert.equal(model.getSnapshot().tasks.find(task=>task.id===next)?.prompt,referencePrompt('',[first,second]))
const edited={...first,request:'新输入'}
assert.deepEqual(consumeSubmission({draft:'',attachments:[],references:[edited,second]},snapshot).references,[edited])
assert.deepEqual(restoreSubmission({draft:'',attachments:[],references:[edited],failed:snapshot}).references,[second,edited])
storage.setItem('pending',JSON.stringify({one:{draft:'',attachments:[],references:[first,second]}}))
assert.deepEqual(readComposers(storage,'pending').one.references,[first,second])
await assert.rejects(()=>model.converse(next,'','developer','workstation',[],[],[{...first,request:12} as unknown as typeof first]),/引用/)
await assert.rejects(()=>model.converse(next,'','developer','workstation',[],[],[first]))
assert.equal(model.getSnapshot().tasks[0].id,next,'stale queued change never creates a new task')
const codeLine=artifactText(updated).split('\n').findIndex(line=>line.includes('星空探索'))+1
const codeRef=lineReference(model.getSnapshot(),updated,codeLine)
assert.ok(codeRef.codeRange)
assert.deepEqual(resolveReferences(model.getSnapshot(),next,[codeRef]),[updated])
assert.throws(()=>resolveReferences(model.getSnapshot(),next,[{...codeRef,summary:'tampered'}]))
const frozen=submissionSnapshot({draft:'引用代码',attachments:[],references:[codeRef]})
frozen.references![0].codeRange!.start++
assert.notEqual(frozen.references![0].codeRange!.start,codeRef.codeRange!.start)
const grant=await model.share(updated.id)
const shared=model.getSnapshot().shares.find(item=>item.id===grant)!.artifact
shared.references=[codeRef]
assert.deepEqual(readPortableArtifact(JSON.stringify(shared))?.references,[codeRef])
assert.deepEqual(lineRange('one\ntwo',2),{start:4,end:7})
assert.equal(lineRange('one',2),undefined)
assert.equal(lineRange('one\n',2),undefined)
const resources=relatedContent(model.getSnapshot(),next,['details'])
assert.ok(resources.some(item=>item.artifactId===updated.id))
assert.ok(!resources.some(item=>item.artifactId===artifact.id),'versions are selected inside their object, not duplicated as resources')
assert.equal(presentConversation(model.getSnapshot(),next).turns[0].contents.filter(item=>item.kind==='activity').length,0)
assert.equal(presentConversation(model.getSnapshot(),next).turns[0].contents.filter(item=>String(item.kind)==='collaboration').length,0)
model.dispose()
console.log('PASS queued per-selection modifications, immutable send/recovery, old-version rejection, fixed diff code ranges and related resource grouping')

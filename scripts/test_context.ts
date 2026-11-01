import {seed as baseFixture} from './fixtures/base-snapshot'
import {developmentViewState,commentDraft,acceptedComment,revealDevelopment} from '../packages/demo/artifacts/view-state'
import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,readPortableArtifact,type StoragePort} from '../packages/demo/model'
import {artifactReference,appendReference,validReferences,resolveReferences} from '../packages/demo/conversation/context'
import {consumeSubmission,submissionSnapshot,restoreSubmission,readComposers} from '../packages/demo/browser/composers'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {createConversationPanels,reviewConversationPanel} from '../packages/demo/conversation-panels'

const values=new Map<string,string>(),storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
let clock=20000
storage.setItem(STORAGE_KEY,JSON.stringify(baseFixture()))
const model=new DemoModel(storage,()=>clock,false,false)
const root=await model.create('直接开发一个亲子猜猜应用')
clock+=8100;model.advance()
const v1=model.getSnapshot().artifacts[0],reference=artifactReference(model.getSnapshot(),v1,{page:'home',element:'home.title'})
assert.equal(validReferences([reference]),true)
assert.equal(appendReference([reference],reference).length,1)
assert.equal(validReferences([reference,{...reference}]),false)
assert.equal(validReferences([{...reference,anchor:{page:'history',element:'home.title'}}]),false)
assert.equal(validReferences([{...reference,summary:'x'.repeat(601)}]),false)
assert.equal(validReferences([null]),false)
const question=await model.converse(root,'解释一下这个标题？','developer','workstation',[],[],[reference])
assert.equal(model.getSnapshot().tasks[0].chatOnly,true)
clock+=8100;model.advance()
assert.equal(model.getSnapshot().tasks[0].artifactId,undefined)
const edit=await model.converse(question,'把标题改为“今晚一起发现”','developer','workstation',[],[],[reference])
assert.equal(await model.create('把标题改为“今晚一起发现”','developer','workstation',false,{parentTaskId:question,previousArtifactId:v1.id,development:model.getSnapshot().tasks[0].development,references:[reference]}),edit,'same submitted payload reuses the pending turn')
assert.equal(await model.converse(question,'把标题改为“今晚一起发现”','developer','workstation',[],[],[reference]),edit,'retrying the identical fixed-source request reuses the pending turn')
clock+=8100;model.advance()
const v2=model.getSnapshot().artifacts[0]
assert.equal(v2.previousArtifactId,v1.id)
assert.equal(v2.development?.changes['home.title'],'今晚一起发现')
assert.equal(model.getSnapshot().artifacts.find(a=>a.id===v1.id)?.development?.changes['home.title'],undefined)
assert.deepEqual(model.getSnapshot().tasks.find(t=>t.id===edit)?.references,[reference])
assert.deepEqual(v2.references,[reference])
await assert.rejects(model.converse(edit,'缩短一点','developer','workstation',[],[],[reference]),/版本/)
assert.equal(model.getSnapshot().tasks[0].id,edit,'stale submission changes no task or artifact')
await assert.rejects(model.develop(edit,{stage:'build'},v1.id),/版本/)
const foreign=await model.create('另一个问题？')
clock+=8100;model.advance()
await assert.rejects(model.converse(foreign,'解释一下？','developer','workstation',[],[],[reference]),/来源/)
assert.throws(()=>resolveReferences(model.getSnapshot(),edit,[{...reference,version:99}]))
assert.throws(()=>resolveReferences(model.getSnapshot(),edit,[{...reference,contentId:'unrelated'}]))
assert.throws(()=>resolveReferences(model.getSnapshot(),edit,[{...reference,taskId:question,contentId:question+':artifact:'+v1.id}]),/来源/,'same-conversation turns cannot claim another turn’s artifact')
assert.throws(()=>resolveReferences(model.getSnapshot(),edit,[{...reference,contentId:root+':plugin:invented'}]),/来源/,'a plugin prefix is not proof of a real source')
const share=await model.share(v2.id)
assert.deepEqual(readPortableArtifact(JSON.stringify(model.getSnapshot().shares.find(s=>s.id===share)!.artifact))?.references,[reference])
assert.equal(readPortableArtifact(JSON.stringify({...v2,references:[{...reference,schema:2}]})),undefined)
const restored=new DemoModel(storage,()=>clock,false,false)
assert.deepEqual(restored.getSnapshot().tasks.find(t=>t.id===edit)?.references,[reference])
const bad=JSON.parse(values.get(STORAGE_KEY)!);bad.tasks[0].references=[{...reference,artifactId:0}]
const invalidStorage:StoragePort={getItem:()=>JSON.stringify(bad),setItem:()=>{}}
assert.throws(()=>new DemoModel(invalidStorage,()=>clock,false,false),/格式/)
const projected=presentConversation(model.getSnapshot(),edit)
const ids=projected.turns.flatMap(turn=>turn.contents.map(content=>content.id))
assert.equal(new Set(ids).size,ids.length)
assert.deepEqual(projected.turns[0].contents.map(content=>content.kind),['activity','text','artifact'])
assert.equal(projected.turns.filter(turn=>turn.showFollowups).length,0,'ordinary turn without supplied suggestion has none')
assert.equal(projected.turns.at(-1)?.isLatest,true)
assert.deepEqual(presentConversation(model.getSnapshot(),edit).turns.flatMap(turn=>turn.contents.map(content=>content.id)),ids)
assert.notEqual(projected.turns[0].contents.find(c=>c.kind==='artifact')?.id,projected.turns.at(-1)?.contents.find(c=>c.kind==='artifact')?.id)
const panels=createConversationPanels();panels.register(reviewConversationPanel)
const view=panels.resolve({...model.getSnapshot().tasks[0],prompt:'请检查成果'},v2,reference.conversationId)[0]
assert.equal(view.actions[0].intent.kind,'reference')
assert.equal(view.actions[0].intent.reference.artifactId,v2.id)
assert.equal(view.actions[0].intent.reference.contentId,v2.taskId+':artifact:'+v2.id,'plugin suggestions reference the actual artifact source, not an invented content origin')
assert.equal(resolveReferences(model.getSnapshot(),edit,[view.actions[0].intent.reference])[0].id,v2.id)
const sent=submissionSnapshot({draft:'缩短一点',attachments:[],references:[reference]})
assert.deepEqual(consumeSubmission({...sent},sent).references,[])
const newRef={...reference,id:'new-selection',anchor:{page:'home' as const,element:'home.action' as const}}
const newer={draft:'随后新增的要求',attachments:[],references:[reference,newRef]}
const consumed=consumeSubmission(newer,sent)
assert.equal(consumed.draft,newer.draft)
assert.deepEqual(consumed.references,[newRef])
const failed=restoreSubmission({...newer,failed:sent})
assert.equal(failed.draft,newer.draft+'\n\n'+sent.draft,'recovering retains both newer and submitted text')
assert.deepEqual(failed.references,[reference,newRef])
storage.setItem('composers',JSON.stringify({one:{...newer,failed:sent},two:{draft:'另一对话',attachments:[]}}))
assert.deepEqual(readComposers(storage,'composers').one.references,newer.references)
assert.equal(readComposers(storage,'composers').two.draft,'另一对话')
assert.throws(()=>restoreSubmission({draft:'x'.repeat(2000),attachments:[],failed:sent}),/上限/)
const frozen=submissionSnapshot({draft:'固定本次内容',attachments:[{id:'f',name:'说明.txt',size:1,type:'text/plain',excerpt:'a'}],references:[reference]})
frozen.references![0].anchor!.element='home.action';frozen.attachments[0].excerpt='b'
assert.equal(reference.anchor?.element,'home.title','submission does not retain the mutable selection object')
const invalidPanels=createConversationPanels();invalidPanels.register({id:'invalid',resolve:()=>({...view,actions:[{...view.actions[0],intent:{...view.actions[0].intent,reference:{...reference,version:0}}}]})})
const warn=console.warn;console.warn=()=>{}
try{assert.equal(invalidPanels.resolve(model.getSnapshot().tasks[0],v2)[0].kind,'notice');assert.ok(invalidPanels.getFailure('invalid',model.getSnapshot().tasks[0].id))}finally{console.warn=warn}
const documentTask=await model.create('编写一份产品说明文档')
clock+=8100;model.advance()
const document=model.getSnapshot().artifacts[0],documentReference=artifactReference(model.getSnapshot(),document)
const human=await model.converse(documentTask,'@李明 请看这份文档','developer','workstation',[],[],[documentReference])
assert.equal(human,documentTask)
assert.deepEqual(model.getSnapshot().messages.at(-1)?.references,[documentReference])
const documentEdit=await model.converse(documentTask,'修改文档并补充说明','developer','workstation',[],[],[documentReference])
clock+=8100;model.advance()
assert.equal(model.getSnapshot().tasks.find(task=>task.id===documentEdit)?.previousArtifactId,document.id)
assert.equal(model.getSnapshot().artifacts[0].kind,'document')
assert.equal(model.getSnapshot().artifacts[0].development,undefined,'document feedback never invents an application preview')
model.dispose();restored.dispose()
console.log('PASS structured fixed-version references, inspection versus revision, stale/cross-scope rejection, immutable snapshots, stable content order and draft consumption/recovery')

const firstAnchor={page:'home' as const,element:'home.title' as const},secondAnchor={page:'home' as const,element:'home.action' as const}
const firstState={...developmentViewState(v1.development!),anchor:firstAnchor,commentDrafts:{'home.title':'标题批注','home.action':'按钮批注'}}
assert.equal(commentDraft(firstState),'标题批注')
const secondState={...firstState,anchor:secondAnchor}
assert.equal(commentDraft(secondState),'按钮批注')
assert.equal(commentDraft({...secondState,anchor:firstAnchor}),'标题批注','switching selections retains each draft')
const cleared={...secondState,...acceptedComment(secondState,firstAnchor,'标题批注')}
assert.equal(commentDraft(cleared),'按钮批注','a completed earlier save does not close the current editor')
assert.equal(cleared.commentDrafts['home.title'],undefined)
assert.deepEqual(acceptedComment({...firstState,commentDrafts:{'home.title':'新编辑'}},firstAnchor,'标题批注'),{},'a late save cannot consume newer text')
const revealed=revealDevelopment({...firstState,overview:true,mode:'code'}, {page:'topics',element:'topics.title'})
assert.equal(revealed.app.page,'topics')
assert.equal(revealed.mode,'preview')
assert.equal(revealed.overview,false)
assert.equal(revealed.anchor,undefined,'source viewing closes the active editor without discarding its drafts')
assert.deepEqual(revealed.commentDrafts,firstState.commentDrafts,'source navigation preserves all unsubmitted editors')
assert.equal(revealDevelopment(revealed,firstAnchor).reveal?.request,2,'repeated source opening carries a new reveal request')
console.log('PASS per-element comment drafts, asynchronous save protection and explicit source location without editor loss')

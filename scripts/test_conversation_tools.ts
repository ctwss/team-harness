import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type Snapshot} from '../packages/demo/model'
import {presentConversation,presentChatTurn} from '../packages/demo/conversation/presentation'
import {forkComposer,emptyComposer,submissionSnapshot,consumeSubmission,readComposers} from '../packages/demo/browser/composers'
import {resolveBranch,validBranch} from '../packages/demo/conversation/branch'
import {messageReference,resolveReferences,validReferences,cloneReference} from '../packages/demo/conversation/context'
import {messagePlainText} from '../packages/demo/conversation/message-text'
import {conversationSearchDocuments,findConversationMatches} from '../packages/demo/conversation/search'
import {taskAtAttempt} from '../packages/demo/conversation/attempts'
import {referenceHref,resolveMarkdownResource} from '../packages/demo/conversation/markdown-resources'

let now=100000
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false),initial=model.getSnapshot()
const legacy=structuredClone(initial);legacy.showcaseCatalogVersion=5
const final=legacy.tasks.find(task=>task.id==='example-project-32')!
final.suggestion={schema:1,id:'r04b-provided-suggestions',commands:[{content:'将访谈整理为清晰的行动清单',commandType:'followup_requirement'},{content:'对比方案中的风险与约束'},{content:'为下次讨论准备材料'}]}
storage.setItem(STORAGE_KEY,JSON.stringify(legacy));const upgraded=new DemoModel(storage,()=>now,false)
assert.ok(upgraded.getSnapshot().tasks.find(task=>task.id===final.id)!.suggestion!.commands[0].content.includes('本项目'))
final.suggestion.commands[0].content='用户自己的追问';storage.setItem(STORAGE_KEY,JSON.stringify(legacy));const edited=new DemoModel(storage,()=>now,false)
assert.equal(edited.getSnapshot().tasks.find(task=>task.id===final.id)!.suggestion!.commands[0].content,'用户自己的追问')
storage.setItem(STORAGE_KEY,JSON.stringify(initial));upgraded.dispose();edited.dispose()
const history=presentConversation(initial,'example-release-project-19'),messages=history.timeline.filter(item=>item.kind==='message').map(item=>item.id)
const draft=forkComposer(history.turns.map(turn=>({task:turn.task,response:turn.response})),{...emptyComposer(),draft:'保留未发送要求'},messages)
assert.equal(draft.draft,'保留未发送要求')
assert.equal(draft.branch?.turns.length,19)
assert.equal(draft.branch?.messageIds?.length,2)
assert.equal(resolveBranch(initial,draft.branch!).length,19)
assert.equal(resolveBranch(initial,draft.branch!)[0].prompt,history.turns[0].task.prompt)
assert.ok(!validBranch({...draft.branch,turns:[draft.branch!.turns[0],draft.branch!.turns[0]]}))
assert.throws(()=>resolveBranch(initial,{...draft.branch!,messageIds:['missing']}),/不可用/)
assert.throws(()=>resolveBranch(initial,{...draft.branch!,conversationId:'task-demo'}),/不可用/)
assert.throws(()=>resolveBranch(initial,{...draft.branch!,turns:draft.branch!.turns.slice(-4)}),/不可用/)
const sent=submissionSnapshot(draft)
sent.branch!.turns[0].attempt=999
assert.equal(draft.branch!.turns[0].attempt,1)
assert.equal(consumeSubmission(draft,submissionSnapshot(draft)).branch,undefined)
assert.ok(consumeSubmission({...draft,branch:{...draft.branch!,title:'后来选择的来源'}},submissionSnapshot(draft)).branch)
storage.setItem('drafts',JSON.stringify({new:draft}))
assert.deepEqual(readComposers(storage,'drafts').new.branch,draft.branch)
const branchId=await model.converse(undefined,'在继承的项目基础上检查风险','developer','workstation',[],[],[],'chat',draft.branch)
assert.deepEqual(model.getSnapshot().tasks.find(task=>task.id===branchId)!.branch,draft.branch)
assert.throws(()=>readComposers({getItem:()=>JSON.stringify({new:{...draft,branch:{schema:8}}}),setItem(){}},'drafts'),/不可用/)
await assert.rejects(model.converse(branchId,'再次继承','developer','workstation',[],[],[],'chat',draft.branch),/不可用/)

const id=await model.create('生成需要验证的文档','developer','workstation',true)
now+=4200;model.advance()
const failed=model.getSnapshot().tasks.find(task=>task.id===id)!
assert.equal(failed.status,'failed')
assert.throws(()=>messageReference('running',{...failed,status:'running'},'assistant',{start:0,end:1}),/无效/)
const prompt=messagePlainText(failed.prompt),reference=messageReference(id,failed,'user',{start:0,end:prompt.length})
assert.ok(validReferences([reference]))
assert.deepEqual(resolveMarkdownResource(referenceHref(reference),{references:[reference]}),{kind:'reference',reference})
assert.deepEqual(resolveReferences(model.getSnapshot(),id,[reference]),[])
assert.throws(()=>resolveReferences(model.getSnapshot(),'task-demo',[reference]),/不可用/)
assert.throws(()=>resolveReferences(model.getSnapshot(),id,[{...reference,summary:'伪'.repeat(reference.summary.length)}]),/不可用/)
assert.ok(!validReferences([{...reference,range:{start:-1,end:2}}]))
const copied=cloneReference(reference);copied.range!.end=1
assert.equal(reference.range.end,prompt.length)
const old=structuredClone(failed)
const oldAnswer=messagePlainText(failed.answer??'')
assert.ok(oldAnswer.length>0)
const answerReference=messageReference(id,failed,'assistant',{start:0,end:Math.min(600,oldAnswer.length)})
await model.retry(id)
const retried=model.getSnapshot().tasks.find(task=>task.id===id)!
assert.equal(retried.attempt,2)
assert.equal(retried.answer,'')
assert.equal(taskAtAttempt(retried,1)!.answer,old.answer)
assert.deepEqual(taskAtAttempt(retried,1)!.workTrace,old.workTrace)
assert.deepEqual(taskAtAttempt(retried,1)!.events,old.events)
assert.deepEqual(resolveReferences(model.getSnapshot(),id,[reference]),[],'old attempt references remain fixed after retry')
assert.deepEqual(resolveReferences(model.getSnapshot(),id,[answerReference]),[],'an assistant quote still resolves to the original attempt while the retry runs')
now+=8100;model.advance()
const complete=model.getSnapshot().tasks.find(task=>task.id===id)!
assert.equal(complete.status,'succeeded')
assert.equal(complete.attemptHistory!.length,1)
assert.deepEqual(complete.attemptHistory![0].events,old.events,'new execution does not mutate the archived event array')
assert.equal(presentChatTurn(model.getSnapshot(),complete).attempts[0].answer,old.answer)
const restored=new DemoModel(storage,()=>now,false)
assert.deepEqual(restored.getSnapshot().tasks.find(task=>task.id===id)!.attemptHistory,complete.attemptHistory)
assert.deepEqual(resolveReferences(restored.getSnapshot(),id,[answerReference]),[],'an assistant quote survives retry and storage restoration')
const corrupt=structuredClone(restored.getSnapshot());corrupt.tasks.find(task=>task.id===id)!.attemptHistory![0].workTrace={schema:1,groups:[{id:'x',title:'x',items:[{id:'x',type:'tool',tool:'terminal',title:'x',status:'failed',output:{kind:'terminal',command:'x',output:42}}]}]} as unknown as typeof complete.workTrace
storage.setItem(STORAGE_KEY,JSON.stringify(corrupt));assert.throws(()=>new DemoModel(storage,()=>now,false),/格式/)
storage.setItem(STORAGE_KEY,JSON.stringify(restored.getSnapshot()))

const documents=conversationSearchDocuments(presentConversation(initial,'example-project-32').timeline)
assert.ok(documents.some(doc=>doc.turnId==='example-project'))
assert.ok(findConversationMatches(documents,'需求').length>0)
assert.equal(messagePlainText('**重复** 和 `代码`\n\n下一段'),'重复 和 代码 下一段')
const literal={key:'test',turnId:'test',role:'user' as const,attempt:1,text:'İ I [a+b] 重复 重复',quotable:true}
assert.deepEqual(findConversationMatches([literal],'[a+b]').map(match=>[match.start,match.end]),[[4,9]])
assert.deepEqual(findConversationMatches([literal],'重复').map(match=>match.start),[10,13])
assert.deepEqual(findConversationMatches([literal],'I').map(match=>match.start),[2])
assert.deepEqual(findConversationMatches([literal],'  '),[])
const attempted=conversationSearchDocuments(presentConversation(restored.getSnapshot(),id).timeline)
assert.ok(attempted.some(doc=>doc.role==='assistant'&&doc.attempt===1))
assert.ok(attempted.some(doc=>doc.role==='assistant'&&doc.attempt===2))
const delivery=presentConversation(initial,'example-project-32').turns.find(turn=>turn.artifact)!
const delivered=presentConversation(initial,'example-project-32').turns.find(turn=>turn.artifact)!
assert.equal(delivered.contents.filter(item=>item.kind==='artifact'&&item.artifact.id===delivered.artifact!.id).length,1,'an output is rendered exactly once')
assert.ok(!Object.hasOwn(delivered,'completion'),'the obsolete delivery projection cannot duplicate project milestones or source references')
const short=presentChatTurn(initial,{...history.turns[0].task,chatOnly:true,milestone:undefined,artifactId:undefined,references:undefined})
assert.ok(!short.artifact,'ordinary chat does not gain a delivery card')
for(const item of [model,restored])item.dispose()
console.log('PASS conversation tools: complete branch identities, immutable attempt history, fixed message quotes, exact search offsets, persistence rejection and contextual deliveries')

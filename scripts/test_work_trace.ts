import {toolDetail} from '../packages/demo/conversation/tool-detail'
import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort,type Task} from '../packages/demo/model'
import {presentChatTurn,presentConversation} from '../packages/demo/conversation/presentation'
import {projectWorkTrace,toolIcon,workTraceBlocks,workTraceSummary} from '../packages/demo/conversation/work-trace'

let now=10000
const values=new Map<string,string>()
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false,false)
const id=await model.create('生成需求文档：整理输入与验收条件')
const task=()=>model.getSnapshot().tasks.find(item=>item.id===id)!
assert.equal(task().workTrace?.groups.length,1)
assert.equal(presentChatTurn(model.getSnapshot(),task()).resultActions,false)
now+=2100;model.advance()
assert.equal(projectWorkTrace(task())[0].state,'running')
assert.equal(projectWorkTrace(task())[0].defaultVisibleIds.length,2,'live narration and tool stay together')
await model.control('workstation','request')
const frozen=JSON.stringify(task().workTrace)
now+=10000;model.advance()
assert.equal(JSON.stringify(task().workTrace),frozen)
assert.equal(projectWorkTrace(task())[0].state,'waiting')
await model.control('workstation','release')
now+=2100;model.advance()
assert.deepEqual(projectWorkTrace(task()).map(group=>group.state),['completed','running'])
assert.equal(projectWorkTrace(task())[0].defaultVisibleIds.length,0)
await model.stop(id)
assert.ok(!presentConversation(model.getSnapshot(),id).turns.at(-1)!.contents.some(item=>item.kind==='retry'),'stopped tasks continue through a new draft; only failures expose retry')
assert.deepEqual(projectWorkTrace(task()).map(group=>group.state),['completed','stopped'])
assert.ok(projectWorkTrace(task())[1].defaultVisibleIds.length,'interruption preserves the last public activity')
const firstAttemptIds=task().workTrace!.groups.map(group=>group.id)
const restored=new DemoModel(storage,()=>now,false,false)
await restored.retry(id)
const retry=()=>restored.getSnapshot().tasks.find(item=>item.id===id)!
assert.equal(retry().answer,'')
assert.equal(retry().answerDeliveryKind,'progress')
assert.ok(retry().workTrace!.groups.every(group=>!firstAttemptIds.includes(group.id)))
now+=8100;restored.advance()
assert.equal(retry().status,'succeeded')
assert.equal(retry().answerDeliveryKind,'result')
assert.deepEqual(projectWorkTrace(retry()).map(group=>group.state),['completed','completed'])
assert.ok(projectWorkTrace(retry()).every(group=>group.defaultVisibleIds.length===0&&workTraceBlocks(group).some(block=>block.type==='tools'&&block.canToggle)),'settled process collapses only after a final answer')
assert.ok(retry().answer?.length)
assert.equal(presentChatTurn(restored.getSnapshot(),retry()).resultActions,true)
restored.advance()
assert.equal(restored.getSnapshot().artifacts.filter(item=>item.taskId===id).length,1)

const failedId=await restored.create('生成失败恢复测试文档','developer','workstation',true)
now+=4100;restored.advance()
const failed=()=>restored.getSnapshot().tasks.find(item=>item.id===failedId)!
assert.equal(failed().status,'failed')
assert.ok(presentConversation(restored.getSnapshot(),failedId).turns.at(-1)!.contents.some(item=>item.kind==='retry'&&item.failed))
assert.deepEqual(projectWorkTrace(failed()).map(group=>group.state),['completed','failed'])
assert.equal(failed().artifactId,undefined)
assert.ok(projectWorkTrace(failed())[1].defaultVisibleIds.length)
await restored.retry(failedId)
now+=8100;restored.advance()
assert.equal(failed().status,'succeeded')
assert.equal(restored.getSnapshot().artifacts.filter(item=>item.taskId===failedId).length,1)

const chatId=await restored.create('解释一下多个智能体如何分工协作？')
assert.equal(restored.getSnapshot().tasks.find(item=>item.id===chatId)!.workTrace,undefined,'simple chat has no invented tool activity')
assert.equal(restored.getSnapshot().tasks.find(item=>item.id===chatId)!.delegations,undefined,'explaining collaboration does not request delegation')
now+=8100;restored.advance()
assert.equal(restored.getSnapshot().tasks.find(item=>item.id===chatId)!.artifactId,undefined)

const base:Task={...retry(),answerDeliveryKind:'progress'}
assert.ok(projectWorkTrace(base).at(-1)!.defaultVisibleIds.length,'ending without a final delivery must not hide the last activity')
assert.ok(workTraceBlocks(projectWorkTrace(base).at(-1)!).some(block=>block.type==='tools'&&block.visibleIds.length),'terminal progress snapshots retain the last completed tool as well as narration')
assert.ok(projectWorkTrace({...base,answerDeliveryKind:'result',answer:''}).at(-1)!.defaultVisibleIds.length)
assert.deepEqual(projectWorkTrace({...base,workTrace:undefined}),[],'old snapshots need no trace field')
// Plan and process have one ordered live presentation; settled results stay readable.
const liveData=restored.getSnapshot(),liveTask=liveData.tasks.find(item=>item.id===id)!
const liveSnapshot={...liveData,tasks:liveData.tasks.map(item=>item.id===id?{...item,status:'running' as const}:item)}
const liveView=presentConversation(liveSnapshot,id)
assert.deepEqual(liveView.turns.at(-1)?.contents.map(item=>item.kind).slice(0,3),['activity','plan','text'])
assert.ok(presentConversation(liveData,id).work?.plan,'completed plan remains reachable through conversation resources')
assert.ok(!presentConversation(liveData,id).turns.at(-1)?.contents.some(item=>item.kind==='plan'))
assert.equal(task().workTrace?.groups[0].items.find(item=>item.type==='tool')?.tool,'file')
const buildId=await restored.create('直接开发一个应用')
now+=8100;restored.advance()
const built=restored.getSnapshot().tasks.find(task=>task.id===buildId)!
const buildTools=built.workTrace!.groups.flatMap(group=>group.items).filter(item=>item.type==='tool')
const terminal=buildTools.find(item=>item.tool==='terminal')!
assert.equal(terminal.output?.kind,'terminal')
assert.equal(toolDetail(restored.getSnapshot(),buildId,{taskId:buildId,itemId:terminal.id})?.artifacts.length,0,'build logs do not claim preview resources')
const preview=buildTools.find(item=>item.tool==='browser')!
assert.equal(toolDetail(restored.getSnapshot(),buildId,{taskId:buildId,itemId:preview.id})?.artifacts[0].id,built.artifactId)
const savedTrace=storage.getItem(STORAGE_KEY)!,invalidTrace=JSON.parse(savedTrace)
invalidTrace.tasks.find((task:Task)=>task.id===buildId).workTrace.groups[1].items.find((item:{tool:string})=>item.tool==='terminal').output={kind:'file',operation:'read',content:'wrong type'}
storage.setItem(STORAGE_KEY,JSON.stringify(invalidTrace))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'persisted tool payload must match its tool kind')
storage.setItem(STORAGE_KEY,savedTrace)
const raw=JSON.parse(storage.getItem(STORAGE_KEY)!)
raw.tasks.find((item:Task)=>item.id===id).answerContents={schema:1,blocks:[{id:'old-content',type:'text',value:'旧轮次内容'}]}
raw.tasks.find((item:Task)=>item.id===id).suggestion={schema:1,id:'old-suggestion',commands:[{content:'旧轮次建议'}]}
storage.setItem(STORAGE_KEY,JSON.stringify(raw))
const retryStructured=new DemoModel(storage,()=>now,false,false)
await retryStructured.retry(id)
const fresh=retryStructured.getSnapshot().tasks.find(item=>item.id===id)!
assert.equal(fresh.answerContents,undefined,'retry must not reveal a previous structured answer')
assert.equal(fresh.suggestion,undefined)
model.dispose();restored.dispose();retryStructured.dispose()
console.log('PASS live public activity, pause/stop/failure, retry isolation, final delivery folding, legacy snapshots and chat-only boundaries')

const failureBeforeLatest:Task={...base,status:'running',workTrace:{schema:1,groups:[
 {id:'earlier',title:'Earlier',items:[{id:'narration',type:'chat',text:'Checking input'},{id:'error',type:'tool',tool:'file',title:'Read input',status:'failed'}]},
 {id:'latest',title:'Latest',items:[{id:'next',type:'chat',text:'Waiting for recovery'}]},
]}}
assert.deepEqual(projectWorkTrace(failureBeforeLatest)[0].defaultVisibleIds,['narration','error'],'an earlier failed tool remains reachable while later work exists')

const operations:Task={...base,workTrace:{schema:1,groups:[{id:'counts',title:'Operations',items:[
 {id:'search',type:'tool',tool:'browser',title:'Not inferred from this title',status:'succeeded',output:{kind:'browser',query:'reference',results:[]}},
 {id:'page',type:'tool',tool:'browser',title:'Page',status:'succeeded',output:{kind:'browser',url:'https://example.com'}},
 {id:'read',type:'tool',tool:'file',title:'Input',status:'succeeded',output:{kind:'file',path:'input.md',operation:'read',content:'input'}},
 {id:'write',type:'tool',tool:'file',title:'Output',status:'succeeded',output:{kind:'file',path:'output.md',operation:'write',content:'output'}},
 {id:'legacy',type:'tool',tool:'file',title:'Unknown operation',status:'succeeded'},
 {id:'failed',type:'tool',tool:'terminal',title:'Failure',status:'failed'},
 {id:'running',type:'tool',tool:'terminal',title:'Pending',status:'running'},
]}]}}
assert.equal(workTraceSummary(operations),'搜索 1 次 · 浏览页面 1 次 · 读取 1 次 · 修改 1 次 · 文件操作 1 次','only completed operations with saved semantics are counted')
assert.equal(workTraceSummary({...base,workTrace:undefined}),'','legacy tasks do not invent counts')
const operationItems=operations.workTrace!.groups[0].items.filter(item=>item.type==='tool')
assert.deepEqual(operationItems.slice(0,5).map(toolIcon),['search','browser','tasks','edit','tasks'])

// Narration separates tool batches and is never folded into their records.
const interleaved:Task={...operations,status:'running',workTrace:{schema:1,groups:[{id:'flow',title:'Reading',items:[
 {id:'intro',type:'chat',text:'先读取输入'},operationItems[0],operationItems[2],
 {id:'next-narration',type:'chat',text:'继续验证'},operationItems[5],operationItems[6],
]}]}}
const beforeProjection=JSON.stringify(interleaved)
const blocks=workTraceBlocks(projectWorkTrace(interleaved)[0])
assert.deepEqual(blocks.map(block=>block.type),['chat','tools','chat','tools'])
assert.deepEqual(blocks.map(block=>block.id),['intro','flow','next-narration','flow:failed'])
assert.deepEqual(blocks.filter(block=>block.type==='tools').map(block=>[block.summary,block.visibleIds,block.canToggle]),[
 ['搜索 1 次 · 读取 1 次',[],true],['',['failed','running'],false],
],'finished operations fold together while error and current operation remain visible')
assert.equal(JSON.stringify(interleaved),beforeProjection,'reading projections must never rewrite saved execution records')
assert.deepEqual(workTraceBlocks(projectWorkTrace({...base,workTrace:{schema:1,groups:[{id:'narration-only',title:'Thinking',items:[{id:'only',type:'chat',text:'正在整理'}]}]}})[0]),[{id:'only',type:'chat',text:'正在整理'}],'narration alone does not invent a tool disclosure')

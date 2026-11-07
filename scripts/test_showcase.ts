import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type Snapshot,type StoragePort} from '../packages/demo/model'
import {conversationList,recentConversations} from '../packages/demo/workspace-navigation'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {expenseReference,showcaseReferences,showcaseRoot} from '../packages/demo/showcase-catalog'
import {expenseOriginalPrompt} from '../packages/demo/mock/recorded-expense-conversation'
import {FOCUS_LISTS_STORAGE_KEY} from '../packages/demo/artifacts/focus-list'
import {EXPENSE_DEMOS_STORAGE_KEY} from '../packages/demo/artifacts/expense-demo'

const values=new Map<string,string>()
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const root=showcaseRoot(expenseReference.key)
const roots=showcaseReferences.map(item=>showcaseRoot(item.key)),sorted=[...roots].sort()
const list=(snapshot:Snapshot)=>conversationList(snapshot).map(item=>item.id)
const model=new DemoModel(storage,()=>1800000000000,false)
let data=model.getSnapshot()
assert.equal(data.schema,6)
assert.deepEqual(list(data).sort(),sorted,'a fresh demo shows every recorded reference conversation once')
assert.deepEqual(recentConversations(conversationList(data)).map(item=>item.id),list(data),'recorded references do not start archived')
assert.ok(conversationList(data).every((item,index,items)=>index===0||items[index-1].updated>=item.updated),'the recorded references keep recency order')
assert.equal(data.tasks.length,45,'every recorded turn is retained')
assert.equal(data.tasks.find(task=>task.id===root)?.prompt,expenseOriginalPrompt)
const transcript=presentConversation(data,root+'-5')
assert.equal(transcript.turns.length,5)
assert.ok(transcript.turns.some(turn=>turn.contents.some(item=>item.kind==='question')),'the recorded question stays in its original turn')
assert.ok(transcript.turns.some(turn=>turn.contents.some(item=>item.kind==='artifact')),'deliveries remain part of the transcript')
assert.equal(data.artifacts.filter(item=>item.development?.expenseRelease).length,3)
const next=await model.followup(root+'-5','请说明本地演示的限制')
values.set(EXPENSE_DEMOS_STORAGE_KEY,'new-preview-state')
const reloaded=new DemoModel(storage,()=>1800000000001,false)
assert.equal(values.get(EXPENSE_DEMOS_STORAGE_KEY),'new-preview-state','current preview state survives a normal reload')
assert.ok(reloaded.getSnapshot().tasks.some(task=>task.id===next),'new continuations survive reload')
assert.deepEqual(list(reloaded.getSnapshot()).sort(),sorted,'continuations remain inside their own conversations')
await reloaded.reset(true)
assert.equal(new DemoModel(storage,()=>1800000000002,false).getSnapshot().tasks.length,0,'an intentional empty reset survives reload')
await reloaded.reset()
assert.deepEqual(list(reloaded.getSnapshot()).sort(),sorted,'reset restores the recorded reference set')
for(const version of [1,2,3,4,5]){
 const old={...structuredClone(data),schema:version,tasks:[{id:'old-demo'}]}
 values.set(STORAGE_KEY,JSON.stringify(old))
 values.set(EXPENSE_DEMOS_STORAGE_KEY,'old-preview-state');values.set(FOCUS_LISTS_STORAGE_KEY,'old-focus-state');values.set('unrelated-state','keep')
 const migrated=new DemoModel(storage,()=>1800000000003,false)
 data=migrated.getSnapshot()
 assert.deepEqual(list(data).sort(),sorted,`obsolete demo snapshot ${version} is replaced`)
 assert.equal(JSON.parse(values.get(STORAGE_KEY)!).schema,6,'the replacement is persisted once')
 assert.equal(values.get(EXPENSE_DEMOS_STORAGE_KEY),'{}','obsolete expense preview data is cleared')
 assert.equal(values.get(FOCUS_LISTS_STORAGE_KEY),'{}','obsolete example preview data is cleared')
 assert.equal(values.get('unrelated-state'),'keep','unrelated storage is untouched')
 migrated.dispose()
}
model.dispose();reloaded.dispose()
console.log('PASS recorded references: turns and deliverables, continuation, refresh, reset and obsolete demo replacement')

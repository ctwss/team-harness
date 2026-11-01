import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {conversationList,recentConversations} from '../packages/demo/workspace-navigation'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {expenseReference,showcaseRoot} from '../packages/demo/showcase-catalog'
import {expenseOriginalPrompt} from '../packages/demo/mock/recorded-expense-conversation'
import {FOCUS_LISTS_STORAGE_KEY} from '../packages/demo/artifacts/focus-list'
import {EXPENSE_DEMOS_STORAGE_KEY} from '../packages/demo/artifacts/expense-demo'

const values=new Map<string,string>()
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const root=showcaseRoot(expenseReference.key)
const model=new DemoModel(storage,()=>1800000000000,false)
let data=model.getSnapshot()
assert.equal(data.schema,5)
assert.deepEqual(conversationList(data).map(item=>item.id),[root],'a fresh demo has one visible reference conversation')
assert.deepEqual(recentConversations(conversationList(data)).map(item=>item.id),[root])
assert.equal(data.tasks.length,5,'the reference retains every captured turn')
assert.equal(data.tasks[0].prompt,expenseOriginalPrompt)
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
assert.deepEqual(conversationList(reloaded.getSnapshot()).map(item=>item.id),[root],'continuations remain inside the same conversation')
await reloaded.reset(true)
assert.equal(new DemoModel(storage,()=>1800000000002,false).getSnapshot().tasks.length,0,'an intentional empty reset survives reload')
await reloaded.reset()
assert.deepEqual(conversationList(reloaded.getSnapshot()).map(item=>item.id),[root],'reset restores the single reference')
for(const version of [1,2,3,4]){
 const old={...structuredClone(data),schema:version,tasks:[{id:'old-demo'}]}
 values.set(STORAGE_KEY,JSON.stringify(old))
 values.set(EXPENSE_DEMOS_STORAGE_KEY,'old-preview-state');values.set(FOCUS_LISTS_STORAGE_KEY,'old-focus-state');values.set('unrelated-state','keep')
 const migrated=new DemoModel(storage,()=>1800000000003,false)
 data=migrated.getSnapshot()
 assert.deepEqual(conversationList(data).map(item=>item.id),[root],`obsolete demo snapshot ${version} is replaced`)
 assert.equal(JSON.parse(values.get(STORAGE_KEY)!).schema,5,'the replacement is persisted once')
 assert.equal(values.get(EXPENSE_DEMOS_STORAGE_KEY),'{}','obsolete expense preview data is cleared')
 assert.equal(values.get(FOCUS_LISTS_STORAGE_KEY),'{}','obsolete example preview data is cleared')
 assert.equal(values.get('unrelated-state'),'keep','unrelated storage is untouched')
 migrated.dispose()
}
model.dispose();reloaded.dispose()
console.log('PASS single reference: recorded turns and deliverables, continuation, refresh, reset and obsolete demo replacement')

import assert from 'node:assert/strict'
import {expenseCheckpoint,expenseCheckpointCatalog} from './fixtures/expense-checkpoint'
import {activeQuestion} from '../packages/demo/conversation/question'

const catalog=expenseCheckpointCatalog()
assert.deepEqual(catalog.map(item=>item.turn),['initial','build','budget','travel','recovery'])
assert.equal(catalog[0].terminal,false,'the waiting turn cannot be marked complete before answering')
assert.ok(catalog[0].events.some(item=>item.event==='accounting-question'&&item.phases.join(',')==='present'))
assert.deepEqual(catalog.find(item=>item.turn==='travel')?.events.find(item=>item.event==='receipt-example')?.phases,['present','running','succeeded'])

const waiting=await expenseCheckpoint({turn:'initial',event:'accounting-question',phase:'present'})
const question=waiting.snapshot.tasks.find(task=>task.id===waiting.taskId)!
assert.ok(activeQuestion(question),'the question checkpoint stays unanswered')
assert.equal(waiting.snapshot.tasks.length,1,'the following turn is not fabricated')

const running=await expenseCheckpoint({turn:'travel',event:'receipt-example',phase:'running'})
const runningTask=running.snapshot.tasks.find(task=>task.id===running.taskId)!
const child=runningTask.contentStream.items.find(item=>item.id.endsWith(':receipt-example'))
assert.equal(child?.type,'job')
assert.equal(child?.status,'running')
assert.equal(running.provenance,'simulated-transient')
assert.equal(running.snapshot.artifacts.length,2,'the two preceding recorded deliveries use the real model')
assert.equal(runningTask.started,Date.UTC(2026,9,30,8,35,40),'a checkpoint uses the captured turn time rather than the accelerated duration')
const completed=await expenseCheckpoint({turn:'travel',event:'receipt-example',phase:'succeeded'})
const completedTask=completed.snapshot.tasks.find(task=>task.id===completed.taskId)!
const completedChild=completedTask.contentStream.items.find(item=>item.id.endsWith(':receipt-example'))
assert.equal(completedChild?.status,'succeeded')
assert.equal(completedChild?.id,child?.id,'an update preserves the child identity')
assert.deepEqual(await expenseCheckpoint({turn:'travel',event:'receipt-example',phase:'succeeded'}),completed,'the same checkpoint is reproducible')
const failed=await expenseCheckpoint({turn:'travel',phase:'done'})
assert.equal(failed.snapshot.tasks.find(task=>task.id===failed.taskId)?.status,'failed')
const recovered=await expenseCheckpoint({turn:'recovery',phase:'done'})
assert.equal(recovered.snapshot.tasks.find(task=>task.id===recovered.taskId)?.status,'succeeded')
assert.equal(recovered.snapshot.artifacts.length,3)
await assert.rejects(()=>expenseCheckpoint({turn:'initial',phase:'done'}),/question must be answered/)
await assert.rejects(()=>expenseCheckpoint({turn:'travel',event:'not-recorded',phase:'present'}),/Unknown event/)
await assert.rejects(()=>expenseCheckpoint({turn:'travel',event:'travel-intro',phase:'running'}),/Only a child task/)
await assert.rejects(()=>expenseCheckpoint({turn:'travel',phase:'invalid' as never}),/Unknown checkpoint phase/)
console.log('PASS expense checkpoints: real model ordering, waiting, stable child phases, failure and recovery')

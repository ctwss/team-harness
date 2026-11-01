import assert from 'node:assert/strict'
import {changeExpenseDemo,expenseBudget,expenseCents,expenseDemoInitial,expenseDemoRisk,loadExpenseDemo,saveExpenseDemo} from '../packages/demo/artifacts/expense-demo'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
import {upgradeRecordedExpense} from '../packages/demo/mock/recorded-expense-upgrade'
import {taskActivity} from '../packages/demo/conversation/presentation'
import {workspaceResource,rememberWorkspaceResource} from '../packages/demo/conversation/workspace-resources'
import {artifactComparison} from '../packages/demo/artifacts/content'

let state=expenseDemoInitial()
state=changeExpenseDemo(state,{type:'sample'})
assert.equal(changeExpenseDemo(state,{type:'submit'}),state,'a receipt cannot be submitted without explicit review')
state=changeExpenseDemo(state,{type:'review',value:true})
state=changeExpenseDemo(state,{type:'submit'})
assert.equal(state.status,'pending-first')
assert.equal(expenseBudget(state).pending,190400,'pending approval reserves budget')
assert.equal(changeExpenseDemo(state,{type:'sample'}),state,'an in-flight request cannot be replaced by a new example')
const rejected=changeExpenseDemo(state,{type:'reject'})
assert.equal(expenseBudget(rejected).pending,163600,'rejection releases the reservation')
assert.equal(rejected.reviewed,false,'a rejected form must be reviewed again')
state=changeExpenseDemo(state,{type:'approve'})
assert.equal(state.status,'pending-second')
state=changeExpenseDemo(state,{type:'approve'})
assert.equal(state.status,'approved')
assert.equal(expenseBudget(state).used,52480,'approval moves the expense from pending to used')
assert.equal(changeExpenseDemo(state,{type:'approve'}),state,'a repeated approval cannot double count')
state=changeExpenseDemo(state,{type:'sample'})
assert.equal(expenseDemoRisk(state).duplicate,true)
state=changeExpenseDemo(state,{type:'review',value:true})
assert.equal(changeExpenseDemo(state,{type:'submit'}),state,'a duplicate requires confirmation')
state=changeExpenseDemo(state,{type:'confirm-risk',value:true})
assert.equal(changeExpenseDemo(state,{type:'submit'}).status,'pending-first')
state=changeExpenseDemo(state,{type:'edit',field:'date',value:'2026-02-30'})
state=changeExpenseDemo(state,{type:'review',value:true})
state=changeExpenseDemo(state,{type:'confirm-risk',value:true})
assert.equal(changeExpenseDemo(state,{type:'submit'}),state,'invalid calendar dates are rejected')
let overspend=changeExpenseDemo(expenseDemoInitial(),{type:'sample'})
overspend=changeExpenseDemo(overspend,{type:'edit',field:'amount',value:'19000'})
overspend=changeExpenseDemo(overspend,{type:'review',value:true})
assert.equal(expenseDemoRisk(overspend).overBudget,true)
assert.equal(changeExpenseDemo(overspend,{type:'submit'}),overspend,'over-budget submission requires confirmation')
overspend=changeExpenseDemo(overspend,{type:'confirm-risk',value:true})
assert.equal(changeExpenseDemo(overspend,{type:'submit'}).status,'pending-first')
assert.equal(expenseCents('0'),undefined);assert.equal(expenseCents('2.345'),undefined)
const memory=new Map<string,string>(),storage={getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>{memory.set(key,value)}}
saveExpenseDemo(storage,'a',state)
assert.deepEqual(loadExpenseDemo(storage,'a'),state);assert.deepEqual(loadExpenseDemo(storage,'b'),expenseDemoInitial())

const model=new DemoModel(storage,()=>100000,false,false)
await model.openRecordedLongHistory('manus-long-expense')
const failedTurn=model.getSnapshot().tasks.find(task=>task.id==='example-manus-long-expense-4')!
assert.equal(taskActivity(failedTurn).title,'工作了 9m 58s','the recorded failed run retains its observed process duration')
assert.equal(taskActivity(failedTurn).state,'failed','the duration does not conceal the failed run state')
assert.equal(taskActivity(failedTurn).compact,true,'a finished process uses the shared compact header on both clients')
const recording=model.getSnapshot(),recordingScope='example-manus-long-expense-5'
const version2=recording.artifacts.find(artifact=>artifact.taskId==='example-manus-long-expense-3'&&artifact.development?.expenseRelease===2)!
const version3=recording.artifacts.find(artifact=>artifact.taskId==='example-manus-long-expense-5'&&artifact.development?.expenseRelease===3)!
const comparison=artifactComparison(recording,version3)!
assert.equal(comparison.summaryOnly,true,'expense comparisons identify their delivery-summary basis')
assert.ok(comparison.lines.some(line=>line.text.includes('虚构收据')),'the comparison uses the captured delivery text')
assert.ok(!comparison.lines.some(line=>line.text.includes('"pages"')),'a generic website fixture is not presented as expense source')
const policyTab=workspaceResource(recording,recordingScope,{kind:'tool',selection:{taskId:failedTurn.id,attempt:1,itemId:'expense-recording:travel-1:observed:0'}})!
const previewTab=workspaceResource(recording,recordingScope,{kind:'artifact',artifactId:version2.id})!
const latestTab=workspaceResource(recording,recordingScope,{kind:'artifact',artifactId:version3.id})!
assert.equal(policyTab.id,previewTab.id,'the observed code and its fixed app version share a reader')
assert.equal(rememberWorkspaceResource([policyTab],previewTab).length,1,'switching to the preview does not duplicate the app tab')
assert.equal(latestTab.id,previewTab.id,'expense versions keep one project tab while their fixed targets change')
assert.equal(rememberWorkspaceResource([previewTab],latestTab)[0].target.kind,'artifact')
assert.deepEqual(rememberWorkspaceResource([previewTab],latestTab)[0].target,latestTab.target,'the shared tab opens the selected fixed version')
assert.equal(workspaceResource(recording,'missing',policyTab.target),undefined,'the shared reader remains bound to its conversation')
const withoutVersion=structuredClone(recording);withoutVersion.artifacts=withoutVersion.artifacts.filter(item=>item.id!==version2.id)
assert.equal(workspaceResource(withoutVersion,recordingScope,policyTab.target)?.id,'expense-code','the recorded code remains readable when its preview is unavailable')
const legacy=structuredClone(model.getSnapshot()),root='example-manus-long-expense'
legacy.artifacts=legacy.artifacts.filter(item=>!item.taskId.startsWith(root))
for(const task of legacy.tasks.filter(item=>[root+'-2',root+'-3',root+'-5'].includes(item.id))){delete task.artifactId;delete task.development;delete task.output;delete task.previousArtifactId;task.chatOnly=true}
const unrelated=JSON.stringify(legacy.tasks.filter(item=>!item.id.startsWith(root)))
const edited=structuredClone(legacy);edited.tasks.find(task=>task.id===root+'-2')!.answer='用户修改的回答'
const editedBefore=JSON.stringify(edited)
assert.equal(upgradeRecordedExpense(edited),false);assert.equal(JSON.stringify(edited),editedBefore,'edited recordings are never rewritten')
storage.setItem(STORAGE_KEY,JSON.stringify(legacy))
const migrated=new DemoModel(storage,()=>100000,false)
assert.equal(migrated.getSnapshot().artifacts.filter(item=>item.taskId.startsWith(root)).length,3,'loading an exact prior recording adds its preview versions')
const migratedAgain=new DemoModel(storage,()=>100000,false)
assert.equal(migratedAgain.getSnapshot().artifacts.filter(item=>item.taskId.startsWith(root)).length,3,'the upgraded snapshot remains valid after reload')
migrated.dispose();migratedAgain.dispose()
assert.equal(upgradeRecordedExpense(legacy),true)
assert.deepEqual(legacy.artifacts.filter(item=>item.taskId.startsWith(root)).map(item=>item.version),[1,2,3])
assert.equal(JSON.stringify(legacy.tasks.filter(item=>!item.id.startsWith(root))),unrelated)
assert.equal(upgradeRecordedExpense(legacy),false,'the additive upgrade is idempotent')
model.dispose()
console.log('PASS expense demo: reviewed fictional receipt, budget reservation/release, approvals, duplicate protection, storage and guarded legacy upgrade')

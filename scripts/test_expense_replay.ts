import assert from 'node:assert/strict'
import {DemoModel,type StoragePort} from '../packages/demo/model'
import {activeQuestion,waitingForAnswer} from '../packages/demo/conversation/question'
import {expenseBudgetPrompt,expenseOriginalPrompt,expenseTravelPrompt} from '../packages/demo/mock/recorded-expense-conversation'
import {recordedExpenseProjectCode} from '../packages/demo/mock/recorded-expense-tool'
import {projectCodeFiles} from '../packages/demo/conversation/project-code'
import {taskActivity} from '../packages/demo/conversation/presentation'
import {projectTurnDelivery} from '../packages/demo/conversation/delivery'
import {workspaceResource} from '../packages/demo/conversation/workspace-resources'
import {questionFollowup} from '../packages/demo/conversation/question'

const values=new Map<string,string>()
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
let now=50000
let model=new DemoModel(storage,()=>now,false,false)
const root=await model.converse(undefined,expenseOriginalPrompt,'developer','workstation',[],undefined,[],'auto',undefined,'mobile-app')
const find=(id:string)=>model.getSnapshot().tasks.find(task=>task.id===id)!
assert.equal(find(root).title,'构建移动端报销审批与预算管理应用','the sidebar uses the recorded task title')
assert.equal(find(root).contentStream.items.length,0,'submitting starts a run, not a completed history')
now+=700;model.advance()
assert.deepEqual(find(root).contentStream.items.map(item=>item.type),['chat'])
model.dispose();model=new DemoModel(storage,()=>now,false,false)
assert.equal(find(root).replay?.cursor,1,'reload preserves playback progress')
now+=10000;model.advance()
const question=activeQuestion(find(root))!
assert.equal(recordedExpenseProjectCode.files.find(file=>file.path==='plan.md')?.content,'# '+question.preview?.title+'\n\n'+question.preview?.excerpt,'the question and project workspace share the captured plan')
assert.deepEqual(projectCodeFiles(recordedExpenseProjectCode,1).map(file=>file.id),['plan'],'v1 cannot present the v2 code excerpt as its own')
assert.deepEqual(projectCodeFiles(recordedExpenseProjectCode,2).map(file=>file.id),['policy','plan'])
assert.deepEqual(projectCodeFiles(recordedExpenseProjectCode,3).map(file=>file.id),['policy','plan','todo'])
assert.ok(waitingForAnswer(find(root)))
assert.equal(question.response,undefined,'recorded selection must not be pre-applied')
assert.equal(find(root).contentStream.items.at(-1)?.type,'question')
await model.answerQuestion(root,question.id,['continue'],'')
const build=model.getSnapshot().tasks.find(task=>task.parentTaskId===root)!
assert.equal(find(root).status,'succeeded')
assert.equal(build.prompt,'按方案继续，先预留会计系统接入')
assert.equal(questionFollowup(model.getSnapshot(),root,question.id)?.id,build.id,'the answered card resolves its actual next turn')
assert.equal(build.contentStream.items.length,0)
now+=2100;model.advance()
const activeJob=find(build.id).contentStream.items.find(item=>item.type==='job')
assert.equal(activeJob?.status,'running','recorded child starts as a visibly simulated running job')
assert.equal(activeJob?.resultPreview,undefined,'a running job cannot reveal its final result early')
now+=700;model.advance()
assert.equal(find(build.id).contentStream.items.find(item=>item.id===activeJob?.id&&item.type==='job')?.status,'succeeded','the same child identity receives its recorded result')
now+=20000;model.advance()
assert.equal(find(build.id).status,'succeeded')
assert.equal(find(build.id).responseSurvey,undefined,'a survey is not invented for other recorded turns')
assert.equal(model.getSnapshot().artifacts.find(item=>item.taskId===build.id)?.version,1)
now+=1
const budget=await model.converse(root,expenseBudgetPrompt)
now+=20000;model.advance()
assert.equal(find(budget).status,'succeeded')
assert.equal(model.getSnapshot().artifacts.find(item=>item.taskId===budget)?.version,2)
now+=1
const travel=await model.converse(root,expenseTravelPrompt)
now+=1400;model.advance()
assert.ok(find(travel).contentStream.items.length>=2)
await model.stop(travel)
assert.equal(find(travel).status,'cancelled')
await model.retry(travel)
assert.equal(find(travel).replay?.cursor,0)
assert.equal(find(travel).attemptHistory?.length,1)
now+=20000;model.advance()
assert.equal(find(travel).status,'failed')
assert.match(find(travel).answer.text!,/凭据不可用/)
assert.equal(taskActivity(find(travel)).durationSeconds,598,'the display uses the observed work duration, not the accelerated playback time')
assert.equal(model.getSnapshot().artifacts.length,2,'failed run cannot fabricate a deliverable')
now+=1
const recovery=await model.converse(root,'请继续。')
now+=20000;model.advance()
assert.equal(find(recovery).status,'succeeded')
assert.equal(find(recovery).recoveryOf,travel)
assert.deepEqual(find(recovery).responseSurvey,{attempt:1,status:'offered',allowCollectInfo:false},'the observed recovery survey is local and tied to the current attempt')
const recoveryCheck=find(recovery).contentStream.items.find(item=>item.id===recovery+':1:recovery-1')
assert.ok(recoveryCheck?.type==='tool'&&recoveryCheck.observedActions?.some(action=>action.icon==='terminal'&&action.title.includes('命令片段')&&!action.detail),'the recorded command fragment is visible without inventing terminal output')
const data=model.getSnapshot(),v2=data.artifacts.find(item=>item.taskId===budget)!,selection={taskId:travel,attempt:2,itemId:travel+':2:travel-1:observed:0'}
const code=workspaceResource(data,recovery,{kind:'tool',selection}),preview=workspaceResource(data,recovery,{kind:'artifact',artifactId:v2.id})
assert.equal(code?.id,preview?.id,'a new run opens the exact captured project version without a fixed task ID')
const missingVersion=structuredClone(data);missingVersion.artifacts=missingVersion.artifacts.filter(item=>item.id!==v2.id)
assert.match(workspaceResource(missingVersion,recovery,{kind:'tool',selection})?.id??'',/^project-code:/,'missing v2 does not open v1')
assert.equal(model.getSnapshot().artifacts.find(item=>item.taskId===recovery)?.version,3)
const noAnswer=structuredClone(find(recovery));noAnswer.answer={text:''}
assert.equal(noAnswer.answer.text,'','an empty recorded answer remains empty')
assert.equal(projectTurnDelivery(noAnswer).hasFinalMessage,false)
await model.updateResponseSurvey(recovery,1,{kind:'rate',score:4})
await model.updateResponseSurvey(recovery,1,{kind:'skip'})
assert.equal(find(recovery).responseSurvey?.status,'skipped')
await assert.rejects(model.updateResponseSurvey(recovery,2,{kind:'rate',score:3}),'another attempt cannot modify the local survey')
model.dispose()
const otherValues=new Map<string,string>(),otherStorage:StoragePort={getItem:key=>otherValues.get(key)??null,setItem:(key,value)=>{otherValues.set(key,value)}}
const alternative=new DemoModel(otherStorage,()=>now,false,false),other=await alternative.create(expenseOriginalPrompt)
now+=10000;alternative.advance();const otherQuestion=activeQuestion(alternative.getSnapshot().tasks.find(task=>task.id===other)!)!
await alternative.answerQuestion(other,otherQuestion.id,['provide'],'')
const otherTask=alternative.getSnapshot().tasks.find(task=>task.id===other)!
assert.equal(activeQuestion(otherTask),undefined)
assert.equal(otherTask.contentStream.items.find(item=>item.type==='question')?.question.replyInNextTurn,undefined,'an unrecorded selection remains visible in the card')
const similar=await alternative.create(expenseOriginalPrompt+' 请不要联网。')
assert.equal(alternative.getSnapshot().tasks.find(task=>task.id===similar)?.replay,undefined,'similar prompts cannot be presented as the recorded task')
const unrecorded=await alternative.followup(other,'按方案继续，先预留会计系统接入')
assert.equal(alternative.getSnapshot().tasks.find(task=>task.id===unrecorded)?.replay,undefined,'an unrecorded choice cannot enter the recorded continuation')
alternative.dispose()

// Answering the recorded question and creating its next turn must be one
// persistence operation: otherwise a failed second write strands the user.
const atomicValues=new Map<string,string>()
let writes=0,failWrite=0
const atomicStorage:StoragePort={getItem:key=>atomicValues.get(key)??null,setItem:(key,value)=>{if(++writes===failWrite)throw new Error('simulated storage failure');atomicValues.set(key,value)}}
const atomic=new DemoModel(atomicStorage,()=>now,false,false),atomicRoot=await atomic.create(expenseOriginalPrompt)
now+=10000;atomic.advance()
const atomicQuestion=activeQuestion(atomic.getSnapshot().tasks.find(task=>task.id===atomicRoot)!)!
const beforeAnswer=JSON.stringify(atomic.getSnapshot())
writes=0;failWrite=1
await assert.rejects(()=>atomic.answerQuestion(atomicRoot,atomicQuestion.id,['continue'],''),/simulated storage failure/)
assert.equal(JSON.stringify(atomic.getSnapshot()),beforeAnswer,'a failed write leaves the question answerable')
writes=0;failWrite=2
await atomic.answerQuestion(atomicRoot,atomicQuestion.id,['continue'],'')
assert.equal(writes,1,'the answer and recorded continuation share one committed snapshot')
assert.equal(atomic.getSnapshot().tasks.filter(task=>task.parentTaskId===atomicRoot&&task.replay?.turn===1).length,1)
failWrite=0
await atomic.answerQuestion(atomicRoot,atomicQuestion.id,['continue'],'')
assert.equal(atomic.getSnapshot().tasks.filter(task=>task.parentTaskId===atomicRoot&&task.replay?.turn===1).length,1,'repeating a successful choice does not create another continuation')
atomic.dispose()

const connectorValues=new Map<string,string>()
const connectorStorage:StoragePort={getItem:key=>connectorValues.get(key)??null,setItem:(key,value)=>{connectorValues.set(key,value)}}
const connectorModel=new DemoModel(connectorStorage,()=>now,false,false)
const connector=await connectorModel.addAppConnection({definitionId:'github'})
const connectorRoot=await connectorModel.create(expenseOriginalPrompt,'developer','workstation',false,undefined,[],[connector])
now+=10000;connectorModel.advance()
const connectorQuestion=activeQuestion(connectorModel.getSnapshot().tasks.find(task=>task.id===connectorRoot)!)!
await connectorModel.connectorFailure(connector)
const beforeBlocked=JSON.stringify(connectorModel.getSnapshot())
await assert.rejects(()=>connectorModel.answerQuestion(connectorRoot,connectorQuestion.id,['continue'],''))
assert.equal(JSON.stringify(connectorModel.getSnapshot()),beforeBlocked,'a blocked continuation leaves the recorded question unanswered')
await connectorModel.reconnectAppConnection(connector)
await connectorModel.answerQuestion(connectorRoot,connectorQuestion.id,['continue'],'')
assert.equal(connectorModel.getSnapshot().tasks.filter(task=>task.parentTaskId===connectorRoot&&task.replay?.turn===1).length,1,'the choice can be retried after the connector recovers')
connectorModel.dispose()
console.log('PASS expense replay: submission, ordered events, confirmation, refresh, stop/retry, failure and three deliverables')

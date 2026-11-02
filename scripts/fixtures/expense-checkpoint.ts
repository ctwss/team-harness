import {DemoModel,type StoragePort,type Task} from '../../packages/demo/model'
import {activeQuestion,waitingForAnswer} from '../../packages/demo/conversation/question'
import {recordedExpenseConversation} from '../../packages/demo/mock/recorded-expense-conversation'

export type CheckpointPhase='present'|'running'|'succeeded'|'done'
export interface ExpenseCheckpointRequest {turn:string;event?:string;phase:CheckpointPhase}

/** List replayable states from the recorded event stream rather than a second scenario registry. */
export function expenseCheckpointCatalog(){
 const prefix='expense-recording:'
 return recordedExpenseConversation.turns.map(turn=>({
  turn:turn.key,prompt:turn.prompt,terminal:!turn.contentStream?.items.some(item=>item.type==='question'),
  events:(turn.contentStream?.items??[]).map(item=>({event:item.id.startsWith(prefix)?item.id.slice(prefix.length):item.id,type:item.type,phases:item.type==='job'&&item.status==='succeeded'?['present','running','succeeded']:['present']})),
 }))
}

/** Test-only replay through the real model; no application state is fabricated. */
export async function expenseCheckpoint(request:ExpenseCheckpointRequest){
 if(!['present','running','succeeded','done'].includes(request.phase))throw new Error('Unknown checkpoint phase: '+request.phase)
 const turns=recordedExpenseConversation.turns,index=turns.findIndex(turn=>turn.key===request.turn)
 if(index<0)throw new Error('Unknown recorded turn: '+request.turn)
 if(request.phase==='done'&&request.event)throw new Error('A completed turn cannot specify an event')
 if(request.phase!=='done'&&!request.event)throw new Error('An event is required for this checkpoint')
 const source=turns[index].contentStream?.items.find(item=>item.id==='expense-recording:'+request.event)
 if(request.event&&!source)throw new Error('Unknown event for recorded turn: '+request.event)
 if((request.phase==='running'||request.phase==='succeeded')&&source?.type!=='job')throw new Error('Only a child task has a running or succeeded phase')
 const values=new Map<string,string>(),storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
 let now=Date.UTC(2026,9,30,8,9),taskId=''
 const model=new DemoModel(storage,()=>now,false,false)
 const task=():Task=>{const found=model.getSnapshot().tasks.find(item=>item.id===taskId);if(!found)throw new Error('Recorded task is missing');return found}
 const stepUntil=(predicate:()=>boolean)=>{
  for(let i=0;i<200&&!predicate();i++){
   if(waitingForAnswer(task()))throw new Error('A recorded question must be answered before continuing')
   if(!['queued','running'].includes(task().status))throw new Error('Recorded turn ended before the checkpoint')
   now+=700;model.advance()
  }
  if(!predicate())throw new Error('Recorded checkpoint did not become reachable')
 }
 try{
  const root=await model.converse(undefined,turns[0].prompt,'developer','workstation',[],undefined,[],'auto',undefined,'mobile-app')
  taskId=root
  for(let i=0;i<index;i++){
   if(i===0){
    stepUntil(()=>!!activeQuestion(task()))
    const question=activeQuestion(task())!
    now=Math.max(now,turns[1].startedAt??now)
    await model.answerQuestion(taskId,question.id,['continue'],'')
    const next=model.getSnapshot().tasks.find(item=>item.parentTaskId===root&&item.replay?.turn===1)
    if(!next)throw new Error('Recorded continuation was not created')
    taskId=next.id
   }else{
    stepUntil(()=>!['queued','running'].includes(task().status))
    now=Math.max(now+1,turns[i+1].startedAt??now+1)
    taskId=await model.converse(root,turns[i+1].prompt)
   }
  }
  if(request.phase==='done')stepUntil(()=>!['queued','running'].includes(task().status))
  else stepUntil(()=>{
   const item=task().contentStream.items.find(entry=>entry.id===taskId+':'+task().attempt+':'+request.event)
   return !!item&&(request.phase==='present'||item.type==='job'&&item.status===request.phase)
  })
  const current=task().contentStream.items.find(entry=>entry.id===taskId+':'+task().attempt+':'+request.event)
  const transient=current?.type==='job'&&current.status==='running'&&source?.type==='job'&&source.status==='succeeded'
  return {snapshot:structuredClone(model.getSnapshot()),taskId,clock:now,request,provenance:transient?'simulated-transient':'recorded-sequence-local-replay'}
 }finally{model.dispose()}
}

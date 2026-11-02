import type {Artifact,Snapshot,Task,TaskAnswer} from '../model'
import {conversationScope} from '../collaboration'
import {updateContentEvent,type ContentEvent} from '../conversation/content-stream'
import {recordedExpenseConversation} from './recorded-expense-conversation'

/** The sequence is recorded; the 700 ms playback cadence is a local simulation. */
export interface ExpenseReplay {kind:'expense';turn:number;cursor:number}
const interval=700
const turns=recordedExpenseConversation.turns

export function expenseReplayFor(prompt:string,parent?:Task):ExpenseReplay|undefined {
 const turn=parent?.replay?.kind==='expense'?parent.replay.turn+1:parent? -1:0
 if(parent?.replay){
  const expected=turns[parent.replay.turn].status??'succeeded'
  if(parent.status!==expected)return
  if(parent.replay.turn===0){const choice=parent.contentStream.items.find(item=>item.type==='question');if(choice?.type!=='question'||choice.question.response?.selected.length!==1||choice.question.response.selected[0]!=='continue'||choice.question.response.text)return}
 }
 return turn>=0&&turn<turns.length&&turns[turn].prompt===prompt?{kind:'expense',turn,cursor:0}:undefined
}
export function validExpenseReplay(replay:unknown,prompt:string):replay is ExpenseReplay {
 if(!replay||typeof replay!=='object')return false
 const item=replay as Partial<ExpenseReplay>,turn=item.turn
 return item.kind==='expense'&&typeof turn==='number'&&Number.isInteger(turn)&&turn>=0&&turn<turns.length&&turns[turn].prompt===prompt&&typeof item.cursor==='number'&&Number.isInteger(item.cursor)&&item.cursor>=0&&item.cursor<=(turns[turn].contentStream?.items.length??0)
}
export function expenseReplayTurn(replay:ExpenseReplay){return turns[replay.turn]}

/** Scope every recorded identity to the actual task and retry, not a fixture task ID. */
function scoped<T>(value:T,task:Task):T {
 if(typeof value==='string')return (value.startsWith('expense-recording:')?task.id+':'+task.attempt+':'+value.slice('expense-recording:'.length):value) as T
 if(Array.isArray(value))return value.map(item=>scoped(item,task)) as T
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,scoped(item,task)])) as T
 return value
}
function scheduledCursor(task:Task,now:number):number {
 const events=turns[task.replay!.turn].contentStream?.items??[]
 return Math.min(events.length,Math.max(0,Math.floor((now-task.started)/interval)))
}
export function expenseReplayNeedsTick(task:Task,now:number):boolean {
 const replay=task.replay!,events=turns[replay.turn].contentStream?.items??[]
 return scheduledCursor(task,now)>replay.cursor||replay.cursor===events.length&&now-task.started>=(events.length+1)*interval
}
/** Replay recorded events in order; confirmation always waits for a real user choice. */
export function advanceExpenseReplay(state:Snapshot,task:Task,now:number):void {
 const replay=task.replay!,turn=turns[replay.turn],events=turn.contentStream?.items??[],target=scheduledCursor(task,now)
 if(task.status==='queued'&&target>0){task.status='running';task.events!.push({status:'running',at:now})}
 const finishPreviousJob=()=>{
  const source=events[replay.cursor-1]
  if(source?.type!=='job')return
  const complete=scoped(structuredClone(source),task),current=task.contentStream.items.find(item=>item.id===complete.id)
  if(current?.type==='job'&&current.status==='running')updateContentEvent(task.contentStream,complete)
 }
 while(replay.cursor<target){
  finishPreviousJob()
  const event=scoped(structuredClone(events[replay.cursor]),task) as ContentEvent
  if(event.type==='question')delete event.question.response
  // The recorded sequence is authoritative; this transient state and its cadence are local simulation.
  if(event.type==='job'&&event.status==='succeeded'){event.status='running';delete event.durationSeconds;delete event.steps;delete event.resultPreview;delete event.completionMarkdown}
  updateContentEvent(task.contentStream,event);replay.cursor++
  if(event.type==='question'){task.events!.push({status:'waitingAnswer',at:now});return}
 }
 task.step=Math.min(3,Math.floor(replay.cursor/Math.max(1,events.length)*4))
 if(replay.cursor<events.length||now-task.started<(events.length+1)*interval)return
 finishPreviousJob()
 task.status=turn.status??'succeeded';task.step=4;task.answer=scoped(structuredClone(turn.answer) as TaskAnswer,task);task.answer.deliveryKind='result';if(turn.duration!==undefined)task.recordedDurationSeconds=turn.duration/1000
 if(turn.suggestion)task.suggestion=scoped(structuredClone(turn.suggestion),task)
 if(turn.responseSurvey&&task.status==='succeeded')task.responseSurvey={...structuredClone(turn.responseSurvey),attempt:task.attempt}
 if(turn.recoveryOf&&task.parentTaskId)task.recoveryOf=task.parentTaskId
 if(task.answer.text||task.answer.contents?.blocks.length)updateContentEvent(task.contentStream,{id:task.id+':'+task.attempt+':answer',type:'answer'})
 if(turn.development&&task.status==='succeeded'){
  const root=conversationScope(state,task.id)
  const previous=state.artifacts.filter(artifact=>conversationScope(state,artifact.taskId)===root&&artifact.development?.expenseRelease).sort((a,b)=>b.version-a.version)[0]
  const artifact:Artifact={id:'artifact-'+task.id+'-'+task.attempt,taskId:task.id,title:turn.deliverable?.title??turn.development.name,kind:'website',version:(previous?.version??0)+1,approved:false,content:turn.answer.text,created:now,...(previous?{previousArtifactId:previous.id}:{}),development:structuredClone(turn.development),...(turn.projectCode?{projectCode:structuredClone(turn.projectCode)}:{})}
  task.development=structuredClone(turn.development);task.output='website';task.artifactId=artifact.id;task.previousArtifactId=previous?.id
  state.artifacts.unshift(artifact)
  updateContentEvent(task.contentStream,{id:task.id+':'+task.attempt+':artifact',type:'artifact',artifactId:artifact.id})
 }
 task.events!.push({status:task.status,at:now})
}

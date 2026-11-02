import type {BranchContext} from '../../../packages/demo/conversation/branch'
import {activeQuestion,questionFollowup,waitingForAnswer} from '../../../packages/demo/conversation/question'
import {useQuestionDraft} from './useQuestionDraft'
import {mobileQuestionDrafts} from '../model'
import {emptyComposer,consumeSubmission,submissionSnapshot,restoreSubmission,addComposerReference,addArtifactSource,addCanvasMark,restoreCanvasMarksFromEditor,continueFromHistory,type ComposerDraft,type SubmittedDraft} from '../../../packages/demo/browser/composers'
import {insertCanvasMark,removeCanvasMark} from '../../../packages/demo/browser/chat-editor'
import {cloneCanvasDraftMarks,type CanvasDraftMark} from '../../../packages/demo/conversation/canvas-mark'
import type {CanvasMarkPort} from '../../../packages/demo/browser/image-canvas-marks'
import {type ContextReference} from '../../../packages/demo/conversation/context'
import {computed,onMounted,onUnmounted,ref,shallowRef,triggerRef,watch,type Ref} from 'vue'
import type {Snapshot,Task,DemoModel,QueuedTurn,ConversationMode,MessageFeature} from '../../../packages/demo/model'
import type {ChatAttachment} from '../../../packages/demo/attachments'
import {conversationInfo,conversationTask,conversationScope,latestTask} from '../../../packages/demo/collaboration'
import {conversationKey} from '../../../packages/demo/conversation/queries'
import {presentConversation,taskStatusLabel} from '../../../packages/demo/conversation/presentation'
import {conversationComposer} from '../../../packages/demo/composer'
import {enabledConnections} from '../../../packages/demo/connectors'
import {clearMobileComposers,mobileComposer,saveMobileComposer,mobileConversationPanels} from '../model'
import {text} from '../../../packages/demo/i18n'

type Run=<T>(operation:()=>Promise<T>)=>Promise<T|undefined>
interface ConversationControllerOptions {
 data:Ref<Snapshot>;scope:Ref<string|undefined>;selectedBot:Ref<string>;selectedMachine:Ref<string>;mode:Ref<ConversationMode>
 model:()=>DemoModel;run:Run;navigate:(id:string)=>void;active?:()=>boolean
}

/** The cached page owns this controller; the App continues to own the only business model. */
export function useConversationController({data,scope,selectedBot,selectedMachine,mode,model,run,navigate,active=()=>true}:ConversationControllerOptions){
 const draft=ref(''),attachments=ref<ChatAttachment[]>([]),connectorIds=ref<string[]|undefined>(),references=ref<ContextReference[]>([]),canvasMarks=ref<CanvasDraftMark[]>(),branch=ref<BranchContext>(),failed=ref<SubmittedDraft>(),sending=ref(false)
 const panels=shallowRef(mobileConversationPanels)
 let unsubscribePanels:(()=>void)|undefined
 onMounted(()=>{unsubscribePanels=panels.value.subscribe(()=>triggerRef(panels))})
 onUnmounted(()=>unsubscribePanels?.())
 const composerScope=computed(()=>conversationKey(data.value,scope.value))
 let restoring=false
 function restore(saved:ComposerDraft){restoring=true;draft.value=saved.draft;attachments.value=saved.attachments;connectorIds.value=saved.connectorIds;references.value=saved.references??[];canvasMarks.value=saved.canvasMarks;branch.value=saved.branch;failed.value=saved.failed;restoring=false}
 function resetComposers(){clearMobileComposers();restore(emptyComposer())}
 watch(()=>({key:composerScope.value,visible:active()}),({key,visible})=>{if(visible)restore(mobileComposer(key))},{immediate:true,flush:'sync'})
 watch([draft,attachments,connectorIds,references,canvasMarks,branch,failed],()=>{if(!restoring)saveMobileComposer(composerScope.value,{draft:draft.value,attachments:attachments.value,connectorIds:connectorIds.value,references:references.value,...(canvasMarks.value?{canvasMarks:canvasMarks.value}:{}),branch:branch.value,failed:failed.value})},{flush:'sync'})
 function addReference(reference:ContextReference,prompt?:string){const next=addComposerReference(mobileComposer(composerScope.value),reference,prompt);saveMobileComposer(composerScope.value,next);restore(next)}
 function reuseHistory(task:Task){void run(async()=>{const next=continueFromHistory(mobileComposer(composerScope.value),task,composerScope.value);saveMobileComposer(composerScope.value,next);restore(next);model().notify(text('historyAdded'))})}
 function sourceArtifact(artifact:Snapshot['artifacts'][number],sourceScope:string){const next=addArtifactSource(mobileComposer(composerScope.value),artifact,sourceScope,composerScope.value);saveMobileComposer(composerScope.value,next);restore(next)}
 function recover(){void run(async()=>{const next=restoreSubmission(mobileComposer(composerScope.value));saveMobileComposer(composerScope.value,next);restore(next)})}
 const queued=computed<QueuedTurn[]>(()=>(data.value.queuedTurns??[]).filter(item=>item.scope===composerScope.value))
 const currentTask=computed(()=>scope.value?conversationTask(data.value,scope.value):undefined)
 const question=computed(()=>currentTask.value&&waitingForAnswer(currentTask.value)?activeQuestion(currentTask.value):undefined)
 const canvasMarkPort:CanvasMarkPort={
  insert(mark){if(question.value)return false;const current=mobileComposer(composerScope.value),node=document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]');if(!node||node.dataset.editorSource!==current.draft)return false;try{return insertCanvasMark(node,mark,next=>{const updated=addCanvasMark(current,next,mark);saveMobileComposer(composerScope.value,updated);restore(updated);return true})}catch(error){model().notify(error instanceof Error?error.message:String(error));return false}},
  remove(id){if(question.value)return false;const current=mobileComposer(composerScope.value),node=document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]');if(!node||node.dataset.editorSource!==current.draft)return false;return removeCanvasMark(node,id,next=>{const updated={...current,draft:next};saveMobileComposer(composerScope.value,updated);restore(updated);return true})},
 }
 function restoreCanvasMarks(draft:string,marks:CanvasDraftMark[]){if(question.value)return;const current=mobileComposer(composerScope.value);try{const next=restoreCanvasMarksFromEditor(current,draft,marks);saveMobileComposer(composerScope.value,next);restore(next)}catch(error){model().notify(error instanceof Error?error.message:String(error))}}
 const answerDraft=useQuestionDraft(()=>question.value)
 const editorDraft=computed({get:()=>question.value&&!question.value.approval&&!question.value.queue&&!question.value.secret?answerDraft.value.note:draft.value,set:value=>{if(question.value&&!question.value.approval&&!question.value.queue&&!question.value.secret)mobileQuestionDrafts.set(question.value,{note:value});else draft.value=value}})
 const canAnswer=computed(()=>!question.value?.approval&&!question.value?.queue&&!question.value?.secret&&(!!answerDraft.value.selected.length||!!answerDraft.value.note.trim()))
 const currentInfo=computed(()=>scope.value?conversationInfo(data.value,scope.value):undefined)
 const conversation=computed(()=>scope.value&&currentInfo.value?presentConversation(data.value,scope.value,panels.value):undefined)
 const routing=computed(()=>conversationComposer(data.value,scope.value,draft.value,selectedBot.value,selectedMachine.value))
 const botId=computed(()=>routing.value.botId),machineId=computed(()=>routing.value.machineId)
 const recipientHint=computed(()=>routing.value.recipientHint)
 const blocked=computed(()=>routing.value.blocked?text(routing.value.blocked):'')
 const activeConnectorIds=computed(()=>enabledConnections(data.value.appConnections,connectorIds.value??currentTask.value?.connectors?.map(c=>c.id)??[]).map(c=>c.id))
 const statusLabel=computed(()=>currentTask.value?taskStatusLabel(currentTask.value):'queued')
 const work=computed(()=>conversation.value?.work),goal=computed(()=>work.value?.goal),files=computed(()=>conversation.value?.files??[])
 async function submit(fail=false,messageFeature?:MessageFeature){
  if(sending.value||scope.value&&!conversation.value)return
  if(question.value?.approval||question.value?.queue||question.value?.secret)return
  if(question.value&&currentTask.value){const q=question.value,task=currentTask.value;const ok=await mobileQuestionDrafts.submit(q,(selected,note)=>run(()=>model().answerQuestion(task.id,q.id,selected,note)));if(ok){const next=questionFollowup(model().getSnapshot(),task.id,q.id);if(next&&scope.value===task.id&&active())navigate(next.id);else requestAnimationFrame(()=>document.getElementById('question-'+q.id)?.focus({preventScroll:true}))}return}
  sending.value=true
  const submittedScope=composerScope.value,submittedId=scope.value
  const submitted=submissionSnapshot({...mobileComposer(submittedScope),connectorIds:activeConnectorIds.value}),bot=botId.value,machine=machineId.value
  const queueing=!!scope.value&&routing.value.busy&&routing.value.recipient.kind==='bot'
  try{
   const result=await run(()=>fail?model().create('演示：设计并实现团队首页',bot,machine,true):queueing?model().queue(submittedId!,submitted.draft,bot,machine,submitted.attachments,submitted.connectorIds,submitted.references,mode.value,submitted.canvasMarks):model().converse(submittedId,submitted.draft,bot,machine,submitted.attachments,submitted.connectorIds,submitted.references,mode.value,submitted.branch,messageFeature,submitted.canvasMarks))
   if(result){
    const remaining=consumeSubmission(mobileComposer(submittedScope),submitted)
    saveMobileComposer(submittedScope,remaining)
    if(active()&&composerScope.value===submittedScope){
     if(!submittedId){saveMobileComposer(result,{...remaining,connectorIds:submitted.connectorIds});saveMobileComposer(submittedScope,{draft:'',attachments:[]})}
     if(queueing){restore(remaining);return}
     restore(remaining);navigate(result)
    }
   }else{
    const remaining={...mobileComposer(submittedScope),failed:submitted};saveMobileComposer(submittedScope,remaining)
    if(composerScope.value===submittedScope)restore(remaining)
   }
  }finally{sending.value=false}
 }
 function stop(){const task=currentTask.value;if(task)void run(()=>model().stop(task.id))}
 function removeQueued(id:string){void run(()=>model().removeQueued(id))}
 function sendQueuedNow(id:string){void run(()=>model().sendQueuedNow(id))}
 function editQueued(item:QueuedTurn){const next={draft:item.draft??item.prompt,attachments:item.attachments,connectorIds:item.connectorIds,references:item.references??[],...(item.canvasMarks?.length?{canvasMarks:cloneCanvasDraftMarks(item.canvasMarks)}:{})};saveMobileComposer(composerScope.value,next);restore(next);void run(()=>model().removeQueued(item.id))}
 let queueWatch=false
 watch([()=>data.value.revision,()=>queued.value.length],()=>{if(!scope.value)return;if(queued.value.length){queueWatch=true;return}if(!queueWatch)return;const latest=latestTask(data.value.tasks.filter(task=>conversationScope(data.value,task.id)===composerScope.value));queueWatch=false;if(latest&&latest.id!==scope.value)navigate(latest.id)})
 return {branch,queued,removeQueued,sendQueuedNow,editQueued,draft:editorDraft,canvasMarks,canvasMarkPort,restoreCanvasMarks,question,canAnswer,answerSubmitting:computed(()=>answerDraft.value.submitting),attachments,connectorIds,references,failed,resetComposers,addReference,sourceArtifact,reuseHistory,recover,sending,panels,conversation,currentTask,currentInfo,work,goal,files,routing,botId,machineId,recipientHint,blocked,activeConnectorIds,statusLabel,submit,stop}
}

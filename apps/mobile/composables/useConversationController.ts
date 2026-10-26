import type {BranchContext} from '../../../packages/demo/conversation/branch'
import {waitingForAnswer} from '../../../packages/demo/conversation/question'
import {useQuestionDraft} from './useQuestionDraft'
import {mobileQuestionDrafts} from '../model'
import {consumeSubmission,submissionSnapshot,restoreSubmission,addComposerReference,addArtifactSource,continueFromHistory,type ComposerDraft,type SubmittedDraft} from '../../../packages/demo/browser/composers'
import {type ContextReference} from '../../../packages/demo/conversation/context'
import {computed,onMounted,onUnmounted,ref,shallowRef,triggerRef,watch,type Ref} from 'vue'
import type {Snapshot,Task,DemoModel,QueuedTurn,ConversationMode} from '../../../packages/demo/model'
import type {ChatAttachment} from '../../../packages/demo/attachments'
import {conversationInfo,conversationTask,conversationScope,latestTask} from '../../../packages/demo/collaboration'
import {conversationKey} from '../../../packages/demo/conversation/queries'
import {presentConversation,taskStatusLabel} from '../../../packages/demo/conversation/presentation'
import {conversationComposer} from '../../../packages/demo/composer'
import {enabledConnections} from '../../../packages/demo/connectors'
import {mobileComposer,saveMobileComposer,mobileConversationPanels} from '../model'
import {text} from '../../../packages/demo/i18n'

type Run=<T>(operation:()=>Promise<T>)=>Promise<T|undefined>
interface ConversationControllerOptions {
 data:Ref<Snapshot>;scope:Ref<string|undefined>;selectedBot:Ref<string>;selectedMachine:Ref<string>;mode:Ref<ConversationMode>
 model:()=>DemoModel;run:Run;navigate:(id:string)=>void;active?:()=>boolean
}

/** The cached page owns this controller; the App continues to own the only business model. */
export function useConversationController({data,scope,selectedBot,selectedMachine,mode,model,run,navigate,active=()=>true}:ConversationControllerOptions){
 const draft=ref(''),attachments=ref<ChatAttachment[]>([]),connectorIds=ref<string[]|undefined>(),references=ref<ContextReference[]>([]),branch=ref<BranchContext>(),failed=ref<SubmittedDraft>(),sending=ref(false)
 const panels=shallowRef(mobileConversationPanels)
 let unsubscribePanels:(()=>void)|undefined
 onMounted(()=>{unsubscribePanels=panels.value.subscribe(()=>triggerRef(panels))})
 onUnmounted(()=>unsubscribePanels?.())
 const composerScope=computed(()=>conversationKey(data.value,scope.value))
 let restoring=false
 function restore(saved:ComposerDraft){restoring=true;draft.value=saved.draft;attachments.value=saved.attachments;connectorIds.value=saved.connectorIds;references.value=saved.references??[];branch.value=saved.branch;failed.value=saved.failed;restoring=false}
 watch(()=>({key:composerScope.value,visible:active()}),({key,visible})=>{if(visible)restore(mobileComposer(key))},{immediate:true,flush:'sync'})
 watch([draft,attachments,connectorIds,references,branch,failed],()=>{if(!restoring)saveMobileComposer(composerScope.value,{draft:draft.value,attachments:attachments.value,connectorIds:connectorIds.value,references:references.value,branch:branch.value,failed:failed.value})},{flush:'sync'})
 function addReference(reference:ContextReference,prompt?:string){const next=addComposerReference(mobileComposer(composerScope.value),reference,prompt);saveMobileComposer(composerScope.value,next);restore(next)}
 function reuseHistory(task:Task){void run(async()=>{const next=continueFromHistory(mobileComposer(composerScope.value),task,composerScope.value);saveMobileComposer(composerScope.value,next);restore(next);model().notify(text('historyAdded'))})}
 function sourceArtifact(artifact:Snapshot['artifacts'][number],sourceScope:string){const next=addArtifactSource(mobileComposer(composerScope.value),artifact,sourceScope,composerScope.value);saveMobileComposer(composerScope.value,next);restore(next)}
 function recover(){void run(async()=>{const next=restoreSubmission(mobileComposer(composerScope.value));saveMobileComposer(composerScope.value,next);restore(next)})}
 const queued=computed<QueuedTurn[]>(()=>(data.value.queuedTurns??[]).filter(item=>item.scope===composerScope.value))
 const currentTask=computed(()=>scope.value?conversationTask(data.value,scope.value):undefined)
 const question=computed(()=>currentTask.value&&waitingForAnswer(currentTask.value)?currentTask.value.question:undefined)
 const answerDraft=useQuestionDraft(()=>question.value)
 const editorDraft=computed({get:()=>question.value?answerDraft.value.note:draft.value,set:value=>{if(question.value)mobileQuestionDrafts.set(question.value,{note:value});else draft.value=value}})
 const canAnswer=computed(()=>!!answerDraft.value.selected.length||!!answerDraft.value.note.trim())
 const currentInfo=computed(()=>scope.value?conversationInfo(data.value,scope.value):undefined)
 const conversation=computed(()=>scope.value&&currentInfo.value?presentConversation(data.value,scope.value,panels.value):undefined)
 const routing=computed(()=>conversationComposer(data.value,scope.value,draft.value,selectedBot.value,selectedMachine.value))
 const botId=computed(()=>routing.value.botId),machineId=computed(()=>routing.value.machineId)
 const recipientHint=computed(()=>routing.value.recipientHint)
 const blocked=computed(()=>routing.value.blocked?text(routing.value.blocked):'')
 const activeConnectorIds=computed(()=>enabledConnections(data.value.appConnections,connectorIds.value??currentTask.value?.connectors?.map(c=>c.id)??[]).map(c=>c.id))
 const statusLabel=computed(()=>currentTask.value?taskStatusLabel(currentTask.value):'queued')
 const work=computed(()=>conversation.value?.work),goal=computed(()=>work.value?.goal),files=computed(()=>conversation.value?.files??[])
 async function submit(fail=false){
  if(sending.value||scope.value&&!conversation.value)return
  if(question.value&&currentTask.value){const q=question.value,task=currentTask.value;const ok=await mobileQuestionDrafts.submit(q,(selected,note)=>run(()=>model().answerQuestion(task.id,q.id,selected,note)));if(ok)requestAnimationFrame(()=>document.getElementById('question-'+q.id)?.focus({preventScroll:true}));return}
  sending.value=true
  const submittedScope=composerScope.value,submittedId=scope.value
  const submitted=submissionSnapshot({...mobileComposer(submittedScope),connectorIds:activeConnectorIds.value}),bot=botId.value,machine=machineId.value
  const queueing=!!scope.value&&routing.value.busy&&routing.value.recipient.kind==='bot'
  try{
   const result=await run(()=>fail?model().create('演示：设计并实现团队首页',bot,machine,true):queueing?model().queue(submittedId!,submitted.draft,bot,machine,submitted.attachments,submitted.connectorIds,submitted.references,mode.value):model().converse(submittedId,submitted.draft,bot,machine,submitted.attachments,submitted.connectorIds,submitted.references,mode.value,submitted.branch))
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
 function editQueued(item:QueuedTurn){const next={draft:item.draft??item.prompt,attachments:item.attachments,connectorIds:item.connectorIds,references:item.references??[]};saveMobileComposer(composerScope.value,next);restore(next);void run(()=>model().removeQueued(item.id))}
 let queueWatch=false
 watch([()=>data.value.revision,()=>queued.value.length],()=>{if(!scope.value)return;if(queued.value.length){queueWatch=true;return}if(!queueWatch)return;const latest=latestTask(data.value.tasks.filter(task=>conversationScope(data.value,task.id)===composerScope.value));queueWatch=false;if(latest&&latest.id!==scope.value)navigate(latest.id)})
 return {branch,queued,removeQueued,sendQueuedNow,editQueued,draft:editorDraft,question,canAnswer,answerSubmitting:computed(()=>answerDraft.value.submitting),attachments,connectorIds,references,failed,addReference,sourceArtifact,reuseHistory,recover,sending,panels,conversation,currentTask,currentInfo,work,goal,files,routing,botId,machineId,recipientHint,blocked,activeConnectorIds,statusLabel,submit,stop}
}

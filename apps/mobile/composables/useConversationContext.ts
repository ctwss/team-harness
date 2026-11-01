import {toolDetail,toolNavigation,conversationResources,type ToolSelection} from '../../../packages/demo/conversation/tool-detail'
import {computed,nextTick,onUnmounted,ref,watch,type Ref} from 'vue'
import type {Snapshot,Task,ConversationWork,DemoModel} from '../../../packages/demo/model'
import type {createConversationPanels,ConversationDraftAction} from '../../../packages/demo/conversation-panels'
import {conversationArtifact,conversationTasks,conversationKey} from '../../../packages/demo/conversation/queries'
import type {ChatAttachment} from '../../../packages/demo/attachments'
import {trapDialog} from '../../../packages/demo/web-ui'
import {jobDetail,jobGroupDetail} from '../../../packages/demo/conversation/job-detail'
import {workflowListAnchor} from '../../../packages/demo/conversation/job-panel'
import {questionPreview} from '../../../packages/demo/conversation/question-preview'
import {attachmentDetail,type AttachmentSelection} from '../../../packages/demo/conversation/attachment-reader'
import type {DocumentRange} from '../../../packages/demo/artifacts/content'
import {searchSourcesDetail} from '../../../packages/demo/conversation/search-source-reader'
import {answerLinkDetail} from '../../../packages/demo/conversation/answer-link-reader'

export type ContextPanel='details'|'plan'|'files'|'plugin'|'tool'|'job'|'question'|'attachment'|'sources'|'link'
interface Options {
 modal:Ref<boolean>;covered:Ref<boolean>;data:Ref<Snapshot>;task:Ref<Task|undefined>;work:Ref<ConversationWork|undefined>;files:Ref<ChatAttachment[]>
 panels:Ref<ReturnType<typeof createConversationPanels>>;scope:Ref<string>;dialogId:Ref<string>;onReference:(action:ConversationDraftAction)=>void
 screen:()=>HTMLElement|null;model:()=>DemoModel;run:<T>(action:()=>Promise<T>)=>Promise<T|undefined>
}
export function useConversationContext({modal,covered,data,task,work,files,panels,scope,dialogId,onReference,screen,model,run}:Options){
 const panel=ref<ContextPanel|''>(''),panelTaskId=ref(''),toolSelection=ref<ToolSelection>(),attachmentSelection=ref<AttachmentSelection>(),attachmentSource=ref<{selection:AttachmentSelection;range:DocumentRange;request:number}>(),attachmentShareRequest=ref(0)
 const selectedTool=computed(()=>toolDetail(data.value,scope.value,toolSelection.value))
 const selectedJob=computed(()=>jobDetail(data.value,scope.value,toolSelection.value))
 const selectedGroup=computed(()=>jobGroupDetail(data.value,scope.value,toolSelection.value))
 const selectedQuestion=computed(()=>questionPreview(data.value,scope.value,toolSelection.value))
 const selectedAttachment=computed(()=>attachmentDetail(data.value,scope.value,attachmentSelection.value))
 const selectedSources=computed(()=>searchSourcesDetail(data.value,scope.value,toolSelection.value))
 const selectedLink=computed(()=>answerLinkDetail(data.value,scope.value,toolSelection.value))
 const resources=computed(()=>conversationResources(data.value,scope.value))
 const selectedTask=computed(()=>conversationTasks(data.value,scope.value).find(item=>item.id===panelTaskId.value)??task.value)
 const pluginPanels=computed(()=>{const selected=selectedTask.value;return selected?panels.value.resolve(selected,conversationArtifact(data.value,selected.id),conversationKey(data.value,scope.value)).filter(view=>view.surfaces.includes('panel')):[]})
 const latestPluginTask=computed(()=>conversationTasks(data.value,scope.value).slice().reverse().find(item=>panels.value.resolve(item,conversationArtifact(data.value,item.id),conversationKey(data.value,scope.value)).some(view=>view.surfaces.includes('panel'))))
 const tabs=computed<Exclude<ContextPanel,'tool'|'job'|'question'|'attachment'|'sources'|'link'>[]>(()=>[...(work.value?.plan||work.value?.goal?['plan' as const]:[]),...(files.value.length||resources.value.families.length||resources.value.replies.length||resources.value.links.length?['files' as const]:[]),...(latestPluginTask.value?['plugin' as const]:[]),'details'])
 let release:(()=>void)|undefined,returnFocus:HTMLElement|null=null,focusComposer=false
 function open(value:ContextPanel,trigger:EventTarget|null,taskId=scope.value){
  const selected=conversationTasks(data.value,scope.value).find(item=>item.id===taskId)
  const hasPanel=selected&&panels.value.resolve(selected,conversationArtifact(data.value,selected.id),conversationKey(data.value,scope.value)).some(view=>view.surfaces.includes('panel'))
  panelTaskId.value=value==='plugin'&&!hasPanel?latestPluginTask.value?.id??taskId:taskId
  if(!panel.value||trigger instanceof HTMLElement&&!document.getElementById(dialogId.value)?.contains(trigger))returnFocus=trigger instanceof HTMLElement?trigger:screen()?.querySelector(value==='plugin'?'[data-testid=conversation-plugin] button':'[data-testid=conversation-plan]') as HTMLElement|null
  panel.value=value
 }
 async function close(after?:()=>void){const target=returnFocus;returnFocus=null;panel.value='';await nextTick();requestAnimationFrame(()=>{if(after)after();else if(target?.isConnected)target.focus()})}
 function insert(action:ConversationDraftAction){onReference(action);returnFocus=null;focusComposer=true;panel.value=''}
 function toggleGoal(){const current=work.value;if(current?.goal)void run(()=>model().goalStatus(current.rootTaskId,current.goal!.status==='paused'?'active':'paused'))}
 function toggleTodo(index:number){const current=work.value;if(current)void run(()=>model().toggleTodo(current.rootTaskId,index))}
 watch([panel,modal,covered],async ([value,isModal,hidden])=>{
  release?.();release=undefined
  if(!value){if(focusComposer){focusComposer=false;await nextTick();requestAnimationFrame(()=>screen()?.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())}return}
  await nextTick()
  if(panel.value!==value||modal.value!==isModal||covered.value!==hidden||hidden)return
  const dialog=document.getElementById(dialogId.value)
  if(!dialog)return
  if(isModal)release=trapDialog(dialog,close,{restoreFocus:()=>false})
  else{const key=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!event.defaultPrevented&&dialog.contains(document.activeElement)){event.preventDefault();void close()}};window.addEventListener('keydown',key);release=()=>window.removeEventListener('keydown',key);dialog.focus({preventScroll:true})}
 })
 watch(()=>conversationKey(data.value,scope.value),()=>{panel.value='';panelTaskId.value='';toolSelection.value=undefined;attachmentSelection.value=undefined;attachmentSource.value=undefined;attachmentShareRequest.value=0;returnFocus=null},{flush:'sync'})
 onUnmounted(()=>{release?.();release=undefined})
 function selectTool(selection:ToolSelection){toolSelection.value=selection;open('tool',null,selection.taskId)}
 function selectJob(selection:ToolSelection,trigger:EventTarget|null=null){toolSelection.value=selection;open('job',trigger,selection.taskId)}
 function selectQuestion(selection:ToolSelection){toolSelection.value=selection;open('question',null,selection.taskId)}
 function selectSources(selection:ToolSelection,trigger:EventTarget|null=null){toolSelection.value=selection;open('sources',trigger,selection.taskId)}
 function selectLink(selection:ToolSelection,trigger:EventTarget|null=null){toolSelection.value=selection;open('link',trigger,selection.taskId)}
 function selectAttachment(selection:AttachmentSelection,trigger:EventTarget|null=null,range?:DocumentRange,openShare=false){attachmentSource.value=range?{selection,range,request:(attachmentSource.value?.request??0)+1}:undefined;attachmentShareRequest.value=openShare?attachmentShareRequest.value+1:0;attachmentSelection.value=selection;open('attachment',trigger,selection.taskId)}
 function openTool(taskId:string,itemId:string,trigger:EventTarget|null,attempt?:number,jobPanel?:'list'){toolSelection.value={taskId,itemId,attempt:attempt??data.value.tasks.find(task=>task.id===taskId)?.attempt,jobPanel:jobPanel??undefined};open(questionPreview(data.value,scope.value,toolSelection.value)?'question':jobDetail(data.value,scope.value,toolSelection.value)||jobGroupDetail(data.value,scope.value,toolSelection.value)||workflowListAnchor(data.value,scope.value,toolSelection.value)?'job':'tool',trigger,taskId)}
 return {toolSelection,selectedTool,selectedJob,selectedGroup,selectedQuestion,selectedAttachment,selectedSources,selectedLink,attachmentSelection,attachmentSource,attachmentShareRequest,history:computed(()=>toolNavigation(data.value,scope.value,toolSelection.value)),selectTool,selectJob,selectQuestion,selectSources,selectLink,selectAttachment,resources,openTool,selectedTask,panel,tabs,pluginPanels,open,close,insert,toggleGoal,toggleTodo}
}

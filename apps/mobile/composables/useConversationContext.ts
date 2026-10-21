import {computed,nextTick,onUnmounted,ref,watch,type Ref} from 'vue'
import type {Snapshot,Task,ConversationWork,DemoModel} from '../../../packages/demo/model'
import type {createConversationPanels,ConversationDraftAction} from '../../../packages/demo/conversation-panels'
import {conversationArtifact,conversationTasks,conversationKey} from '../../../packages/demo/conversation/queries'
import type {ChatAttachment} from '../../../packages/demo/attachments'
import {trapDialog} from '../../../packages/demo/web-ui'

export type ContextPanel='details'|'plan'|'files'|'plugin'
interface Options {
 data:Ref<Snapshot>;task:Ref<Task|undefined>;work:Ref<ConversationWork|undefined>;files:Ref<ChatAttachment[]>
 panels:Ref<ReturnType<typeof createConversationPanels>>;scope:Ref<string>;dialogId:Ref<string>;onReference:(action:ConversationDraftAction)=>void
 screen:()=>HTMLElement|null;model:()=>DemoModel;run:<T>(action:()=>Promise<T>)=>Promise<T|undefined>
}
export function useConversationContext({data,task,work,files,panels,scope,dialogId,onReference,screen,model,run}:Options){
 const panel=ref<ContextPanel|''>(''),panelTaskId=ref('')
 const pluginPanels=computed(()=>{const selected=conversationTasks(data.value,scope.value).find(item=>item.id===panelTaskId.value)??task.value;return selected?panels.value.resolve(selected,conversationArtifact(data.value,selected.id),conversationKey(data.value,scope.value)).filter(view=>view.surfaces.includes('panel')):[]})
 const latestPluginTask=computed(()=>conversationTasks(data.value,scope.value).slice().reverse().find(item=>panels.value.resolve(item,conversationArtifact(data.value,item.id),conversationKey(data.value,scope.value)).some(view=>view.surfaces.includes('panel'))))
 const tabs=computed<ContextPanel[]>(()=>[...(work.value?.plan||work.value?.goal?['plan' as const]:[]),...(files.value.length?['files' as const]:[]),...(latestPluginTask.value?['plugin' as const]:[]),'details'])
 let release:(()=>void)|undefined,returnFocus:HTMLElement|null=null,focusComposer=false
 function open(value:ContextPanel,trigger:EventTarget|null,taskId=scope.value){
  const selected=conversationTasks(data.value,scope.value).find(item=>item.id===taskId)
  const hasPanel=selected&&panels.value.resolve(selected,conversationArtifact(data.value,selected.id),conversationKey(data.value,scope.value)).some(view=>view.surfaces.includes('panel'))
  panelTaskId.value=value==='plugin'&&!hasPanel?latestPluginTask.value?.id??taskId:taskId
  returnFocus=trigger instanceof HTMLElement?trigger:screen()?.querySelector(value==='plugin'?'[data-testid=conversation-plugin] button':'[data-testid=conversation-plan]') as HTMLElement|null
  panel.value=value
 }
 async function close(){const target=returnFocus;returnFocus=null;panel.value='';await nextTick();requestAnimationFrame(()=>{if(target?.isConnected)target.focus()})}
 function insert(action:ConversationDraftAction){onReference(action);returnFocus=null;focusComposer=true;panel.value=''}
 function toggleGoal(){const current=work.value;if(current?.goal)void run(()=>model().goalStatus(current.rootTaskId,current.goal!.status==='paused'?'active':'paused'))}
 function toggleTodo(index:number){const current=work.value;if(current)void run(()=>model().toggleTodo(current.rootTaskId,index))}
 watch(panel,async value=>{
  if(!value){release?.();release=undefined;if(focusComposer){focusComposer=false;await nextTick();requestAnimationFrame(()=>screen()?.querySelector('textarea')?.focus())}return}
  if(release)return
  await nextTick()
  if(panel.value===value){const dialog=document.getElementById(dialogId.value);if(dialog)release=trapDialog(dialog,close)}
 })
 onUnmounted(()=>{release?.();release=undefined})
 return {panel,tabs,pluginPanels,open,close,insert,toggleGoal,toggleTodo}
}

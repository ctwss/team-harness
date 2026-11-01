import {requestConversationLocate} from '../../../packages/demo/browser/conversation-tools'
import type {DocumentRange} from '../../../packages/demo/artifacts/content'
import {resolveReferences,type ContextReference,type FileReference} from '../../../packages/demo/conversation/context'
import {text} from '../../../packages/demo/i18n'
import {developmentViewState,revealDevelopment,type DevelopmentViewState} from '../../../packages/demo/artifacts/view-state'
import {computed,nextTick,onUnmounted,ref,watch,type Ref} from 'vue'
import type {Snapshot,Task,DemoModel} from '../../../packages/demo/model'
import {developmentArtifact,type DevelopmentAction} from '../../../packages/demo/development'
import {conversationKey,conversationTasks} from '../../../packages/demo/conversation/queries'
import {trapDialog} from '../../../packages/demo/web-ui'
interface Options {
 data:Ref<Snapshot>;scope:Ref<string|undefined>;task:Ref<Task|undefined>;dialogId:Ref<string>;model:()=>DemoModel
 covered:Ref<boolean>;modal:Ref<boolean>;run:<T>(action:()=>Promise<T>)=>Promise<T|undefined>;navigate:(id:string)=>void;openFileReference:(reference:FileReference)=>void
}
export function useArtifactPreview({data,scope,task,dialogId,model,run,navigate,covered,modal,openFileReference}:Options){
 const documentSource=ref<{artifactId:string;range:DocumentRange;request:number}>(),selectedId=ref(''),views=ref<Record<string,DevelopmentViewState>>({})
 const viewState=computed(()=>{const a=artifact.value;return a?.development?views.value[a.id]??developmentViewState(a.development):undefined})
 function updateView(patch:Partial<DevelopmentViewState>){const a=artifact.value;if(a?.development)views.value[a.id]={...(views.value[a.id]??developmentViewState(a.development)),...patch}}
 // A live preview follows turns only within the conversation the user opened.
 watch(()=>conversationKey(data.value,scope.value),()=>close(),{flush:'sync'})
 watch(data,(next,previous)=>{if(next!==previous&&next.revision===0){views.value={};close()}},{flush:'sync'})
 const artifact=computed(()=>selectedId.value.startsWith('live:')&&task.value?developmentArtifact(data.value,task.value):data.value.artifacts.find(item=>item.id===selectedId.value))
 const trail=ref<{id:string}[]>([])
 const pinned=computed(()=>!selectedId.value.startsWith('live:'))
 let release:(()=>void)|undefined,afterClose:(()=>void)|undefined
 let trigger:HTMLElement|null=null
 watch([selectedId,covered,modal],async ([value,hidden,isModal],previousValues)=>{
  const opening=!!value&&!previousValues?.[0]
  if(opening)trigger=document.activeElement instanceof HTMLElement?document.activeElement:null
  const previous=release;release=undefined
  await nextTick();previous?.()
  if(selectedId.value!==value||covered.value!==hidden||modal.value!==isModal)return
  if(value&&!hidden){const dialog=document.getElementById(dialogId.value);if(dialog){
   const dismiss=()=>{const a=artifact.value,current=a?views.value[a.id]:undefined;if(current&&(current.anchor||current.annotating||current.referencing)){updateView({anchor:undefined,annotating:false,referencing:false});dialog.focus()}else close()}
   if(isModal)release=trapDialog(dialog,dismiss,{focus:opening||!dialog.contains(document.activeElement),restoreFocus:()=>false})
   else{const key=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!event.defaultPrevented&&dialog.contains(document.activeElement)){event.preventDefault();dismiss()}};window.addEventListener('keydown',key);release=()=>window.removeEventListener('keydown',key);if(opening)dialog.focus({preventScroll:true})}
  }}
  else if(!value){const focus=afterClose;afterClose=undefined;if(focus)focus();else if(trigger?.isConnected)trigger.focus({preventScroll:true});trigger=null}
 })
 onUnmounted(()=>{afterClose=undefined;release?.()})
 function openReference(reference:ContextReference,remember=false){if(reference.kind==='file'){try{resolveReferences(data.value,reference.taskId,[reference])}catch{model().notify(text('referenceUnavailable'));return}close(()=>{});openFileReference(reference);return}if(reference.kind==='message'){try{resolveReferences(data.value,reference.conversationId,[reference])}catch{model().notify(text('referenceUnavailable'));return}close();requestConversationLocate({scope:reference.conversationId,turnId:reference.taskId,role:reference.role,attempt:reference.version,start:reference.range.start,end:reference.range.end});if(!scope.value||!conversationTasks(data.value,scope.value).some(task=>task.id===reference.taskId))navigate(reference.taskId);return}const a=data.value.artifacts.find(item=>item.id===reference.artifactId&&item.version===reference.version);if(!a){model().notify(text('referenceUnavailable'));return}if(remember&&artifact.value&&artifact.value.id!==a.id)trail.value.push({id:artifact.value.id});else if(!remember)trail.value=[];documentSource.value=(reference.range??reference.codeRange)?{artifactId:a.id,range:(reference.range??reference.codeRange)!,request:(documentSource.value?.request??0)+1}:undefined;if(a.development&&reference.codeRange)views.value[a.id]={...(views.value[a.id]??developmentViewState(a.development)),mode:'code'};if(a.development&&reference.anchor)views.value[a.id]=revealDevelopment(views.value[a.id]??developmentViewState(a.development),reference.anchor);selectedId.value=a.id}
 function previousResource(){const previous=trail.value.pop();if(previous){documentSource.value=undefined;selectedId.value=previous.id}}
 function close(focus?:()=>void){trail.value=[];afterClose=focus;selectedId.value=''}
 async function develop(action:DevelopmentAction):Promise<boolean>{
  const result=await run(async()=>{
   if(action.kind==='feedback'){await model().feedback(action.artifactId,'layout',action.content,action.anchor);return true}
   const next=action.kind==='revise'?await model().revise(action.artifactId,task.value?.botId??'developer',task.value?.id):await model().develop(action.taskId,action.command,action.artifactId)
   if(selectedId.value)selectedId.value='live:'+next
   navigate(next);return true
  });return result===true
 }
 return {trail,previousResource,selectedId,artifact,pinned,close,develop,viewState,updateView,openReference,documentSource}
}

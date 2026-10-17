import type {DocumentRange} from '../../../packages/demo/artifacts/content'
import type {ContextReference} from '../../../packages/demo/conversation/context'
import {text} from '../../../packages/demo/i18n'
import {developmentViewState,revealDevelopment,type DevelopmentViewState} from '../../../packages/demo/artifacts/view-state'
import {computed,nextTick,onUnmounted,ref,watch,type Ref} from 'vue'
import type {Snapshot,Task,DemoModel} from '../../../packages/demo/model'
import {developmentArtifact,type DevelopmentAction} from '../../../packages/demo/development'
import {conversationKey} from '../../../packages/demo/conversation/queries'
import {trapDialog} from '../../../packages/demo/web-ui'
interface Options {
 data:Ref<Snapshot>;scope:Ref<string|undefined>;task:Ref<Task|undefined>;dialogId:Ref<string>;model:()=>DemoModel
 run:<T>(action:()=>Promise<T>)=>Promise<T|undefined>;navigate:(id:string)=>void
}
export function useArtifactPreview({data,scope,task,dialogId,model,run,navigate}:Options){
 const documentSource=ref<{artifactId:string;range:DocumentRange;request:number}>(),selectedId=ref(''),views=ref<Record<string,DevelopmentViewState>>({})
 const viewState=computed(()=>{const a=artifact.value;return a?.development?views.value[a.id]??developmentViewState(a.development):undefined})
 function updateView(patch:Partial<DevelopmentViewState>){const a=artifact.value;if(a?.development)views.value[a.id]={...(views.value[a.id]??developmentViewState(a.development)),...patch}}
 // A live preview follows turns only within the conversation the user opened.
 watch(()=>conversationKey(data.value,scope.value),()=>close(),{flush:'sync'})
 watch(data,(next,previous)=>{if(next!==previous&&next.revision===0){views.value={};close()}},{flush:'sync'})
 const artifact=computed(()=>selectedId.value.startsWith('live:')&&task.value?developmentArtifact(data.value,task.value):data.value.artifacts.find(item=>item.id===selectedId.value))
 const pinned=computed(()=>!selectedId.value.startsWith('live:'))
 let release:(()=>void)|undefined,afterClose:(()=>void)|undefined
 watch(selectedId,async value=>{
  const previous=release;release=undefined
  await nextTick();previous?.()
  if(selectedId.value!==value)return
  if(value){const dialog=document.getElementById(dialogId.value);if(dialog)release=trapDialog(dialog,()=>{const a=artifact.value,current=a?views.value[a.id]:undefined;if(current&&(current.anchor||current.annotating||current.referencing)){updateView({anchor:undefined,annotating:false,referencing:false});dialog.focus()}else close()})}
  else{const focus=afterClose;afterClose=undefined;focus?.()}
 })
 onUnmounted(()=>{afterClose=undefined;release?.()})
 function openReference(reference:ContextReference){const a=data.value.artifacts.find(item=>item.id===reference.artifactId&&item.version===reference.version);if(!a){model().notify(text('referenceUnavailable'));return}documentSource.value=reference.range?{artifactId:a.id,range:reference.range,request:(documentSource.value?.request??0)+1}:undefined;if(a.development&&reference.anchor)views.value[a.id]=revealDevelopment(views.value[a.id]??developmentViewState(a.development),reference.anchor);selectedId.value=a.id}
 function close(focus?:()=>void){afterClose=focus;selectedId.value=''}
 async function develop(action:DevelopmentAction):Promise<boolean>{
  const result=await run(async()=>{
   if(action.kind==='feedback'){await model().feedback(action.artifactId,'layout',action.content,action.anchor);return true}
   const next=action.kind==='revise'?await model().revise(action.artifactId,task.value?.botId??'developer',task.value?.id):await model().develop(action.taskId,action.command,action.artifactId)
   if(selectedId.value)selectedId.value='live:'+next
   navigate(next);return true
  });return result===true
 }
 return {selectedId,artifact,pinned,close,develop,viewState,updateView,openReference,documentSource}
}

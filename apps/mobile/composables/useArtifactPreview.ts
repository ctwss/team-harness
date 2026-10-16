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
 const selectedId=ref('')
 // A live preview follows turns only within the conversation the user opened.
 watch(()=>conversationKey(data.value,scope.value),close,{flush:'sync'})
 const artifact=computed(()=>selectedId.value.startsWith('live:')&&task.value?developmentArtifact(data.value,task.value):data.value.artifacts.find(item=>item.id===selectedId.value))
 const pinned=computed(()=>!selectedId.value.startsWith('live:'))
 let release:(()=>void)|undefined
 watch(selectedId,async value=>{const previous=release;release=undefined;await nextTick();previous?.();if(value&&selectedId.value===value){const dialog=document.getElementById(dialogId.value);if(dialog)release=trapDialog(dialog,close)}})
 onUnmounted(()=>release?.())
 function close(){selectedId.value=''}
 async function develop(action:DevelopmentAction):Promise<boolean>{
  const result=await run(async()=>{
   if(action.kind==='feedback'){await model().feedback(action.artifactId,'layout',action.content,action.anchor);return true}
   const next=action.kind==='revise'?await model().revise(action.artifactId,task.value?.botId??'developer',task.value?.id):await model().develop(action.taskId,action.command)
   if(selectedId.value)selectedId.value='live:'+next
   navigate(next);return true
  });return result===true
 }
 return {selectedId,artifact,pinned,close,develop}
}

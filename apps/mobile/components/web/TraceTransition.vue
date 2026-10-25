<template><Transition mode="out-in" :css="false" @enter="enter" @leave="leave" @enter-cancelled="cancel" @leave-cancelled="cancel"><div v-if="count" :key="identity" data-trace-slice><slot/></div></Transition></template>
<script setup lang="ts">
import {onBeforeUnmount} from 'vue'
import {motionTiming,processEasing} from '../../../../packages/demo/visual/motion'
import {lockLayout} from '../../../../packages/demo/browser/layout-lock'
defineProps<{identity:string;count:number}>()
let disposed=false
const active=new Map<Element,(complete?:boolean)=>void>(),media=matchMedia('(prefers-reduced-motion: reduce)')
function transition(element:Element,done:()=>void,entering:boolean){
 cancel(element)
 const node=element as HTMLElement
 node.toggleAttribute('inert',!entering)
 node.setAttribute('aria-hidden',String(!entering))
 let finished=false,animation:Animation|undefined,release=()=>{}
 const finish=(complete=true)=>{if(finished)return;finished=true;animation?.cancel();node.style.removeProperty('overflow');delete node.dataset.traceMotion;active.delete(element);release();if(complete&&!disposed)done()}
 active.set(element,finish)
 // out-in must finish after Vue installs its placeholder, including when an
 // outer disclosure hides this group. A synchronous done re-enters the patch.
 if(media.matches||node.closest('.th-disclosure[data-open=false]')){queueMicrotask(()=>finish());return}
 release=lockLayout(node)
 const height=node.scrollHeight
 node.style.overflow='hidden';node.dataset.traceMotion=entering?'enter':'exit'
 animation=node.animate(entering?[{opacity:.2,transform:'translateY(6px)',height:'0px'},{opacity:1,transform:'translateY(0)',height:height+'px'}]:[{opacity:1,transform:'translateY(0)',height:height+'px'},{opacity:0,transform:'translateY(-6px)',height:'0px'}],{duration:entering?motionTiming.traceEnter:motionTiming.traceExit,easing:processEasing,fill:'both'})
 void animation.finished.then(()=>finish(),()=>finish())
}
function enter(element:Element,done:()=>void){transition(element,done,true)}
function leave(element:Element,done:()=>void){transition(element,done,false)}
function cancel(element:Element){active.get(element)?.(false)}
function reduce(){if(media.matches)for(const finish of active.values())finish()}
media.addEventListener('change',reduce)
onBeforeUnmount(()=>{disposed=true;media.removeEventListener('change',reduce);for(const finish of active.values())finish(false)})
</script>

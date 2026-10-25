import {onUnmounted,ref,watch} from 'vue'
import {createTextStream} from '../../../../packages/demo/conversation/text-stream'

export function useStreamingText(source:()=>{key:string;text:string;receiving:boolean}){
 const initial=source(),value=ref({text:initial.receiving?'':initial.text,settled:!initial.receiving})
 const controller=createTextStream({now:()=>performance.now(),request:callback=>requestAnimationFrame(callback),cancel:id=>cancelAnimationFrame(id)},next=>{value.value=next})
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const update=()=>controller.update({...source(),reduced:media?.matches===true})
 watch(source,update,{immediate:true});media?.addEventListener('change',update)
 onUnmounted(()=>{media?.removeEventListener('change',update);controller.dispose()})
 return value
}

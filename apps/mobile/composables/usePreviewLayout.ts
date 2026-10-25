import {computed,onUnmounted,ref,type Ref} from 'vue'
import {text} from '../../../packages/demo/i18n'
const ratio=ref(50),expanded=ref(false)
let loaded=false
export function usePreviewLayout(width:Ref<number>,pinned:Ref<boolean>,notice:(message:string)=>void){
 const key='team-harness.preview-layout.mobile.v1'
 if(!loaded){loaded=true;try{const saved=JSON.parse(localStorage.getItem(key)??'null');if(saved&&Number.isFinite(saved.ratio)&&saved.ratio>=40&&saved.ratio<=65){ratio.value=saved.ratio;expanded.value=saved.expanded===true}}catch{notice(text('layoutStorageError'))}}
 const available=computed(()=>width.value-(pinned.value?248:0))
 const max=computed(()=>Math.max(40,Math.min(65,100-360/available.value*100)))
 const panelWidth=computed(()=>expanded.value?available.value:Math.round(available.value*Math.min(ratio.value,max.value)/100))
 function persist(){try{localStorage.setItem(key,JSON.stringify({ratio:ratio.value,expanded:expanded.value}))}catch{notice(text('layoutStorageError'))}}
 let release:(()=>void)|undefined
 function pointer(event:PointerEvent){
  if(release||event.button!==0||expanded.value)return
  const initial=ratio.value,target=event.currentTarget as HTMLElement
  event.preventDefault();target.focus({preventScroll:true});target.setPointerCapture(event.pointerId)
  const move=(next:PointerEvent)=>{if(next.pointerId===event.pointerId)ratio.value=Math.max(40,Math.min(max.value,(width.value-next.clientX)/available.value*100))}
  const end=(next:PointerEvent)=>{if(next.pointerId!==event.pointerId)return;if(next.type!=='pointerup')ratio.value=initial;release?.();persist()}
  release=()=>{target.removeEventListener('pointermove',move);target.removeEventListener('pointerup',end);target.removeEventListener('pointercancel',end);target.removeEventListener('lostpointercapture',end);release=undefined}
  target.addEventListener('pointermove',move);target.addEventListener('pointerup',end);target.addEventListener('pointercancel',end);target.addEventListener('lostpointercapture',end)
 }
 function keyboard(event:KeyboardEvent){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
  event.preventDefault();ratio.value=event.key==='Home'?40:event.key==='End'?max.value:Math.max(40,Math.min(max.value,ratio.value+(event.key==='ArrowLeft'?2:-2)));persist()
 }
 onUnmounted(()=>release?.())
 return {ratio,expanded,panelWidth,max,pointer,keyboard,toggle(){expanded.value=!expanded.value;persist()}}
}

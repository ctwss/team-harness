import {useEffect,useRef,useState} from 'react'
import {createTextStream,type TextStreamValue} from '../../../../../packages/demo/conversation/text-stream'

export function useStreamingText(key:string,text:string,receiving:boolean){
 const [value,setValue]=useState<TextStreamValue&{key:string}>({key,text:receiving?'':text,settled:!receiving})
 const controller=useRef<ReturnType<typeof createTextStream>>()
 useEffect(()=>{
  const stream=createTextStream({now:()=>performance.now(),request:callback=>requestAnimationFrame(callback),cancel:id=>cancelAnimationFrame(id)},next=>setValue({...next,key}))
  controller.current=stream
  return()=>{stream.dispose();controller.current=undefined}
 },[key])
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  const update=()=>controller.current?.update({key,text,receiving,reduced:media.matches})
  update();media.addEventListener('change',update)
  return()=>media.removeEventListener('change',update)
 },[key,text,receiving])
 return value.key===key?value:{text:receiving?'':text,settled:!receiving}
}

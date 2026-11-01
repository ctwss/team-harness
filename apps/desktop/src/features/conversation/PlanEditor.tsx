import {useLayoutEffect,useRef,useState} from 'react'
import {mountChatEditor} from '../../../../../packages/demo/browser/chat-editor'
import {text as t} from '../../../../../packages/demo/i18n'

/** Preserve source Markdown exactly when the shared editor cannot round-trip it. */
export function PlanEditor({content,onChange}:{content:string;onChange:(value:string)=>void}){
 const host=useRef<HTMLDivElement>(null),plain=useRef<HTMLTextAreaElement>(null),focusPlain=useRef(false),controller=useRef<ReturnType<typeof mountChatEditor>>(),latest=useRef({content,onChange})
 const [fallback,setFallback]=useState(false),[unsupported,setUnsupported]=useState(false)
 useLayoutEffect(()=>{latest.current={content,onChange}},[content,onChange])
 const options=()=>({draft:latest.current.content,label:t('planCardEdit'),placeholder:'',maxLength:32000,multiline:true,selectionToolbar:'plan' as const,preserveMarkdown:true,onDraft:(value:string)=>latest.current.onChange(value),onKeyDown:()=>false,onUnsupportedPaste:()=>setUnsupported(true)})
 useLayoutEffect(()=>{
  if(!host.current)return
  let instance:ReturnType<typeof mountChatEditor>|undefined
  try{instance=mountChatEditor(host.current,options());if(!instance.compatible()){instance.dispose();setFallback(true);return}controller.current=instance}
  catch{instance?.dispose();setFallback(true);return}
  return()=>{if(controller.current===instance){instance?.dispose();controller.current=undefined}}
 },[])
 useLayoutEffect(()=>{const instance=controller.current;if(!instance)return;try{if(instance.update(options()))return}catch{}instance.dispose();controller.current=undefined;setFallback(true)},[content])
 useLayoutEffect(()=>{if(fallback&&focusPlain.current){focusPlain.current=false;plain.current?.focus()}},[fallback])
 const handleSourceEdit=()=>{controller.current?.dispose();controller.current=undefined;focusPlain.current=true;setFallback(true)}
 return fallback?<><p className="th-plan-rich-fallback">{t('planRichFallback')}</p><textarea ref={plain} data-plan-content data-plan-source aria-label={t('planCardEdit')} maxLength={32000} value={content} onChange={event=>onChange(event.target.value)}/></>:<><div ref={host} className="th-plan-rich" data-testid="plan-rich-editor"/>{unsupported&&<div className="th-plan-rich-notice" role="status"><span>{t('planPasteUnsupported')}</span><button type="button" data-plan-source-edit onClick={handleSourceEdit}>{t('planSourceEdit')}</button></div>}</>
}

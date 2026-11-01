import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {anchorFloating} from '../../../../../packages/demo/browser/floating'
import {text as t} from '../../../../../packages/demo/i18n'
import '../../../../../packages/demo/visual/file-annotation.css'

export function FileAnnotationEditor({trigger,initial,onSave,onDelete,onCancel}:{trigger:HTMLElement;initial:string;onSave:(value:string)=>void;onDelete?:()=>void;onCancel:()=>void}){
 const root=useRef<HTMLElement>(null),input=useRef<HTMLTextAreaElement>(null),cancel=useRef(onCancel),[value,setValue]=useState(initial)
 useEffect(()=>{cancel.current=onCancel},[onCancel])
 useLayoutEffect(()=>{const node=root.current;if(!node)return;const release=anchorFloating(trigger,node),observer=new MutationObserver(()=>{if(node.style.visibility==='visible'){observer.disconnect();input.current?.focus({preventScroll:true})}}),key=(event:KeyboardEvent)=>{if(event.key==='Escape'&&node.contains(document.activeElement)){event.preventDefault();event.stopPropagation();cancel.current()}},outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!node.contains(event.target)&&!trigger.contains(event.target))cancel.current()};observer.observe(node,{attributes:true,attributeFilter:['style']});document.addEventListener('keydown',key,true);document.addEventListener('pointerdown',outside,true);return()=>{const restore=node.contains(document.activeElement);observer.disconnect();release();document.removeEventListener('keydown',key,true);document.removeEventListener('pointerdown',outside,true);if(restore&&trigger.isConnected)trigger.focus({preventScroll:true})}},[trigger])
 return createPortal(<section ref={root} className="th-file-annotation-editor" role="dialog" aria-label={t('fileAnnotate')} data-testid="file-annotation-editor"><textarea ref={input} aria-label={t('fileAnnotateDescription')} placeholder={t('fileAnnotateDescription')} value={value} maxLength={1000} onChange={event=>setValue(event.target.value)}/><footer>{onDelete&&<button type="button" data-annotation-delete onClick={onDelete}>{t('fileAnnotateDelete')}</button>}<button type="button" onClick={onCancel}>{t('fileAnnotateCancel')}</button><button type="button" data-annotation-save onClick={()=>onSave(value)}>{t('fileAnnotateSave')}</button></footer></section>,document.body)
}

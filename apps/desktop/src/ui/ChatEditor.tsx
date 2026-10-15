import {forwardRef,useImperativeHandle,useLayoutEffect,useRef} from 'react'
import {text as t} from '../../../../packages/demo/i18n'
export interface ChatEditorHandle {focus:()=>void}
interface ChatEditorProps {draft:string;followup:boolean;onDraft:(value:string)=>void;onFiles:(files:File[])=>void;onSubmit:()=>void}
export const ChatEditor=forwardRef<ChatEditorHandle,ChatEditorProps>(function ChatEditor({draft,followup,onDraft,onFiles,onSubmit},ref){
 const editor=useRef<HTMLTextAreaElement>(null)
 useImperativeHandle(ref,()=>({focus:()=>editor.current?.focus()}),[])
 useLayoutEffect(()=>{const node=editor.current;if(node){node.style.height='58px';node.style.height=Math.min(180,Math.max(58,node.scrollHeight))+'px'}},[draft])
 return <textarea ref={editor} aria-label={t('title')} placeholder={t(followup?'chatFollowupPlaceholder':'prompt')} value={draft} maxLength={2000} onChange={event=>onDraft(event.target.value)} onPaste={event=>{if(event.clipboardData.files.length){event.preventDefault();onFiles(Array.from(event.clipboardData.files))}}} onKeyDown={event=>{
  if(event.nativeEvent.isComposing)return
  if(event.key==='/'&&!draft){event.preventDefault();event.currentTarget.closest('[data-testid=task-composer]')?.querySelector<HTMLButtonElement>('[aria-label=添加内容]')?.click()}
  else if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();onSubmit()}
 }}/>
})

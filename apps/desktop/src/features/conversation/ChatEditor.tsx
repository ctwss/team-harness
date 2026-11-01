import {forwardRef,useImperativeHandle,useLayoutEffect,useRef} from 'react'
import {text as t} from '../../../../../packages/demo/i18n'
import {composerShortcut} from '../../../../../packages/demo/web-ui'
import {mountChatEditor} from '../../../../../packages/demo/browser/chat-editor'
import type {MarkdownFormat} from '../../../../../packages/demo/browser/composers'
import type {CanvasDraftMark} from '../../../../../packages/demo/conversation/canvas-mark'
export interface ChatEditorHandle {focus:()=>void;format:(kind:MarkdownFormat)=>void}
interface ChatEditorProps {draft:string;canvasMarks?:CanvasDraftMark[];maxLength?:number;followup:boolean;placeholder?:string;onDraft:(value:string)=>void;onCanvasMarksRestored:(draft:string,marks:CanvasDraftMark[])=>void;onFiles:(files:File[])=>void;onSubmit:()=>void;onContext:()=>void;onQueue?:()=>void}
export const ChatEditor=forwardRef<ChatEditorHandle,ChatEditorProps>(function ChatEditor(props,ref){
 const host=useRef<HTMLDivElement>(null),controller=useRef<ReturnType<typeof mountChatEditor>>()
 const latest=useRef(props)
 useLayoutEffect(()=>{latest.current=props},[props])
 const options=()=>({primary:true,maxLength:latest.current.maxLength,draft:latest.current.draft,canvasMarks:latest.current.canvasMarks,label:t('title'),placeholder:latest.current.placeholder??t('conversationPrompt'),onDraft:(value:string)=>latest.current.onDraft(value),onCanvasMarksRestored:(draft:string,marks:CanvasDraftMark[])=>latest.current.onCanvasMarksRestored(draft,marks),onFiles:(files:File[])=>latest.current.onFiles(files),onKeyDown:(event:KeyboardEvent,draft:string)=>{
  const callbacks=latest.current
  if(callbacks.onQueue&&(event.ctrlKey||event.metaKey)&&!event.shiftKey&&event.key==='Enter'){event.preventDefault();callbacks.onQueue();return true}
  const action=composerShortcut(event,draft,false)
  if(!action)return false
  event.preventDefault();if(action==='context')callbacks.onContext();else callbacks.onSubmit();return true
 }})
 useLayoutEffect(()=>{if(!host.current)return;controller.current=mountChatEditor(host.current,options());return()=>controller.current?.dispose()},[])
 useLayoutEffect(()=>{controller.current?.update(options())},[props])
 useImperativeHandle(ref,()=>({focus:()=>controller.current?.focus(),format:kind=>controller.current?.format(kind)}),[])
 return <div ref={host} className="th-chat-editor" data-compact={props.followup}/>
})

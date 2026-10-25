import {Editor,Extension,posToDOMRect} from '@tiptap/core'
import {StarterKit} from '@tiptap/starter-kit'
import {Markdown} from '@tiptap/markdown'
import {Plugin} from '@tiptap/pm/state'
import type {MarkdownFormat} from './composers'
import {text as t} from '../i18n'
import {markdownHref} from '../markdown'
import {anchorFloating} from './floating'

export interface ChatEditorOptions {
 draft:string;label:string;placeholder:string;maxLength?:number;multiline?:boolean;primary?:boolean
 onDraft:(value:string)=>void
 onKeyDown:(event:KeyboardEvent,draft:string)=>boolean
 onFiles?:(files:File[])=>void
}
const editors=new WeakMap<HTMLElement,Editor>()
export function chatEditorFor(node:HTMLElement){return editors.get(node)}

/** One ProseMirror editor core, with thin React and Vue Web lifecycle bindings. */
export function mountChatEditor(host:HTMLElement,initial:ChatEditorOptions){
 let options=initial,source=initial.draft,composing=false,linkDialog:HTMLDialogElement|undefined
 let toolbar:HTMLDivElement|undefined,toolbarFrame=0,unplaceToolbar:(()=>void)|undefined
 const limits=Extension.create({name:'draftLimit',addProseMirrorPlugins(){return [new Plugin({filterTransaction:transaction=>!transaction.docChanged||(this.editor.markdown?.serialize(transaction.doc.toJSON()).length??0)<=(options.maxLength??2000)})]}})
 const editor=new Editor({
  element:host,content:source,contentType:'markdown',injectCSS:false,autofocus:false,
  extensions:[StarterKit.configure({link:{openOnClick:false},trailingNode:false}),Markdown,limits],
  editorProps:{
   attributes:{role:'textbox','aria-multiline':'true','aria-label':options.label,'data-chat-editor':'true','data-primary-editor':String(options.primary===true),'data-editor-source':source,'data-placeholder':options.placeholder},
   handleDOMEvents:{compositionstart:()=>{composing=true;return false},compositionend:()=>{composing=false;return false},blur:()=>{composing=false;return false}},
   handleKeyDown:(_view,event)=>{
    if(composing||event.isComposing||event.keyCode===229)return true
    if((event.ctrlKey||event.metaKey)&&!event.altKey&&event.key.toLowerCase()==='k'){event.preventDefault();event.stopPropagation();editLink();return true}
    if(options.multiline&&event.key==='Enter')return false
    return options.onKeyDown(event,source)
   },
   handlePaste:(_view,event)=>{
    if(!event.clipboardData?.files.length||!options.onFiles)return false
    event.preventDefault();options.onFiles(Array.from(event.clipboardData.files));return true
   },
  },
  onUpdate:()=>{source=editor.getMarkdown();editor.view.dom.dataset.editorSource=source;options.onDraft(source)},
 })
 const node=editor.view.dom
 editors.set(node,editor)
 const sync=()=>{node.dataset.empty=String(editor.isEmpty)}
 editor.on('update',sync);sync()
 const format=(kind:MarkdownFormat)=>{
  const chain=editor.chain().focus(undefined,{scrollIntoView:false})
  if(kind==='bold')chain.toggleBold().run()
  else if(kind==='italic')chain.toggleItalic().run()
  else if(kind==='inlineCode')chain.toggleCode().run()
  else if(kind==='bulletList')chain.toggleBulletList().run()
  else if(kind==='link')editLink()
 }
 const placeToolbar=()=>{
  toolbarFrame=0
  if(!toolbar)return
  const {empty}=editor.state.selection
  const selection=document.getSelection(),selected=selection?.rangeCount?selection.getRangeAt(0):undefined
  const visible=!empty&&(editor.isFocused||toolbar.contains(document.activeElement))&&!composing&&!linkDialog&&selected&&node.contains(selected.commonAncestorContainer)
  toolbar.hidden=!visible
  unplaceToolbar?.();unplaceToolbar=undefined
  if(!visible)return
  const rect=posToDOMRect(editor.view,editor.state.selection.from,editor.state.selection.to),viewport=window.visualViewport
  const top=viewport?.offsetTop??0,height=viewport?.height??innerHeight
  if(rect.bottom<top||rect.top>top+height){toolbar.hidden=true;return}
  unplaceToolbar=anchorFloating({contextElement:node,getBoundingClientRect:()=>posToDOMRect(editor.view,editor.state.selection.from,editor.state.selection.to)},toolbar,'top')
  for(const button of toolbar.querySelectorAll<HTMLButtonElement>('button')){
   const kind=button.dataset.format!
   button.setAttribute('aria-pressed',String(editor.isActive(kind==='inlineCode'?'code':kind)))
  }
 }
 const scheduleToolbar=()=>{if(toolbar&&!toolbarFrame)toolbarFrame=requestAnimationFrame(placeToolbar)}
 if(initial.primary){
  toolbar=document.createElement('div');toolbar.className='th-editor-selection';toolbar.setAttribute('role','toolbar');toolbar.setAttribute('aria-label',t('format'));toolbar.hidden=true
  ;([['bold','B'],['italic','I'],['inlineCode','<>'],['link','↗'],['bulletList','•']] as const).forEach(([kind,label])=>{
   const button=document.createElement('button');button.type='button';button.className='th-editor-selection-button';button.dataset.format=kind;button.textContent=label;button.title=t(kind);button.setAttribute('aria-label',t(kind))
   button.onpointerdown=event=>event.preventDefault()
   button.onclick=()=>{format(kind);scheduleToolbar()}
   toolbar!.append(button)
  })
  toolbar.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();editor.commands.setTextSelection(editor.state.selection.to);toolbar!.hidden=true;editor.commands.focus(undefined,{scrollIntoView:false})}}
  ;(host.closest('.screen')??document.body).append(toolbar)
  editor.on('selectionUpdate',scheduleToolbar);editor.on('update',scheduleToolbar);editor.on('focus',scheduleToolbar);editor.on('blur',scheduleToolbar)
  window.addEventListener('resize',scheduleToolbar);window.addEventListener('scroll',scheduleToolbar,true);window.visualViewport?.addEventListener('resize',scheduleToolbar);window.visualViewport?.addEventListener('scroll',scheduleToolbar)
 }
 const editLink=()=>{
  if(linkDialog)return
  const dialog=document.createElement('dialog'),form=document.createElement('form'),heading=document.createElement('h2'),label=document.createElement('label'),input=document.createElement('input'),actions=document.createElement('div')
  dialog.className='th-editor-link';dialog.setAttribute('aria-label',t('editLink'));heading.className='th-editor-link-title';heading.textContent=t('editLink');label.className='th-editor-link-label';label.textContent=t('linkAddress');input.className='th-editor-link-input';actions.className='th-editor-link-actions'
  dialog.onkeydown=event=>event.stopPropagation()
  input.type='url';input.required=true;input.placeholder='https://';input.value=String(editor.getAttributes('link').href??'');label.append(input)
  const button=(word:'cancel'|'save'|'removeLink',action:()=>void)=>{const control=document.createElement('button');control.className='th-editor-link-button';control.type='button';control.textContent=t(word);control.onclick=action;actions.append(control)}
  button('cancel',()=>dialog.close())
  if(editor.isActive('link'))button('removeLink',()=>{editor.chain().focus(undefined,{scrollIntoView:false}).extendMarkRange('link').unsetLink().run();dialog.close()})
  button('save',()=>form.requestSubmit())
  form.onsubmit=event=>{event.preventDefault();const href=markdownHref(input.value.trim());if(!href){input.setCustomValidity(t('invalidLink'));input.reportValidity();return}editor.chain().focus(undefined,{scrollIntoView:false}).extendMarkRange('link').setLink({href}).run();dialog.close()}
  input.oninput=()=>input.setCustomValidity('')
  form.append(heading,label,actions);dialog.append(form);(host.closest('.screen')??document.body).append(dialog);linkDialog=dialog
  dialog.onclose=()=>{linkDialog=undefined;dialog.remove();if(!editor.isDestroyed)editor.commands.focus(undefined,{scrollIntoView:false})}
  dialog.showModal();input.focus()
 }
 return {
  editor,
  update(next:ChatEditorOptions){
   options=next;node.setAttribute('aria-label',next.label);node.dataset.placeholder=next.placeholder
   if(next.draft!==source&&!editor.view.composing){source=next.draft;editor.commands.setContent(source,{contentType:'markdown',emitUpdate:false});node.dataset.editorSource=source;sync()}
  },
  focus(){editor.commands.focus('end',{scrollIntoView:false})},
  format,
  dispose(){editors.delete(node);editor.destroy();linkDialog?.close();cancelAnimationFrame(toolbarFrame);unplaceToolbar?.();toolbar?.remove();window.removeEventListener('resize',scheduleToolbar);window.removeEventListener('scroll',scheduleToolbar,true);window.visualViewport?.removeEventListener('resize',scheduleToolbar);window.visualViewport?.removeEventListener('scroll',scheduleToolbar)},
 }
}

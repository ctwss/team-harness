import {Editor,Extension,Node as TiptapNode,createInlineMarkdownSpec,posToDOMRect} from '@tiptap/core'
import {StarterKit} from '@tiptap/starter-kit'
import {TaskItem,TaskList} from '@tiptap/extension-list'
import {Markdown} from '@tiptap/markdown'
import {Plugin} from '@tiptap/pm/state'
import {closeHistory} from '@tiptap/pm/history'
import type {MarkdownFormat} from './composers'
import {text as t} from '../i18n'
import {markdownHref,planMarkdownSupported} from '../markdown'
import {anchorFloating} from './floating'
import {cloneCanvasDraftMarks,validCanvasDraftMarks,type CanvasDraftMark} from '../conversation/canvas-mark'
import {openCanvasImagePreview} from './image-canvas-preview'

export interface ChatEditorOptions {
 draft:string;label:string;placeholder:string;maxLength?:number;multiline?:boolean;primary?:boolean
 selectionToolbar?:'plan';preserveMarkdown?:boolean
 canvasMarks?:CanvasDraftMark[]
 onDraft:(value:string)=>void
 onCanvasMarksRestored?:(draft:string,marks:CanvasDraftMark[])=>void
 onKeyDown:(event:KeyboardEvent,draft:string)=>boolean
 onFiles?:(files:File[])=>void
 onUnsupportedPaste?:()=>void
}
const editors=new WeakMap<HTMLElement,Editor>()
const canvasMarkInsertions=new WeakMap<HTMLElement,(mark:CanvasDraftMark,commit:(draft:string)=>boolean)=>boolean>()
const canvasMarkRemovals=new WeakMap<HTMLElement,(id:string,commit:(draft:string)=>boolean)=>boolean>()
export function chatEditorFor(node:HTMLElement){return editors.get(node)}
/** Apply the editor transaction and draft metadata together, or restore the old selection. */
export function insertCanvasMark(node:HTMLElement,mark:CanvasDraftMark,commit:(draft:string)=>boolean){return canvasMarkInsertions.get(node)?.(mark,commit)??false}
export function removeCanvasMark(node:HTMLElement,id:string,commit:(draft:string)=>boolean){return canvasMarkRemovals.get(node)?.(id,commit)??false}

/** One ProseMirror editor core, with thin React and Vue Web lifecycle bindings. */
export function mountChatEditor(host:HTMLElement,initial:ChatEditorOptions){
 let options=initial,source=initial.draft,composing=false,suppressDraft=false,linkDialog:HTMLDialogElement|undefined,closeMarkPreview:(()=>void)|undefined
 let toolbar:HTMLDivElement|undefined,toolbarFrame=0,unplaceToolbar:(()=>void)|undefined
 const markNodes=new Set<{refresh:()=>void}>()
 const markMarkdown=createInlineMarkdownSpec({nodeName:'canvasMark',name:'canvas-mark',selfClosing:true,allowedAttributes:['id','index']})
 const canvasMark=TiptapNode.create({
  name:'canvasMark',group:'inline',inline:true,atom:true,selectable:true,
  addAttributes(){return {id:{default:''},index:{default:''},localData:{default:null,rendered:false}}},
  ...markMarkdown,
  parseMarkdown(token,helpers){const attrs=token.attributes??{},mark=options.canvasMarks?.find(item=>item.tag.id===attrs.id&&String(item.tag.index)===String(attrs.index));return helpers.createNode('canvasMark',{id:attrs.id??'',index:attrs.index??'',localData:mark?cloneCanvasDraftMarks([mark])[0]:null})},
  renderHTML({node}){return ['span',{'data-canvas-mark-id':node.attrs.id,'data-canvas-mark-index':String(node.attrs.index)},'图片标记 '+node.attrs.index]},
  addNodeView(){return ({node})=>{
   const element=host.ownerDocument.createElement('span'),image=host.ownerDocument.createElement('img'),label=host.ownerDocument.createElement('span')
   element.className='th-editor-canvas-mark';element.contentEditable='false';element.dataset.canvasMark=node.attrs.id;element.setAttribute('role','button');element.tabIndex=0
   image.alt='';label.textContent=String(node.attrs.index);element.append(image,label)
   const findMark=()=>options.canvasMarks?.find(item=>item.tag.id===node.attrs.id&&String(item.tag.index)===String(node.attrs.index))??(validCanvasDraftMarks([node.attrs.localData])?node.attrs.localData as CanvasDraftMark:undefined)
   const refresh=()=>{const mark=findMark();image.hidden=!mark;if(mark)image.src=mark.tag.markedImage??mark.tag.image;else image.removeAttribute('src');element.setAttribute('aria-label',mark?.tag.name??('标记 '+node.attrs.index))}
   const open=()=>{const mark=findMark();if(mark){closeMarkPreview?.();closeMarkPreview=openCanvasImagePreview(host.ownerDocument,mark.tag.markedImage??mark.tag.image,mark.tag.name,element,()=>{closeMarkPreview=undefined})}}
   element.onclick=event=>{event.stopPropagation();open()};element.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();open()}}
   const record={refresh};markNodes.add(record);refresh();return {dom:element,destroy(){markNodes.delete(record)}}
  }},
 })
 const limits=Extension.create({name:'draftLimit',addProseMirrorPlugins(){return [new Plugin({filterTransaction:transaction=>!transaction.docChanged||(this.editor.markdown?.serialize(transaction.doc.toJSON()).length??0)<=(options.maxLength??2000)})]}})
 const unsupportedTransfer=(data:DataTransfer|null)=>{
  if(!options.preserveMarkdown||!data)return false
  const plain=data.getData('text/plain'),html=data.getData('text/html')
  return (!!plain&&!planMarkdownSupported(plain))||/<\s*(?:table|img|video|audio|math|svg|iframe|input)\b/i.test(html)
 }
 const editor=new Editor({
  element:host,content:source,contentType:'markdown',injectCSS:false,autofocus:false,
  extensions:[StarterKit.configure({link:{openOnClick:false},trailingNode:false}),...(initial.primary?[canvasMark]:[]),...(initial.selectionToolbar==='plan'?[TaskList,TaskItem.configure({nested:true,HTMLAttributes:{'data-type':'taskItem'},a11y:{checkboxLabel:(node,checked)=>t(checked?'planTodoMarkPending':'planTodoMarkDone')+' · '+node.textContent}})]:[]),Markdown.configure({markedOptions:{gfm:true}}),limits],
  editorProps:{
   attributes:{role:'textbox','aria-multiline':'true','aria-label':options.label,'data-chat-editor':'true','data-primary-editor':String(options.primary===true),'data-editor-source':source,'data-placeholder':options.placeholder,...(options.selectionToolbar==='plan'?{'data-plan-content':''}:{})},
   handleDOMEvents:{compositionstart:()=>{composing=true;return false},compositionend:()=>{composing=false;return false},blur:()=>{composing=false;return false},drop:(_view,event)=>{if(!unsupportedTransfer(event.dataTransfer))return false;event.preventDefault();options.onUnsupportedPaste?.();return true}},
   handleKeyDown:(_view,event)=>{
    if(composing||event.isComposing||event.keyCode===229)return true
    if((event.ctrlKey||event.metaKey)&&!event.altKey&&event.key.toLowerCase()==='k'){event.preventDefault();event.stopPropagation();editLink();return true}
    if(options.multiline&&event.key==='Enter')return false
    return options.onKeyDown(event,source)
   },
   handlePaste:(_view,event)=>{
    if(unsupportedTransfer(event.clipboardData)){event.preventDefault();options.onUnsupportedPaste?.();return true}
    if(!event.clipboardData?.files.length||!options.onFiles)return false
    event.preventDefault();options.onFiles(Array.from(event.clipboardData.files));return true
   },
  },
  onUpdate:()=>{source=editor.getMarkdown();editor.view.dom.dataset.editorSource=source;if(!suppressDraft){const restored:CanvasDraftMark[]=[];editor.state.doc.descendants(item=>{const mark=item.attrs.localData;if(item.type.name==='canvasMark'&&validCanvasDraftMarks([mark])&&mark.tag.id===item.attrs.id&&String(mark.tag.index)===String(item.attrs.index)&&!options.canvasMarks?.some(existing=>existing.tag.id===mark.tag.id)&&!restored.some(existing=>existing.tag.id===mark.tag.id))restored.push(mark)});options.onDraft(source);if(restored.length)options.onCanvasMarksRestored?.(source,restored)}},
 })
 const node=editor.view.dom
 editors.set(node,editor)
 const changeCanvasMark=(change:()=>boolean,commit:(draft:string)=>boolean)=>{
  if(editor.isDestroyed||editor.view.composing)return false
  const previous=editor.getJSON(),before=source,selection=editor.state.selection
  suppressDraft=true
  try{
   editor.view.dispatch(closeHistory(editor.state.tr))
   if(!change())return false
   const next=editor.getMarkdown()
   if(next===before||!commit(next)){editor.commands.setContent(previous,{emitUpdate:false});editor.commands.setTextSelection({from:selection.from,to:selection.to});source=before;node.dataset.editorSource=source;return false}
   source=next;node.dataset.editorSource=source;return true
  }catch(error){editor.commands.setContent(previous,{emitUpdate:false});editor.commands.setTextSelection({from:selection.from,to:selection.to});source=before;node.dataset.editorSource=source;throw error}
  finally{suppressDraft=false}
 }
 if(initial.primary){
  canvasMarkInsertions.set(node,(mark,commit)=>changeCanvasMark(()=>editor.commands.insertContent({type:'canvasMark',attrs:{id:mark.tag.id,index:String(mark.tag.index),localData:cloneCanvasDraftMarks([mark])[0]}}),commit))
  canvasMarkRemovals.set(node,(id,commit)=>changeCanvasMark(()=>{let from=-1,size=0;editor.state.doc.descendants((item,pos)=>{if(item.type.name==='canvasMark'&&item.attrs.id===id){from=pos;size=item.nodeSize;return false}});return from>=0&&editor.commands.deleteRange({from,to:from+size})},commit))
 }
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
  const block=toolbar.querySelector<HTMLSelectElement>('[data-plan-block]')
  if(block&&document.activeElement!==block){const level=[1,2,3,4,5,6].find(value=>editor.isActive('heading',{level:value}));block.value=level?'h'+level:editor.isActive('taskList')?'todo':editor.isActive('orderedList')?'ordered':editor.isActive('bulletList')?'bullet':'paragraph'}
  for(const button of toolbar.querySelectorAll<HTMLButtonElement>('button[data-format]')){
   const kind=button.dataset.format!
   button.setAttribute('aria-pressed',String(editor.isActive(kind==='inlineCode'?'code':kind)))
  }
 }
 const scheduleToolbar=()=>{if(toolbar&&!toolbarFrame)toolbarFrame=requestAnimationFrame(placeToolbar)}
 if(initial.primary||initial.selectionToolbar==='plan'){
  toolbar=document.createElement('div');toolbar.className='th-editor-selection';toolbar.setAttribute('role','toolbar');toolbar.setAttribute('aria-label',t('format'));toolbar.hidden=true
  if(initial.selectionToolbar==='plan'){
   const block=document.createElement('select');block.className='th-editor-block-select';block.setAttribute('aria-label',t('planBlockType'));block.dataset.planBlock=''
   for(const [value,label] of [['paragraph',t('planParagraph')],...Array.from({length:6},(_,index)=>['h'+(index+1),t('planHeading').replace('{level}',String(index+1))]),['bullet',t('bulletList')],['ordered',t('planOrderedList')],['todo',t('planTodoList')]]){const option=document.createElement('option');option.value=value;option.textContent=label;block.append(option)}
   block.onchange=()=>{const chain=editor.chain().focus(undefined,{scrollIntoView:false}),value=block.value;if(value==='paragraph')chain.setParagraph().run();else if(value==='bullet')chain.toggleBulletList().run();else if(value==='ordered')chain.toggleOrderedList().run();else if(value==='todo')chain.toggleTaskList().run();else{const level=Number(value.slice(1));if(level>=1&&level<=6)chain.setHeading({level:level as 1|2|3|4|5|6}).run()}scheduleToolbar()}
   toolbar.append(block)
  }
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
   options=next;node.setAttribute('aria-label',next.label);node.dataset.placeholder=next.placeholder;markNodes.forEach(item=>item.refresh())
   if(next.draft!==source&&editor.view.composing&&next.preserveMarkdown)return false
   if(next.draft!==source&&!editor.view.composing){if(next.preserveMarkdown&&!planMarkdownSupported(next.draft))return false;source=next.draft;editor.commands.setContent(source,{contentType:'markdown',emitUpdate:false});node.dataset.editorSource=source;sync()}
   return !next.preserveMarkdown||planMarkdownSupported(source)&&editor.getMarkdown()===source
  },
  compatible(){return !options.preserveMarkdown||planMarkdownSupported(source)&&editor.getMarkdown()===source},
  focus(){editor.commands.focus('end',{scrollIntoView:false})},
  format,
  dispose(){editors.delete(node);canvasMarkInsertions.delete(node);canvasMarkRemovals.delete(node);closeMarkPreview?.();editor.destroy();linkDialog?.close();cancelAnimationFrame(toolbarFrame);unplaceToolbar?.();toolbar?.remove();window.removeEventListener('resize',scheduleToolbar);window.removeEventListener('scroll',scheduleToolbar,true);window.visualViewport?.removeEventListener('resize',scheduleToolbar);window.visualViewport?.removeEventListener('scroll',scheduleToolbar)},
 }
}

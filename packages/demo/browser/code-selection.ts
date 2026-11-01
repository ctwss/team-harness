import type {DocumentRange} from '../artifacts/content'
import {text} from '../i18n'
import {Quote,Pencil,CircleX,ArrowUp} from 'lucide'
import '../visual/code-selection.css'

/** Map the selected source spans to offsets without including line-number controls. */
export function selectedCodeRange(root:HTMLElement,content:string,limit=content.length):DocumentRange|undefined{
 if(!root.isConnected||!root.getClientRects().length||root.closest('[hidden],[inert]'))return
 const selection=root.ownerDocument.getSelection()
 if(!selection||selection.isCollapsed||!selection.rangeCount)return
 const selected=selection.getRangeAt(0)
 if(!root.contains(selected.startContainer)||!root.contains(selected.endContainer))return
 let start:number|undefined,end:number|undefined
 for(const span of root.querySelectorAll<HTMLElement>('[data-code-text]')){
  const base=Number(span.dataset.codeStart),walker=root.ownerDocument.createTreeWalker(span,NodeFilter.SHOW_TEXT)
  let node:Node|null,offset=0
  while((node=walker.nextNode())){
   const length=node.textContent?.length??0
   if(selected.intersectsNode(node)){
    const from=selected.startContainer===node?selected.startOffset:0,to=selected.endContainer===node?selected.endOffset:length
    if(to>from){start??=base+offset+from;end=base+offset+to}
   }
   offset+=length
  }
 }
 if(start===undefined||end===undefined||end>Math.min(content.length,limit)||end-start>600||!content.slice(start,end).trim())return
 return {start,end}
}

/** Shared browser behavior for the source selection toolbar in both clients. */
export function bindCodeSelection(root:HTMLElement,content:string,limit:number,onSelect:(range:DocumentRange,request:string)=>void){
 const doc=root.ownerDocument,toolbar=doc.createElement('div'),actions=doc.createElement('div'),quote=doc.createElement('button'),edit=doc.createElement('button'),cancel=doc.createElement('button')
 const icon=(definition:typeof Quote)=>{const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');for(const [name,value] of Object.entries({width:'16',height:'16',viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'2','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(name,value);for(const [tag,attributes] of definition){const child=doc.createElementNS('http://www.w3.org/2000/svg',tag);for(const [name,value] of Object.entries(attributes))if(value!==undefined)child.setAttribute(name,String(value));svg.append(child)}return svg}
 toolbar.className='th-code-selection';toolbar.dataset.testid='code-selection-toolbar';toolbar.hidden=true;toolbar.setAttribute('role','toolbar');toolbar.setAttribute('aria-label',text('codeSelectionToolbar'))
 actions.className='th-code-selection-actions'
 for(const button of [quote,edit,cancel]){button.type='button';button.className='th-code-selection-button'}
 quote.append(icon(Quote),doc.createTextNode(text('codeSelectionQuote')));quote.dataset.codeSelectionQuote=''
 edit.append(icon(Pencil),doc.createTextNode(text('codeSelectionEdit')));edit.dataset.codeSelectionEdit=''
 cancel.append(icon(CircleX));cancel.title=text('cancel');cancel.setAttribute('aria-label',text('cancel'));cancel.dataset.codeSelectionCancel=''
 actions.append(quote,edit,cancel);toolbar.append(actions);doc.body.append(toolbar)
 let range:DocumentRange|undefined,bounds:DOMRect|undefined,editing=false
 const hide=()=>{range=undefined;bounds=undefined;editing=false;toolbar.hidden=true;toolbar.replaceChildren(actions)}
 const cancelSelection=()=>{const restore=toolbar.contains(doc.activeElement);hide();doc.getSelection()?.removeAllRanges();if(restore&&root.isConnected)root.focus({preventScroll:true})}
 const position=()=>{
  if(!bounds)return
  const x=Math.max(8,Math.min(bounds.left,window.innerWidth-toolbar.offsetWidth-8)),above=bounds.top-toolbar.offsetHeight-8
  toolbar.style.left=x+'px';toolbar.style.top=(above>=8?above:Math.max(8,Math.min(window.innerHeight-toolbar.offsetHeight-8,bounds.bottom+8)))+'px'
 }
 const selected=()=>{
  if(editing)return
  range=selectedCodeRange(root,content,limit)
  if(!range){hide();return}
  const selectedRange=doc.getSelection()?.getRangeAt(0)
  if(!selectedRange){hide();return}
  const rects=selectedRange.getClientRects();bounds=rects.length?rects[rects.length-1]:selectedRange.getBoundingClientRect();toolbar.hidden=false;position()
 }
 const finish=(request:string)=>{
  const value=range
  if(!value)return
  hide();doc.getSelection()?.removeAllRanges();onSelect(value,request)
 }
 quote.onpointerdown=event=>event.preventDefault();edit.onpointerdown=event=>event.preventDefault();cancel.onpointerdown=event=>event.preventDefault()
 quote.onclick=()=>finish('');cancel.onclick=cancelSelection
 edit.onclick=()=>{
  if(!range)return
  editing=true
  const form=doc.createElement('div'),input=doc.createElement('textarea'),send=doc.createElement('button')
  form.className='th-code-selection-input';input.className='th-code-selection-textarea';input.rows=1;input.maxLength=1000;input.placeholder=text('fileAnnotateDescription');input.setAttribute('aria-label',text('fileAnnotateDescription'))
  send.type='button';send.className='th-code-selection-button';send.append(icon(ArrowUp));send.disabled=true;send.setAttribute('aria-label',text('send'));send.dataset.codeSelectionSend=''
  input.oninput=()=>{send.disabled=!input.value.trim();input.style.height='auto';input.style.height=Math.min(input.scrollHeight,120)+'px'}
  input.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancelSelection()}else if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();if(input.value.trim())finish(input.value.trim())}}
  send.onpointerdown=event=>event.preventDefault();send.onclick=()=>{if(input.value.trim())finish(input.value.trim())}
  form.append(input,send);toolbar.replaceChildren(form);position();input.focus({preventScroll:true})
 }
 const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!toolbar.contains(event.target))hide()}
 const blur=(event:FocusEvent)=>{if(editing&&event.target instanceof HTMLTextAreaElement&&(!(event.relatedTarget instanceof Node)||!toolbar.contains(event.relatedTarget)))hide()}
 const scroll=(event:Event)=>{if(!(event.target instanceof Node&&toolbar.contains(event.target)))hide()}
 const key=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!toolbar.hidden){event.preventDefault();event.stopPropagation();cancelSelection()}}
 toolbar.addEventListener('focusout',blur);doc.addEventListener('selectionchange',selected);doc.addEventListener('pointerdown',outside,true);doc.addEventListener('scroll',scroll,true);doc.addEventListener('keydown',key,true)
 return()=>{toolbar.removeEventListener('focusout',blur);doc.removeEventListener('selectionchange',selected);doc.removeEventListener('pointerdown',outside,true);doc.removeEventListener('scroll',scroll,true);doc.removeEventListener('keydown',key,true);toolbar.remove()}
}

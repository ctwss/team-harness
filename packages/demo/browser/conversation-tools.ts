import {text} from '../i18n'
import type {ConversationSearchDocument,ConversationMatch} from '../conversation/search'
import {findConversationMatches} from '../conversation/search'
import {normalizeMessageText} from '../conversation/message-text'
import type {followChatTranscript} from '../web-ui'

export interface ConversationLocate {scope:string;turnId:string;role?:'user'|'assistant';attempt?:number;query?:string;start?:number;end?:number;followLatest?:boolean}
const pending=new Map<string,ConversationLocate>()
export function requestConversationLocate(request:ConversationLocate){pending.set(request.scope,request);if(pending.size>20)pending.delete(pending.keys().next().value!);replayConversationLocate(request.scope)}
/** Cached transcripts can keep their scope while a different ancestry commits. */
export function replayConversationLocate(scope:string){const request=pending.get(scope);if(request)requestAnimationFrame(()=>{if(pending.get(scope)===request)document.dispatchEvent(new CustomEvent('team-conversation-locate',{detail:request}))})}
const blocks=new Set(['P','DIV','VIEW','H1','H2','H3','H4','H5','H6','LI','PRE','BLOCKQUOTE','TR','TD','BR'])
/** Index visible message text without rewriting framework-owned nodes. */
function textIndex(root:HTMLElement){
 const characters:{node:Text;offset:number}[]=[],parts:string[]=[]
 let separator=false
 const visit=(node:Node)=>{
  if(node instanceof Element){if(node.matches('button,[aria-hidden=true],.katex-mathml,script,style'))return;const block=blocks.has(node.tagName);if(block)separator=true;for(const child of node.childNodes)visit(child);if(block)separator=true;return}
  if(!(node instanceof Text))return
  for(let offset=0;offset<node.data.length;offset++){
   const value=node.data[offset]
   if(/\s/u.test(value)){separator=true;continue}
   if(separator&&parts.length){parts.push(' ');characters.push({node,offset})}
   parts.push(value);characters.push({node,offset});separator=false
  }
 }
 visit(root)
 return {text:parts.join(''),range:(start:number,end:number)=>{const first=characters[start],last=characters[end-1];if(!first||!last)return;const range=document.createRange();range.setStart(first.node,first.offset);range.setEnd(last.node,last.offset+1);return range}}
}
function clearHighlight(root:HTMLElement){root.querySelectorAll('[data-search-match]').forEach(node=>node.removeAttribute('data-search-match'));CSS.highlights?.delete('team-chat-find')}
export function bindConversationTools(root:HTMLElement,options:{scope:string;documents:()=>ConversationSearchDocument[];controller:ReturnType<typeof followChatTranscript>;quote:(document:ConversationSearchDocument,range:{start:number;end:number})=>void;notice:(message:string)=>void}){
 const host=root.closest<HTMLElement>('[data-conversation-shell]')?.querySelector<HTMLElement>('[data-conversation-tools]')
 if(!host)throw new Error('Conversation tools host is unavailable')
 const trigger=document.createElement('button'),panel=document.createElement('div'),input=document.createElement('input'),counter=document.createElement('span'),previous=document.createElement('button'),next=document.createElement('button'),close=document.createElement('button'),quote=document.createElement('button')
 host.classList.add('th-conversation-tools');panel.className='th-conversation-find';panel.hidden=true;panel.setAttribute('role','search');panel.setAttribute('aria-label',text('conversationFind'))
 trigger.className='th-find-trigger';trigger.textContent=text('conversationFind');trigger.setAttribute('aria-label',text('conversationFind'));trigger.type='button';trigger.dataset.testid='conversation-find-open'
 input.className='th-find-input';input.title=text('findRange');input.type='search';input.placeholder=text('conversationFindPlaceholder');input.setAttribute('aria-label',text('conversationFindPlaceholder'));input.maxLength=200;input.autocomplete='off';input.dataset.testid='conversation-find-input'
 counter.setAttribute('aria-live','polite');counter.className='th-find-count'
 for(const [button,label,glyph] of [[previous,'findPrevious','↑'],[next,'findNext','↓'],[close,'findClose','×']] as const){button.className='th-find-action';button.type='button';button.textContent=glyph;button.setAttribute('aria-label',text(label))}
 quote.type='button';quote.textContent=text('quoteSelection');quote.className='th-message-quote';quote.hidden=true;quote.dataset.testid='message-quote';(root.closest('.screen')??document.body).append(quote)
 panel.append(input,counter,previous,next,close);host.append(trigger,panel)
 let disposed=false,navigation:AbortController|undefined,matches:ConversationMatch[]=[],index=-1,bookmark:ReturnType<typeof options.controller.bookmark>|undefined,selection:{document:ConversationSearchDocument;start:number;end:number}|undefined
 const hideQuote=()=>{selection=undefined;quote.hidden=true}
 const cancelNavigation=()=>{navigation?.abort();navigation=undefined}
 const body=(doc:ConversationSearchDocument)=>Array.from(root.querySelectorAll<HTMLElement>('[data-message-role]')).find(node=>node.closest<HTMLElement>('[data-turn-id]')?.dataset.turnId===doc.turnId&&node.dataset.messageRole===doc.role&&Number(node.dataset.messageAttempt)===doc.attempt)
 const reveal=async(match:ConversationMatch)=>{
  cancelNavigation();const operation=new AbortController();navigation=operation;await options.controller.navigateToTurn(match.document.turnId,false,operation.signal,true)
  if(disposed||operation.signal.aborted)return
  const target=body(match.document)
  if(!target){options.notice(text('findSourceMissing'));return}
  for(let parent=target.parentElement;parent&&parent!==root;parent=parent.parentElement)if(parent instanceof HTMLDetailsElement)parent.open=true
  const collapse=target.closest('.th-message-text')?.querySelector<HTMLButtonElement>('[data-message-toggle]');if(collapse?.getAttribute('aria-expanded')==='false')collapse.click()
  clearHighlight(root);target.setAttribute('data-search-match','true')
  const content=textIndex(target),needle=match.document.text.slice(match.start,match.end),start=content.text===match.document.text?match.start:content.text.indexOf(needle)===content.text.lastIndexOf(needle)?content.text.indexOf(needle):-1
  const range=start>=0?content.range(start,start+needle.length):undefined
  if(range&&typeof Highlight!=='undefined'&&CSS.highlights)CSS.highlights.set('team-chat-find',new Highlight(range))
  options.controller.revealElement(target,range);options.controller.refresh();return true
 }
 const update=()=>{cancelNavigation();matches=findConversationMatches(options.documents(),input.value);index=matches.length?0:-1;render();if(index>=0)void reveal(matches[index]);else clearHighlight(root)}
 const render=()=>{counter.textContent=matches.length?text('findCount').replace('{current}',String(index+1)).replace('{total}',String(matches.length)):text('findEmpty');previous.disabled=next.disabled=!matches.length}
 const open=()=>{if(panel.hidden){bookmark=options.controller.bookmark();panel.hidden=false;trigger.hidden=true}input.focus({preventScroll:true});input.select();render()}
 const dismiss=()=>{cancelNavigation();panel.hidden=true;trigger.hidden=false;clearHighlight(root);if(bookmark)void options.controller.restore(bookmark);bookmark=undefined;trigger.focus({preventScroll:true})}
 const move=(direction:number)=>{if(!matches.length)return;index=(index+direction+matches.length)%matches.length;render();void reveal(matches[index])}
 const keyboard=(event:KeyboardEvent)=>{if(!root.getClientRects().length||root.closest('[inert]')||document.querySelector('[aria-modal=true]')||event.isComposing)return;if((event.metaKey||event.ctrlKey)&&event.key==='f'&&!event.altKey){event.preventDefault();open()}else if(!panel.hidden&&event.key==='Escape'){event.preventDefault();event.stopPropagation();dismiss()}else if(event.target===input&&event.key==='Enter'){event.preventDefault();move(event.shiftKey?-1:1)}}
 const selected=()=>{
  const value=document.getSelection();selection=undefined;quote.hidden=true
  if(!value||value.isCollapsed||!value.rangeCount)return
  const range=value.getRangeAt(0),start=range.startContainer.parentElement?.closest<HTMLElement>('[data-message-role]'),end=range.endContainer.parentElement?.closest('[data-message-role]')
  if(!start||start!==end||!root.contains(start)||range.startContainer.parentElement?.closest('button,[aria-hidden=true]')||range.endContainer.parentElement?.closest('button,[aria-hidden=true]'))return
  const doc=options.documents().find(doc=>body(doc)===start)
  if(!doc?.quotable)return
  const selectedText=normalizeMessageText(value.toString());if(!selectedText||selectedText.length>600)return
  const content=textIndex(start),positions=Array.from(doc.text.matchAll(new RegExp(selectedText.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gu')),match=>match.index!)
  let offset=positions.length===1?positions[0]:-1
  if(positions.length>1&&content.text===doc.text){offset=positions.find(position=>{const candidate=content.range(position,position+selectedText.length);return candidate?.compareBoundaryPoints(Range.START_TO_START,range)===0})??-1}
  if(offset<0)return
  selection={document:doc,start:offset,end:offset+selectedText.length};const bounds=range.getBoundingClientRect();quote.hidden=false;quote.style.left=Math.max(8,Math.min(innerWidth-quote.offsetWidth-8,bounds.left))+'px';quote.style.top=Math.max(8,Math.min(innerHeight-quote.offsetHeight-8,bounds.top-quote.offsetHeight-8))+'px'
 }
 const locate=(request:ConversationLocate)=>{if(request.scope!==options.scope||!root.getClientRects().length)return;const doc=options.documents().find(doc=>doc.turnId===request.turnId&&(!request.role||doc.role===request.role)&&(!request.attempt||doc.attempt===request.attempt));if(!doc)return;if(request.followLatest){cancelNavigation();if(pending.get(options.scope)===request)pending.delete(options.scope);void options.controller.jump();return}panel.hidden=true;trigger.hidden=false;bookmark=undefined;const match=request.start!==undefined?{document:doc,start:request.start,end:request.end??request.start}:findConversationMatches([doc],request.query??'')[0]??{document:doc,start:0,end:0};void reveal(match).then(revealed=>{if(revealed&&!disposed&&pending.get(options.scope)===request)pending.delete(options.scope)})}
 const locateEvent=(event:Event)=>locate((event as CustomEvent<ConversationLocate>).detail)
 trigger.onclick=open;input.oninput=update;previous.onclick=()=>move(-1);next.onclick=()=>move(1);close.onclick=dismiss
 quote.onpointerdown=event=>event.preventDefault();quote.onclick=()=>{if(selection)options.quote(selection.document,{start:selection.start,end:selection.end});quote.hidden=true;document.getSelection()?.removeAllRanges()}
 document.addEventListener('scroll',hideQuote,true);document.addEventListener('keydown',keyboard);document.addEventListener('selectionchange',selected);document.addEventListener('team-conversation-locate',locateEvent)
 const saved=pending.get(options.scope);if(saved)requestAnimationFrame(()=>!disposed&&locate(saved))
 return ()=>{disposed=true;cancelNavigation();clearHighlight(root);quote.remove();host.replaceChildren();document.removeEventListener('scroll',hideQuote,true);document.removeEventListener('keydown',keyboard);document.removeEventListener('selectionchange',selected);document.removeEventListener('team-conversation-locate',locateEvent)}
}

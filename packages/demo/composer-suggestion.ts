import {appendComposerPrompt} from './browser/composers'
import {chatEditorFor} from './browser/chat-editor'
import type {Editor} from '@tiptap/core'
import type {Transaction} from '@tiptap/pm/state'
interface SuggestionRange {id:string;from:number;to:number;signature:string}
interface Tracker {editor:Editor;ranges:SuggestionRange[]}
const trackers=new WeakMap<HTMLElement,Tracker>()
/** ProseMirror maps suggestion identities with edits instead of guessing text offsets. */
export function observeSuggestionEditor(node:HTMLElement):()=>void{
 const editor=chatEditorFor(node)
 if(!editor||trackers.has(node))return ()=>{}
 const tracker:Tracker={editor,ranges:[]}
 const update=({transaction}:{transaction:Transaction})=>{
  if(!transaction.docChanged)return
  tracker.ranges=tracker.ranges.filter(range=>{
   for(const map of transaction.mapping.maps){
    let touched=false
    map.forEach((from,to)=>{if(from<range.to&&to>range.from||from===to&&from>range.from&&from<range.to)touched=true})
    if(touched)return false
    range.from=map.map(range.from,1);range.to=map.map(range.to,-1)
   }
   return range.to>range.from&&transaction.doc.textBetween(range.from,range.to,'\n\n')===range.signature
  })
 }
 trackers.set(node,tracker);editor.on('transaction',update)
 return ()=>{editor.off('transaction',update);trackers.delete(node)}
}
export function applySuggestion(id:string,content:string){
 if(typeof document==='undefined')return
 const node=document.querySelector('[data-testid="task-composer-editor"] [data-primary-editor=true]') as HTMLElement|null
 const tracker=node&&trackers.get(node)
 if(!tracker)return
 const {editor}=tracker,existing=tracker.ranges.find(range=>range.id===id)
 if(existing){editor.chain().focus(undefined,{scrollIntoView:false}).setTextSelection({from:existing.from,to:existing.to}).run();return}
 try{appendComposerPrompt(editor.getMarkdown(),content)}catch(error){window.dispatchEvent(new CustomEvent('dsh-composer-error',{detail:{message:error instanceof Error?error.message:String(error)}}));return}
 const from=editor.isEmpty?1:editor.state.doc.content.size+1
 if(editor.isEmpty)editor.commands.setContent(content,{contentType:'markdown'})
 else {const parsed=editor.markdown?.parse(content);if(!parsed?.content)return;editor.commands.insertContentAt(editor.state.doc.content.size,parsed.content)}
 const to=editor.state.doc.content.size-1
 tracker.ranges.push({id,from,to,signature:editor.state.doc.textBetween(from,to,'\n\n')})
 editor.chain().focus(undefined,{scrollIntoView:false}).setTextSelection({from,to}).run()
}

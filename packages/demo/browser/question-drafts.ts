import type {TaskQuestion} from '../conversation/question'
import {activeQuestion,questionResponse,waitingForAnswer} from '../conversation/question'
import type {Task} from '../model'

export interface QuestionDraft {selected:string[];note:string;submitting:boolean;storageError:boolean;submissionError:boolean}
/** Client-owned drafts share one identity across the card and primary editor. Never persist submission locks. */
export function createQuestionDrafts(storage:()=>Pick<Storage,'getItem'|'setItem'>,key:string){
 const empty:QuestionDraft={selected:[],note:'',submitting:false,storageError:false,submissionError:false}
 const listeners=new Set<()=>void>(),pending=new Set<string>()
 let drafts:Record<string,QuestionDraft>=Object.create(null),loaded=false
 const emit=()=>listeners.forEach(listener=>listener())
 function load(){
  if(loaded)return;loaded=true
  try{
   const raw=storage().getItem(key);if(!raw)return
   const value:unknown=JSON.parse(raw)
   if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid question drafts')
   for(const [id,item] of Object.entries(value)){
    if(id.length>200||!item||typeof item!=='object')continue
    const d=item as Partial<QuestionDraft>
    if(Array.isArray(d.selected)&&d.selected.length<=8&&d.selected.every(value=>typeof value==='string')&&typeof d.note==='string'&&d.note.length<=1000)drafts[id]={selected:d.selected,note:d.note,submitting:false,storageError:false,submissionError:false}
   }
  }catch{drafts=Object.create(null);empty.storageError=true}
 }
 function persist(){
  try{storage().setItem(key,JSON.stringify(Object.fromEntries(Object.entries(drafts).map(([id,d])=>[id,{selected:d.selected,note:d.note}]))))}
  catch{for(const id of Object.keys(drafts))drafts[id]={...drafts[id],storageError:true}}
 }
 const get=(question?:TaskQuestion)=>{
  load();if(!question)return empty
  const draft=drafts[question.id];if(!draft)return empty
  const selected=[...new Set(draft.selected)].filter(id=>question.options.some(option=>option.id===id)).slice(0,question.multiple?8:1)
  if(selected.length!==draft.selected.length||selected.some((id,index)=>id!==draft.selected[index]))drafts[question.id]={...draft,selected}
  return drafts[question.id]
 }
 function set(question:TaskQuestion,patch:Partial<Pick<QuestionDraft,'selected'|'note'>>){
  const current=get(question);if(pending.has(question.id))return
  const next={...current,...patch,storageError:false,submissionError:false}
  if(question.selectSends&&!question.approval&&!question.queue&&!question.secret&&patch.note!==undefined&&patch.note!==current.note&&patch.selected===undefined)next.selected=[]
  if(next.note.length>1000||next.selected.some(id=>!question.options.some(option=>option.id===id))||new Set(next.selected).size!==next.selected.length||!question.multiple&&next.selected.length>1)return
  drafts[question.id]=next;persist();emit()
 }
 async function submit(question:TaskQuestion,answer:(selected:string[],note:string)=>Promise<boolean|undefined>,acknowledgements:string[]=[]){
  if(pending.has(question.id))return false
  const current=get(question),selected=((question.approval?.kind==='media'||question.secret)&&current.selected.includes('allow')||question.terminalConfirmation&&current.selected.includes('always'))?[...current.selected,...acknowledgements]:current.selected,response=questionResponse(question,selected,current.note)
  pending.add(question.id);drafts[question.id]={...current,submitting:true,submissionError:false};emit()
  try{const ok=await answer(response.selected,response.text);if(ok){delete drafts[question.id];persist()}else if(drafts[question.id])drafts[question.id]={...drafts[question.id],submissionError:true};return ok}
  catch{if(drafts[question.id])drafts[question.id]={...drafts[question.id],submissionError:true};return false}
  finally{pending.delete(question.id);if(drafts[question.id])drafts[question.id]={...drafts[question.id],submitting:false};emit()}
 }
 async function choose(question:TaskQuestion,id:string,answer:(selected:string[],note:string)=>Promise<boolean|undefined>,acknowledgements:string[]=[]){
  if(pending.has(question.id)||!question.options.some(option=>option.id===id))return false
  const selected=get(question).selected
  set(question,{selected:question.selectSends?[id]:selected.includes(id)?selected.filter(value=>value!==id):question.multiple?[...selected,id]:[id],...(question.selectSends?{note:''}:{})})
  return question.selectSends?submit(question,answer,acknowledgements):false
 }
 function reconcile(tasks:Task[]){
  load();const active=new Set(tasks.filter(waitingForAnswer).map(task=>activeQuestion(task)!.id));let changed=false
  for(const id of Object.keys(drafts))if(!active.has(id)&&!pending.has(id)){delete drafts[id];changed=true}
  if(changed){persist();emit()}
 }
 return {get,set,submit,choose,reconcile,subscribe(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener)}}}
}

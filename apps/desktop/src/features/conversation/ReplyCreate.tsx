import {useState} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {Menu} from '../../framework/Menu'
import {Icon} from '../../ui/Icon'
import {replyCreatePrompt,type ReplyCreateKind} from '../../../../../packages/demo/conversation/reply-create'
import {text as t} from '../../../../../packages/demo/i18n'

export function ReplyCreate({onCreate}:{onCreate:(prompt:string)=>Promise<unknown>}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false)
 async function select(id:string){
  setOpen(false)
  if(busy||id!=='slides'&&id!=='website')return
  setBusy(true)
  try{await onCreate(replyCreatePrompt(id as ReplyCreateKind))}finally{setBusy(false)}
 }
 return <Menu open={open} onClose={()=>setOpen(false)} portal autoFocus side="bottom" align="start" items={[{id:'slides',label:t('replyCreateSlides'),icon:<Icon name="artifacts" size={16}/>},{id:'website',label:t('replyCreateWebsite'),icon:<Icon name="browser" size={16}/>}]} onSelect={id=>void select(id)} anchor={<Button className="th-reply-create" data-testid="reply-create" disabled={busy} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Icon name="sparkles" size={16}/>{t('replyCreate')}<Icon name="down" size={14}/></Button>}/>
}

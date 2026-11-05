import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react'
import {readChatFilesPartial} from '../../../../../packages/demo/browser/files'
import {CHAT_FILE_ACCEPT,attachmentUploadLabel,fileSize,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {EMAIL_UPLOAD_INTERVAL,advanceEmailUploads,emailAttachmentCounts,emailDraftSendable,retryEmailUpload,type EmailDraft,type EmailDraftEvent,type EmailDraftHandler} from '../../../../../packages/demo/conversation/email-drafts'
import {addEmailRecipients,emailRecipientSuggestions,parseEmailRecipients,removeEmailRecipient,type EmailRecipientError} from '../../../../../packages/demo/conversation/email-recipients'
import {text as t,type Word} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

function RecipientField({field,label,value,disabled,onChange}:{field:'to'|'cc'|'bcc';label:Word;value:string;disabled:boolean;onChange:(value:string)=>void}){
 const recipients=parseEmailRecipients(value)
 const [query,setQuery]=useState('')
 const [hint,setHint]=useState<EmailRecipientError|''>('')
 const [open,setOpen]=useState(false)
 const [active,setActive]=useState(-1)
 const scope=useId()
 const listId='email-suggest-'+scope
 const hintId='email-hint-'+scope
 const suggestions=emailRecipientSuggestions(value,query)
 function commit(raw:string){
  const result=addEmailRecipients(value,raw)
  if(result.error){setHint(result.error);setOpen(false);setActive(-1);return}
  if(!result.added.length)return
  onChange(result.value);setQuery('');setHint('');setOpen(false);setActive(-1)
 }
 function keyDown(event:KeyboardEvent<HTMLInputElement>){
  if(event.key===','||event.key===';'){event.preventDefault();commit(query);return}
  if(event.key==='Enter'){
   event.preventDefault()
   const suggestion=open&&active>=0?suggestions[active]:undefined
   commit(suggestion??query)
   return
  }
  if(event.key==='ArrowDown'){event.preventDefault();if(suggestions.length)setOpen(true);setActive(index=>suggestions.length?index<0?0:(index+1)%suggestions.length:-1);return}
  if(event.key==='ArrowUp'){event.preventDefault();if(suggestions.length)setOpen(true);setActive(index=>suggestions.length?index<0?suggestions.length-1:(index+suggestions.length-1)%suggestions.length:-1);return}
  if(event.key==='Escape'){if(open){setOpen(false);setActive(-1)}return}
  if(event.key==='Backspace'&&!query&&recipients.length){event.preventDefault();onChange(removeEmailRecipient(value,recipients.length-1))}
 }
 return <div className="th-email-recipient" data-email-recipient={field}>
  {recipients.map((recipient,index)=><span key={recipient.address+'-'+index} className="th-email-chip" data-email-chip={recipient.address} data-email-address-invalid={recipient.valid?undefined:'true'} title={recipient.valid?undefined:t('emailRecipientInvalidChip')}>
   <span className="th-email-chip-address">{recipient.address}</span>
   {!disabled&&<button type="button" className="th-email-chip-remove" data-email-remove={recipient.address} aria-label={t('emailRecipientRemove').replace('{address}',recipient.address)} onClick={()=>{setHint('');setOpen(false);onChange(removeEmailRecipient(value,index))}}>×</button>}
  </span>)}
  {!disabled&&<input className="th-email-input" data-email-field={field} type="email" inputMode="email" autoComplete="off" maxLength={2000} value={query} placeholder={t('emailRecipientPlaceholder')} aria-label={t(label)} aria-autocomplete="list" aria-expanded={open&&suggestions.length>0} aria-controls={open&&suggestions.length?listId:undefined} aria-activedescendant={open&&active>=0?listId+'-'+active:undefined} aria-describedby={hint?hintId:undefined} onFocus={()=>{if(query)setOpen(true)}} onBlur={()=>{window.setTimeout(()=>setOpen(false),120)}} onChange={event=>{setQuery(event.target.value);setHint('');setOpen(true);setActive(-1)}} onKeyDown={keyDown}/>}
  {open&&!disabled&&suggestions.length>0&&<ul className="th-email-suggestions" id={listId} role="listbox" aria-label={t('emailRecipientSuggestions')}>
   {suggestions.map((address,index)=><li key={address} id={listId+'-'+index} role="option" aria-selected={index===active} className="th-email-suggestion" onMouseDown={event=>event.preventDefault()} onClick={()=>commit(address)}>{address}</li>)}
  </ul>}
  {hint&&<span className="th-email-hint" id={hintId} role="alert">{t(hint)}</span>}
 </div>
}

function Draft({event,draft,onAction}:{event:EmailDraftEvent;draft:EmailDraft;onAction?:EmailDraftHandler}){
 const [showCc,setShowCc]=useState(!!(draft.cc||draft.bcc)),[busy,setBusy]=useState(false),[error,setError]=useState(''),root=useRef<HTMLElement>(null)
 const editable=!!onAction&&draft.status==='editing'
 const counts=emailAttachmentCounts(draft.attachments)
 const sendable=emailDraftSendable(draft)
 const sendHintId='email-send-hint-'+useId()
 const uploadSignature=draft.attachments.map(file=>file.id+':'+(file.upload?.status??'ready')+':'+(file.upload?.status==='uploading'?String(file.upload.progress??0):'')).join('|')
 const edit=(patch:Parameters<EmailDraftHandler>[2] & {kind:'edit'})=>{if(editable&&onAction)void onAction(event.id,draft.id,patch)}
 useEffect(()=>{
  if(!editable||!onAction)return
  const next=advanceEmailUploads(draft.attachments)
  if(!next)return
  const timer=window.setTimeout(()=>{void onAction(event.id,draft.id,{kind:'edit',patch:{attachments:next}})},EMAIL_UPLOAD_INTERVAL)
  return ()=>window.clearTimeout(timer)
 },[editable,uploadSignature,event.id,draft.id,onAction])
 async function decide(decision:'cancel'|'draft'|'send'){if(!onAction||busy)return;setBusy(true);try{if(await onAction(event.id,draft.id,{kind:'decide',decision}))requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}finally{setBusy(false)}}
 async function addFiles(files:File[]){
  if(!onAction||!editable||busy)return
  setBusy(true)
  try{
   const result=await readChatFilesPartial(files,draft.attachments)
   if(result.errors.length)setError(result.errors.map(issue=>issue.name+'：'+issue.message).join('；'));else setError('')
   const known=new Set(draft.attachments.map(item=>item.id))
   const next=result.files.map(item=>known.has(item.id)?item:{...item,upload:{status:'uploading' as const,progress:0}})
   await onAction(event.id,draft.id,{kind:'edit',patch:{attachments:next}})
  }finally{setBusy(false)}
 }
 function retry(file:ChatAttachment){if(!editable||busy)return;edit({kind:'edit',patch:{attachments:draft.attachments.map(item=>item.id===file.id?retryEmailUpload(item):item)}})}
 const state:Record<Exclude<EmailDraft['status'],'editing'>,Word>={cancelled:'emailCancelled',saved:'emailSaved',sent:'emailSent',failed:'emailFailed'}
 return <section ref={root} tabIndex={-1} className="th-email-draft" data-testid="email-draft" data-draft-id={draft.id} data-draft-status={draft.status}>
  <header><Icon name="cable" size={16}/><strong>{t('emailDraft')}</strong><small>{event.accountName??(event.provider==='gmail'?'Gmail':'Outlook')}</small></header>
  {draft.status==='failed'?<p role="status">{draft.error||t('emailFailed')}</p>:<><div className="th-email-fields">
   <div className="th-email-field"><span>{t('emailTo')}</span><RecipientField field="to" label="emailTo" value={draft.to} disabled={!editable||busy} onChange={value=>edit({kind:'edit',patch:{to:value}})}/>{editable&&<button type="button" className="th-email-cc" aria-expanded={showCc} onClick={()=>setShowCc(!showCc)}>{t('emailToggleCc')}</button>}</div>
   {(showCc||!!draft.cc||!!draft.bcc)&&<><div className="th-email-field"><span>{t('emailCc')}</span><RecipientField field="cc" label="emailCc" value={draft.cc} disabled={!editable||busy} onChange={value=>edit({kind:'edit',patch:{cc:value}})}/></div><div className="th-email-field"><span>{t('emailBcc')}</span><RecipientField field="bcc" label="emailBcc" value={draft.bcc} disabled={!editable||busy} onChange={value=>edit({kind:'edit',patch:{bcc:value}})}/></div></>}
   <label className="th-email-field"><span>{t('emailSubject')}</span><input className="th-email-input" data-email-field="subject" value={draft.subject} maxLength={500} disabled={!editable||busy} onChange={e=>edit({kind:'edit',patch:{subject:e.target.value}})}/></label>
   <label className="th-email-body"><span>{t('emailBody')}</span><textarea className="th-email-input" data-email-field="body" value={draft.body} maxLength={32000} disabled={!editable||busy} onChange={e=>edit({kind:'edit',patch:{body:e.target.value}})}/></label>
   {(editable||draft.attachments.length>0)&&<div className="th-email-attachments"><strong>{t('emailAttachments')}</strong>{draft.attachments.map(file=><div key={file.id} className="th-email-attachment" data-email-attachment={file.name} data-upload-status={file.upload?.status??'ready'} data-upload-progress={file.upload?.status==='uploading'?String(file.upload.progress??0):undefined}>
    <span className="th-email-attachment-name">{file.name} · {fileSize(file.size)}</span>
    {file.upload?.status==='uploading'&&<span className="th-email-upload"><span className="th-email-upload-bar" aria-hidden="true"><span style={{width:(file.upload.progress??0)+'%'}}/></span><small>{attachmentUploadLabel(file)}</small></span>}
    {file.upload?.status==='error'&&<span className="th-email-upload-error" role="status">{attachmentUploadLabel(file)}</span>}
    {!file.upload&&<small className="th-email-upload-ready">{t('emailAttachmentReady')}</small>}
    {editable&&file.upload?.status==='error'&&<button type="button" className="th-email-retry" data-email-retry={file.name} onClick={()=>retry(file)}>{t('emailAttachmentRetry')}</button>}
    {editable&&<button type="button" className="th-email-remove-file" data-email-remove-file={file.name} aria-label={t('dismiss')+' '+file.name} onClick={()=>edit({kind:'edit',patch:{attachments:draft.attachments.filter(item=>item.id!==file.id)}})}>×</button>}
   </div>)}{editable&&<label className="th-email-add">{t('emailAddAttachment')}<input type="file" accept={CHAT_FILE_ACCEPT} multiple disabled={busy} onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';void addFiles(files)}}/></label>}{draft.attachments.length>0&&<small className="th-email-upload-mock">{t('emailUploadMock')}</small>}</div>}
  </div>{draft.status==='editing'?(editable?<><div className="th-email-actions"><button type="button" className="th-email-button" data-email-choice="cancel" disabled={busy} onClick={()=>void decide('cancel')}>{t('emailCancel')}</button><button type="button" className="th-email-button" data-email-choice="draft" disabled={busy} onClick={()=>void decide('draft')}>{t('emailSaveDraft')}</button><button type="button" className="th-email-button" data-email-choice="send" disabled={busy||!sendable} aria-describedby={!sendable?sendHintId:undefined} title={!sendable?t('emailSendBlocked'):undefined} onClick={()=>void decide('send')}>{t('emailSend')}</button></div>{counts.pending>0&&<p className="th-email-send-hint" id={sendHintId} role="status">{t('emailAttachmentsPending').replace('{count}',String(counts.pending))} {t('emailSendBlocked')}</p>}</>:<p>{t('emailInactive')}</p>):<p role="status">{t(state[draft.status])}</p>}</>}
  {error&&<p role="alert">{error}</p>}<small className="th-email-mock">{t('emailMock')}</small>
 </section>
}
export function EmailDrafts({event,onAction}:{event:EmailDraftEvent;onAction?:EmailDraftHandler}){return <div data-step-item-id={event.id}>{event.drafts.map(draft=><Draft key={draft.id} event={event} draft={draft} onAction={onAction}/>)}</div>}

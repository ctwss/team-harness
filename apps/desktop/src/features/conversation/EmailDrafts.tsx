import {useRef,useState} from 'react'
import {readChatFilesPartial} from '../../../../../packages/demo/browser/files'
import {CHAT_FILE_ACCEPT,fileSize} from '../../../../../packages/demo/attachments'
import type {EmailDraft,EmailDraftEvent,EmailDraftHandler} from '../../../../../packages/demo/conversation/email-drafts'
import {text as t,type Word} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

function Draft({event,draft,onAction}:{event:EmailDraftEvent;draft:EmailDraft;onAction?:EmailDraftHandler}){
 const [showCc,setShowCc]=useState(!!(draft.cc||draft.bcc)),[busy,setBusy]=useState(false),[error,setError]=useState(''),root=useRef<HTMLElement>(null)
 const editable=!!onAction&&draft.status==='editing'
 const edit=(patch:Parameters<EmailDraftHandler>[2] & {kind:'edit'})=>{if(editable&&onAction)void onAction(event.id,draft.id,patch)}
 async function decide(decision:'cancel'|'draft'|'send'){if(!onAction||busy)return;setBusy(true);try{if(await onAction(event.id,draft.id,{kind:'decide',decision}))requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}finally{setBusy(false)}}
 async function addFiles(files:File[]){if(!onAction||!editable||busy)return;setBusy(true);try{const result=await readChatFilesPartial(files,draft.attachments);if(result.errors.length)setError(result.errors.map(issue=>issue.name+'：'+issue.message).join('；'));else setError('');await onAction(event.id,draft.id,{kind:'edit',patch:{attachments:result.files}})}finally{setBusy(false)}}
 const state:Record<Exclude<EmailDraft['status'],'editing'>,Word>={cancelled:'emailCancelled',saved:'emailSaved',sent:'emailSent',failed:'emailFailed'}
 return <section ref={root} tabIndex={-1} className="th-email-draft" data-testid="email-draft" data-draft-id={draft.id} data-draft-status={draft.status}>
  <header><Icon name="cable" size={16}/><strong>{t('emailDraft')}</strong><small>{event.accountName??(event.provider==='gmail'?'Gmail':'Outlook')}</small></header>
  {draft.status==='failed'?<p role="status">{draft.error||t('emailFailed')}</p>:<><div className="th-email-fields">
   <label className="th-email-field"><span>{t('emailTo')}</span><input className="th-email-input" data-email-field="to" value={draft.to} maxLength={2000} disabled={!editable||busy} onChange={e=>edit({kind:'edit',patch:{to:e.target.value}})}/>{editable&&<button type="button" className="th-email-cc" aria-expanded={showCc} onClick={()=>setShowCc(!showCc)}>{t('emailToggleCc')}</button>}</label>
   {(showCc||!!draft.cc||!!draft.bcc)&&<><label className="th-email-field"><span>{t('emailCc')}</span><input className="th-email-input" data-email-field="cc" value={draft.cc} maxLength={2000} disabled={!editable||busy} onChange={e=>edit({kind:'edit',patch:{cc:e.target.value}})}/></label><label className="th-email-field"><span>{t('emailBcc')}</span><input className="th-email-input" data-email-field="bcc" value={draft.bcc} maxLength={2000} disabled={!editable||busy} onChange={e=>edit({kind:'edit',patch:{bcc:e.target.value}})}/></label></>}
   <label className="th-email-field"><span>{t('emailSubject')}</span><input className="th-email-input" data-email-field="subject" value={draft.subject} maxLength={500} disabled={!editable||busy} onChange={e=>edit({kind:'edit',patch:{subject:e.target.value}})}/></label>
   <label className="th-email-body"><span>{t('emailBody')}</span><textarea className="th-email-input" data-email-field="body" value={draft.body} maxLength={32000} disabled={!editable||busy} onChange={e=>edit({kind:'edit',patch:{body:e.target.value}})}/></label>
   {(editable||draft.attachments.length>0)&&<div className="th-email-attachments"><strong>{t('emailAttachments')}</strong>{draft.attachments.map(file=><div key={file.id}><span>{file.name} · {fileSize(file.size)}</span>{editable&&<button type="button" aria-label={t('dismiss')+' '+file.name} onClick={()=>edit({kind:'edit',patch:{attachments:draft.attachments.filter(item=>item.id!==file.id)}})}>×</button>}</div>)}{editable&&<label className="th-email-add">{t('emailAddAttachment')}<input type="file" accept={CHAT_FILE_ACCEPT} multiple disabled={busy} onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';void addFiles(files)}}/></label>}</div>}
  </div>{draft.status==='editing'?(editable?<div className="th-email-actions"><button type="button" className="th-email-button" data-email-choice="cancel" disabled={busy} onClick={()=>void decide('cancel')}>{t('emailCancel')}</button><button type="button" className="th-email-button" data-email-choice="draft" disabled={busy} onClick={()=>void decide('draft')}>{t('emailSaveDraft')}</button><button type="button" className="th-email-button" data-email-choice="send" disabled={busy} onClick={()=>void decide('send')}>{t('emailSend')}</button></div>:<p>{t('emailInactive')}</p>):<p role="status">{t(state[draft.status])}</p>}</>}
  {error&&<p role="alert">{error}</p>}<small className="th-email-mock">{t('emailMock')}</small>
 </section>
}
export function EmailDrafts({event,onAction}:{event:EmailDraftEvent;onAction?:EmailDraftHandler}){return <div data-step-item-id={event.id}>{event.drafts.map(draft=><Draft key={draft.id} event={event} draft={draft} onAction={onAction}/>)}</div>}

import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {useState} from 'react'
import type {ConversationContent} from '../../../../../packages/demo/conversation/presentation'
import {text as t} from '../../../../../packages/demo/i18n'

type Suggestion=Extract<ConversationContent,{kind:'new-task-suggestion'}>
export function NewTaskSuggestion({item,onResolve}:{item:Suggestion;onResolve:(decision:'accepted'|'dismissed')=>Promise<boolean|undefined>}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false)
 async function resolve(decision:'accepted'|'dismissed'){if(busy)return;setBusy(true);try{if(await onResolve(decision))setOpen(false)}finally{setBusy(false)}}
 return <><section className="th-new-task-suggestion" data-testid="new-task-suggestion" data-suggestion-id={item.eventId}><div className="th-new-task-summary"><strong>{t('newTaskSuggestion')}</strong><span>{item.title}</span><small>{t('newTaskSuggestionMock')}</small></div><div className="th-new-task-actions"><button type="button" className="th-new-task-button" data-suggestion-action="dismiss" disabled={busy} onClick={()=>void resolve('dismissed')}>{t('newTaskSuggestionDismiss')}</button><button type="button" className="th-new-task-button" data-suggestion-action="view" disabled={busy} onClick={()=>setOpen(true)}>{t('newTaskSuggestionView')}</button><button type="button" className="th-new-task-button th-new-task-primary" data-suggestion-action="accept" disabled={busy} onClick={()=>void resolve('accepted')}>{t('newTaskSuggestionStart')}</button></div></section>
  <Modal open={open} title={t('newTaskSuggestion')} onClose={()=>setOpen(false)} headless backdropBlur={false} className="th-new-task-dialog"><h2>{item.title}</h2><strong>{t('newTaskSuggestionReason')}</strong><p>{item.reason}</p><strong>{t('newTaskSuggestionPrompt')}</strong><p>{item.prompt}</p><small>{t('newTaskSuggestionMock')}</small><div className="th-new-task-actions"><button type="button" className="th-new-task-button" onClick={()=>setOpen(false)}>{t('cancel')}</button><button type="button" className="th-new-task-button th-new-task-primary" data-suggestion-modal-accept disabled={busy} onClick={()=>void resolve('accepted')}>{t('newTaskSuggestionStart')}</button></div></Modal>
 </>
}

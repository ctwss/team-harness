import {useEffect,useRef,useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {observeFloatingDetails} from '../../../../../packages/demo/browser/details-menu'
import {answerLinkLabel,answerLinkStatusBadge,answerLinkView,type AnswerLinkCommand} from '../../../../../packages/demo/conversation/answer-link'
import type {ReplyLink,ToolSelection} from '../../../../../packages/demo/conversation/tool-detail'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function ConversationLinkRow({reply,onOpen,onLocate,onAction}:{reply:ReplyLink;onOpen?:(selection:ToolSelection,trigger?:HTMLElement)=>void;onLocate?:(reply:ReplyLink)=>void;onAction?:(reply:ReplyLink,command:AnswerLinkCommand)=>Promise<boolean|undefined>}){
 const {link}=reply,[confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),menu=useRef<HTMLDetailsElement>(null)
 const badge=answerLinkStatusBadge(link),view=answerLinkView(link,!!onAction&&!!reply.actionEventId)
 useEffect(()=>menu.current?observeFloatingDetails(menu.current,'[data-file-link-menu]'):undefined,[])
 function closeMenu(){if(menu.current)menu.current.open=false}
 async function act(command:AnswerLinkCommand){if(!onAction||busy)return;closeMenu();setBusy(true);try{await onAction(reply,command)}finally{setBusy(false)}}
 return <div className="th-resource-row" data-file-link-row={reply.blockId}>
  <button type="button" className="th-resource-open" data-reply-link={reply.blockId} data-reply-attempt={reply.attempt} disabled={!onOpen} onClick={event=>onOpen?.({taskId:reply.taskId,attempt:reply.attempt,itemId:reply.blockId},event.currentTarget)}><Icon name="browser" size={18}/><span><span className="th-file-link-title"><strong>{link.title}</strong>{badge&&<em className="th-file-link-status" data-link-badge={badge}>{t(badge)}{link.simulated?' · '+t('answerLinkMock'):''}</em>}</span><small>{answerLinkLabel(link)}</small></span></button>
  {(onLocate||view.canVisit||view.primary||view.canMakePrivate)&&<details ref={menu} className="th-file-link-menu"><summary aria-label={t('answerLinkMore')+' · '+link.title}><Icon name="more" size={18}/></summary><div data-file-link-menu>
   {view.canVisit&&<a data-link-visit href={link.url} target="_blank" rel="noopener noreferrer" onClick={closeMenu}>{t('answerLinkVisit')}</a>}
   {onLocate&&<button type="button" data-link-locate onClick={()=>{closeMenu();onLocate(reply)}}>{t('answerLinkLocate')}</button>}
   {view.primary&&<button type="button" data-link-primary disabled={busy} onClick={()=>void act(view.primary!)}>{t(view.primary==='wake'?'answerLinkWake':view.primary==='publish'?'answerLinkPublish':'answerLinkPublic')}</button>}
   {view.canMakePrivate&&<button type="button" data-link-private onClick={()=>{closeMenu();menu.current?.querySelector<HTMLElement>('summary')?.focus({preventScroll:true});setConfirm(true)}}>{t('answerLinkMakePrivate')}</button>}
  </div></details>}
  <Modal open={confirm} title={t('answerLinkPrivateTitle')} onClose={()=>setConfirm(false)} headless backdropBlur={false} className="th-terminal-dialog"><h2>{t('answerLinkPrivateTitle')}</h2><p>{t('answerLinkPrivateHint')}</p><footer><button type="button" onClick={()=>setConfirm(false)}>{t('close')}</button><button type="button" data-file-link-confirm disabled={busy} onClick={()=>{setConfirm(false);void act('make-private')}}>{t('answerLinkConfirm')}</button></footer></Modal>
 </div>
}

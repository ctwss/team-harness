import {useState} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {Menu} from '../../framework/Menu'
import {responseFeedbackIssues,responseFeedbackLabels,type ResponseFeedback,type ResponseFeedbackIssue,type ResponseReaction} from '../../../../../packages/demo/conversation/response-feedback'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ForkWorkspaceDialog} from './ForkWorkspaceDialog'
import {ForkWebsiteDialog} from './ForkWebsiteDialog'
import type {ForkWorkspace,ForkWorkspaceStrategy} from '../../../../../packages/demo/conversation/fork-workspace'
import css from './Chat.module.css'

export function MessageActions({attempt,reaction,feedback,canReact=true,onReact,onFeedback,onFork,onStartAgent,forkWorkspace,onWebsiteSettings}:{attempt:number;reaction?:ResponseReaction;feedback?:ResponseFeedback;canReact?:boolean;onReact:(reaction:ResponseReaction)=>Promise<boolean|undefined>;onFeedback:(feedback:ResponseFeedback)=>Promise<boolean|undefined>;onFork?:(strategy?:ForkWorkspaceStrategy)=>void;onStartAgent?:()=>void;forkWorkspace?:ForkWorkspace;onWebsiteSettings?:()=>void}){
 const [menu,setMenu]=useState(false),[forkOpen,setForkOpen]=useState(false),[websiteOpen,setWebsiteOpen]=useState(false),[active,setActive]=useState<ResponseReaction>(),[issue,setIssue]=useState<ResponseFeedbackIssue>(),[comment,setComment]=useState(''),[allowCollectInfo,setAllowCollectInfo]=useState(true),[busy,setBusy]=useState(false)
 const items=onFork?[{id:'fork',label:t('continueInNewTask'),icon:<Icon name="squarePlus" size={15}/>}]:[]
 async function choose(value:ResponseReaction){
  if(busy)return
  setBusy(true)
  try{
   if(reaction!==value&&!await onReact(value))return
   setActive(value);setIssue(feedback?.reaction===value?feedback.issue:undefined);setComment(feedback?.reaction===value?feedback.comment:'');setAllowCollectInfo(feedback?.reaction===value?feedback.allowCollectInfo:true)
  }finally{setBusy(false)}
 }
 async function submit(){
  if(!active||!issue||busy)return
  setBusy(true)
  try{if(await onFeedback({attempt,reaction:active,issue,comment,allowCollectInfo}))setActive(undefined)}finally{setBusy(false)}
 }
 return <>
  {canReact&&(['up','down'] as const).map(value=><Button key={value} className={css.iconButton} aria-label={t(value==='up'?'helpful':'notHelpful')} title={t(value==='up'?'helpful':'notHelpful')} aria-pressed={reaction===value} data-active={reaction===value||undefined} disabled={busy} onClick={()=>void choose(value)}><Icon name={value==='up'?'thumbUp':'thumbDown'} size={15}/></Button>)}
  {!!items.length&&<Menu open={menu} onClose={()=>setMenu(false)} portal autoFocus side="bottom" align="start" items={items} onSelect={()=>{setMenu(false);if(onWebsiteSettings)setWebsiteOpen(true);else if(forkWorkspace)setForkOpen(true);else onFork?.()}} listClassName={css.actionMenu} anchor={<Button className={css.iconButton} aria-label={t('messageMore')} title={t('messageMore')} aria-haspopup="menu" aria-expanded={menu} onClick={()=>setMenu(value=>!value)}><Icon name="more" size={16}/></Button>}/>}
  {onStartAgent&&<span className="th-start-agent-wrap"><Button className="th-reply-create" data-start-agent onClick={onStartAgent}><Icon name="sparkles" size={16}/>{t('startAgentAction')}</Button></span>}
  {forkWorkspace&&<ForkWorkspaceDialog open={forkOpen} workspace={forkWorkspace} onClose={()=>setForkOpen(false)} onSelect={strategy=>{setForkOpen(false);onFork?.(strategy)}}/>}
  {onWebsiteSettings&&<ForkWebsiteDialog open={websiteOpen} onClose={()=>setWebsiteOpen(false)} onSettings={()=>{setWebsiteOpen(false);onWebsiteSettings()}}/>}
  {active&&<section className="th-response-feedback" data-testid="response-feedback" aria-label={t(active==='up'?'responseLikeTitle':'responseDislikeTitle')}>
   <header><strong>{t(active==='up'?'responseLikeTitle':'responseDislikeTitle')}</strong><button type="button" aria-label={t('close')} onClick={()=>setActive(undefined)} disabled={busy}>×</button></header>
   <div className="th-feedback-issues" role="group" aria-label={t(active==='up'?'responseLikeTitle':'responseDislikeTitle')}>{responseFeedbackIssues[active].map(value=><button key={value} type="button" aria-pressed={issue===value} disabled={busy} onClick={()=>setIssue(value)}>{t(responseFeedbackLabels[value])}</button>)}</div>
   {issue&&<textarea aria-label={t('responseComment')} placeholder={t('responseComment')} maxLength={2000} value={comment} disabled={busy} onChange={event=>setComment(event.target.value)}/>}
   <div className="th-feedback-footer"><label><input type="checkbox" checked={allowCollectInfo} disabled={busy} onChange={event=>setAllowCollectInfo(event.target.checked)}/>{t('responseCollect')}</label><button type="button" disabled={busy} onClick={()=>setActive(undefined)}>{t('responseSkip')}</button><button type="button" className="th-feedback-submit" disabled={!issue||busy} onClick={()=>void submit()}>{t('responseSubmit')}</button></div>
   <small>{t('responseFeedbackMock')}</small>
  </section>}
 </>
}

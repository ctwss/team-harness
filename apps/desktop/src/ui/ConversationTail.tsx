import type {ReactNode} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {ConversationTail as Tail} from '../../../../packages/demo/chat'
import type {Artifact} from '../../../../packages/demo/model'
import type {ConversationPanelView} from '../../../../packages/demo/conversation-panels'
import {text as t} from '../../../../packages/demo/i18n'
import {TaskResult} from './TaskResult'
import {Icon} from './Icon'
import css from './Chat.module.css'

export function ConversationTail({items,onPlan,onRetry,onOpen,onApprove,onShare,renderExtension}: {
 items:readonly Tail[]
 onPlan:()=>void
 onRetry:(id:string)=>void
 onOpen:(artifact:Artifact)=>void
 onApprove:(artifact:Artifact)=>void
 onShare:(artifact:Artifact)=>void
 renderExtension:(view:ConversationPanelView)=>ReactNode
}){
 if(!items.length)return null
 return <div className={css.tail}>{items.map(item=>{
  switch(item.kind){
   case 'plan':return <button key="plan" className={css.planLink} data-testid="conversation-plan" aria-label={t('workDetails')} onClick={onPlan}><Icon name="tasks" size={16}/><span><strong>{t('plan')} · v{item.plan.revision}</strong><small>{item.plan.summary}</small></span><span>{t('workDetails')}</span><Icon name="chevron" size={14}/></button>
   case 'retry':return <div key="retry" className={css.retry}>{item.failed&&<p>{t('failure')}</p>}<Button variant="outline" onClick={()=>onRetry(item.taskId)}>{t('retry')}</Button></div>
   case 'artifact':return <TaskResult key={item.artifact.id} artifact={item.artifact} current={item.current} onOpen={()=>onOpen(item.artifact)} onApprove={()=>onApprove(item.artifact)} onShare={()=>onShare(item.artifact)}/>
   case 'plugin':return renderExtension(item.view)
  }
 })}</div>
}

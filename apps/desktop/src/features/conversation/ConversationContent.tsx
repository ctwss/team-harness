import type {ConversationIntent} from '../../../../../packages/demo/conversation/context'
import type {ReactNode} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {ConversationContent} from '../../../../../packages/demo/conversation/presentation'
import type {ConversationPanelView} from '../../../../../packages/demo/conversation-panels'
import {text as t} from '../../../../../packages/demo/i18n'
import {DataPreview} from './DataPreview'
import {DevelopmentCard} from '../artifacts/DevelopmentCard'
import {TaskResult} from '../artifacts/TaskResult'
import {Icon} from '../../ui/Icon'
import css from './Chat.module.css'

export function ConversationContentView({item,onPlan,onRetry,onIntent,renderExtension}: {
 item:ConversationContent
 onPlan:()=>void
 onRetry:(id:string)=>void
 onIntent:(intent:ConversationIntent)=>void
 renderExtension:(view:ConversationPanelView)=>ReactNode
}){
 let content:ReactNode
 switch(item.kind){
   case 'data':content=<DataPreview data={item.data}/>;break
   case 'plan':content= <button key="plan" className={css.planLink} data-testid="conversation-plan" aria-label={t('workDetails')} onClick={onPlan}><Icon name="tasks" size={16}/><span><strong>{t('plan')} · v{item.plan.revision}</strong><small>{item.plan.summary}</small></span><span>{t('workDetails')}</span><Icon name="chevron" size={14}/></button>;break
   case 'retry':content= <div key="retry" className={css.retry}>{item.failed&&<p>{t('failure')}</p>}<Button variant="outline" onClick={()=>onRetry(item.taskId)}>{t('retry')}</Button></div>;break
   case 'artifact':content= item.artifact.development?<DevelopmentCard key={item.artifact.id} artifact={item.artifact} current={item.current} decision={item.decision} onOpen={()=>onIntent({kind:'view',reference:item.reference})} onDevelop={command=>onIntent({kind:'submit',reference:item.reference,command})}/>:<TaskResult key={item.artifact.id} artifact={item.artifact} onOpen={()=>onIntent({kind:'view',reference:item.reference})}/>;break
   case 'plugin':content=renderExtension(item.view);break
   default:return null
 }
 return <div className={css.tail}>{content}</div>
}

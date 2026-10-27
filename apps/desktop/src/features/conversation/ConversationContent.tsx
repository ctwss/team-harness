import {QuestionCard} from './QuestionCard'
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

export function ConversationContentView({item,onPlan,onRetry,onIntent,onAnswer,renderExtension}: {
 item:ConversationContent
 onAnswer:(questionId:string,selected:string[],note:string)=>Promise<boolean|undefined>
 onPlan:()=>void
 onRetry:(id:string)=>void
 onIntent:(intent:ConversationIntent)=>void
 renderExtension:(view:ConversationPanelView)=>ReactNode
}){
 let content:ReactNode
 switch(item.kind){
   case 'question':content=<QuestionCard key={item.question.id} question={item.question} active={item.active} onAnswer={(selected,note)=>onAnswer(item.question.id,selected,note)}/>;break
   case 'data':content=<DataPreview data={item.data}/>;break
   case 'plan':content= <button key="plan" className={css.planLink} data-testid="conversation-plan" aria-label={t('workDetails')} onClick={onPlan}><Icon name="tasks" size={16}/><span><strong>{t('plan')} · v{item.plan.revision}</strong><small>{item.plan.summary}</small></span><span>{t('workDetails')}</span><Icon name="chevron" size={14}/></button>;break
   case 'retry':content= <div key="retry" className={css.retry} role="status"><p>{t('retrySummary')}</p><Button data-testid="turn-retry" variant="outline" onClick={()=>onRetry(item.taskId)}>{t('retryWholeTurn')}</Button></div>;break
   case 'artifact':content= item.artifact.development?<DevelopmentCard previousVersion={item.previousVersion} key={item.artifact.id} artifact={item.artifact} current={item.current} decision={item.decision} onOpen={()=>onIntent({kind:'view',reference:item.reference})} onDevelop={command=>onIntent({kind:'submit',reference:item.reference,command})}/>:<TaskResult previousVersion={item.previousVersion} key={item.artifact.id} artifact={item.artifact} onOpen={()=>onIntent({kind:'view',reference:item.reference})}/>;break
   case 'plugin':content=renderExtension(item.view);break
   default:return null
 }
 return <div className={css.tail}>{content}</div>
}

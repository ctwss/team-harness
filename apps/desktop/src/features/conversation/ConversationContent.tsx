import {QuestionCard} from './QuestionCard'
import {NewTaskSuggestion} from './NewTaskSuggestion'
import {MemoryUpdate} from './MemoryUpdate'
import type {ConversationIntent} from '../../../../../packages/demo/conversation/context'
import type {ReactNode} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {ConversationContent} from '../../../../../packages/demo/conversation/presentation'
import type {ConversationPanelView} from '../../../../../packages/demo/conversation-panels'
import {text as t} from '../../../../../packages/demo/i18n'
import {DataPreview} from './DataPreview'
import {DevelopmentCard} from '../artifacts/DevelopmentCard'
import {ProjectDeliveryCard} from './ProjectDeliveryCard'
import {TaskResult} from '../artifacts/TaskResult'
import {Icon} from '../../ui/Icon'
import css from './Chat.module.css'

export function ConversationContentView({item,onPlan,onRetry,onIntent,onAnswer,onQuestionPreview,onSuggestion,onExplain,onProjectDelivery,renderExtension}: {
 item:ConversationContent
 onAnswer:(questionId:string,selected:string[],note:string)=>Promise<boolean|undefined>
 onQuestionPreview:(questionId:string)=>void
 onExplain:(prompt:string)=>void
 onSuggestion:(item:Extract<ConversationContent,{kind:'new-task-suggestion'}>,decision:'accepted'|'dismissed')=>Promise<boolean|undefined>
 onPlan:()=>void
 onRetry:(id:string)=>void
 onIntent:(intent:ConversationIntent)=>void
 onProjectDelivery:(artifactId:string,command:import('../../../../../packages/demo/conversation/project-delivery').ProjectDeliveryCommand)=>Promise<boolean|undefined>
 renderExtension:(view:ConversationPanelView)=>ReactNode
}){
 let content:ReactNode
 switch(item.kind){
   case 'question':content=<QuestionCard key={item.question.id} question={item.question} active={item.active} onExplain={onExplain} onPreview={()=>onQuestionPreview(item.question.id)} onAnswer={(selected,note)=>onAnswer(item.question.id,selected,note)}/>;break
   case 'new-task-suggestion':content=<NewTaskSuggestion item={item} onResolve={decision=>onSuggestion(item,decision)}/>;break
   case 'memory-update':content=<MemoryUpdate event={item.event}/>;break
   case 'data-level-changed':content=<div className="th-data-level" data-testid="data-level-changed"><Icon name="info" size={16}/><span>{item.triggeredBy&&<strong>{item.triggeredBy} </strong>}{t('dataControlChanged').replace('{level}',item.level)}</span><small>{t('memoryLocal')}</small></div>;break
   case 'data':content=<DataPreview data={item.data}/>;break
   case 'plan':content= <button key="plan" className={css.planLink} data-testid="conversation-plan" aria-label={t('workDetails')} onClick={onPlan}><Icon name="tasks" size={16}/><span><strong>{t('plan')} · v{item.plan.revision}</strong><small>{item.plan.summary}</small></span><span>{t('workDetails')}</span><Icon name="chevron" size={14}/></button>;break
   case 'retry':content= <div key="retry" className={css.retry} role="status"><p>{t('retrySummary')}</p><Button data-testid="turn-retry" variant="outline" onClick={()=>onRetry(item.taskId)}>{t('retryWholeTurn')}</Button></div>;break
   case 'artifact':content= item.projectDelivery?<ProjectDeliveryCard item={item} onOpen={(active,viewMode)=>onIntent({kind:'view',reference:active?item.projectDelivery!.activeReference:item.reference,viewMode})} onAction={onProjectDelivery} onExplain={onExplain}/>:item.artifact.development?<DevelopmentCard previousVersion={item.previousVersion} key={item.artifact.id} artifact={item.artifact} current={item.current} decision={item.decision} onOpen={()=>onIntent({kind:'view',reference:item.reference})} onDevelop={command=>onIntent({kind:'submit',reference:item.reference,command})}/>:<TaskResult previousVersion={item.previousVersion} key={item.artifact.id} artifact={item.artifact} onOpen={()=>onIntent({kind:'view',reference:item.reference})}/>;break
   case 'plugin':content=renderExtension(item.view);break
   default:return null
 }
 return <div className={css.tail}>{content}</div>
}

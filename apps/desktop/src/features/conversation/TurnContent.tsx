import {useCallback,useMemo,type ReactNode} from 'react'
import type {ContextReference} from '../../../../../packages/demo/conversation/context'
import type {MarkdownResource} from '../../../../../packages/demo/conversation/markdown-resources'
import type {presentConversation,ConversationContent} from '../../../../../packages/demo/conversation/presentation'
import {text as t} from '../../../../../packages/demo/i18n'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {useStreamingText} from './useStreamingText'
import {TaskActivity} from './TaskActivity'
import {AnswerContent} from './AnswerContent'
import {ChatMarkdown} from './ChatMarkdown'
import {Thinking} from './Thinking'
import css from './Chat.module.css'

export function TurnContent({turn,dark,onDetails,onTool,onNavigate,onPreview,onReference,renderContent,renderAfter}:{turn:ReturnType<typeof presentConversation>['turns'][number];dark:boolean;onDetails:()=>void;onTool:(id:string)=>void;onNavigate:(id:string)=>void;onPreview:(file:ChatAttachment,trigger?:HTMLElement)=>void;onReference:(reference:ContextReference)=>void;renderContent:(content:ConversationContent,taskId:string)=>ReactNode;renderAfter:(settled:boolean)=>ReactNode}){
 const {task,activity,delivery,generating,response,answerContents}=turn
 const resources=useMemo(()=>({attachments:[...(task.attachments??[]),...(answerContents?.blocks.flatMap(block=>block.type==='attachment'?[block.attachment]:[])??[])],references:[...(task.references??[]),...turn.sources]}),[task.attachments,task.references,answerContents,turn.sources])
 const openResource=useCallback((resource:MarkdownResource,trigger:HTMLElement)=>{if(resource.kind==='attachment')onPreview(resource.file,trigger);else onReference(resource.reference)},[onPreview,onReference])
 const display=useStreamingText(delivery.key,response,generating)
 const shownActivity={...activity,defaultExpanded:activity.defaultExpanded||delivery.canCollapse&&!display.settled}
 return <>{turn.contents.map(content=><div key={content.id} data-content-id={content.id}>
  {content.kind==='activity'?<TaskActivity cacheKey={delivery.key} key={delivery.key} onDetails={onDetails} onTool={onTool} groups={turn.workTrace} contributions={turn.contributions} dependencies={turn.dependencies} onNavigate={onNavigate} activity={shownActivity} machine={turn.machine} provider={turn.provider} dark={dark} collaboration={turn.collaboration} collaborationStatus={turn.collaborationStatus}/>
   :content.kind==='text'?<div className={css.answer} aria-busy={!display.settled} data-testid="ai-answer" data-message-role="assistant" data-message-attempt={task.attempt} data-streaming={!display.settled&&!!display.text||undefined} data-display-settled={display.settled}>
    {answerContents?<AnswerContent blocks={answerContents.blocks} resources={resources} onResource={openResource}/>:display.text?<ChatMarkdown text={display.text} streaming={!display.settled} incomplete={['waiting','stopped','failed'].includes(activity.state)} resources={resources} onResource={openResource}/>:<div className="th-response-wait" data-testid="response-wait" role="status">{generating&&<Thinking dark={dark}/>}<span>{t(generating?'chatThinking':turn.statusLabel)}</span></div>}
   </div>:renderContent(content,task.id)}
 </div>)}{renderAfter(display.settled)}</>
}

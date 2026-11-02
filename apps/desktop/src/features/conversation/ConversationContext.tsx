import {ToolHistory} from './ToolHistory'
import {toolDetail,toolNavigation,conversationResources} from '../../../../../packages/demo/conversation/tool-detail'
import {fixedArtifactReference} from '../../../../../packages/demo/conversation/context'
import {ToolDetail} from './ToolDetail'
import {JobDetail} from './JobDetail'
import {JobGroupDetail} from './JobGroupDetail'
import {JobPanelList} from './JobPanelList'
import {jobChildSelection,jobListSelection,jobSummarySelection,jobWorkspaceState,jobPanelSummaries,type JobPanelEntry} from '../../../../../packages/demo/conversation/job-panel'
import {JobPanelSummary} from './JobPanelSummary'
import {focusJobPanelReturn} from '../../../../../packages/demo/browser/job-panel-focus'
import {jobDetail,jobGroupDetail} from '../../../../../packages/demo/conversation/job-detail'
import {QuestionDocument} from './QuestionDocument'
import {questionPreview} from '../../../../../packages/demo/conversation/question-preview'
import {projectCodeArtifact,projectCodeDetail} from '../../../../../packages/demo/conversation/project-code'
import {useRef,useState,useSyncExternalStore} from 'react'
import type {ConversationDraftAction} from '../../../../../packages/demo/conversation-panels'
import {contextTabs} from './context-tabs'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {TaskActivity} from './TaskActivity'
import {presentChatTurn,presentConversation,projectCardArtifact} from '../../../../../packages/demo/conversation/presentation'
import {conversationArtifact,conversationKey} from '../../../../../packages/demo/conversation/queries'
import {conversationTask} from '../../../../../packages/demo/collaboration'
import type {UIProps} from '../../framework/ui-face'
import {appendComposerPrompt} from '../../../../../packages/demo/browser/composers'
import {revealChatTurn} from '../../../../../packages/demo/web-ui'
import {composerFor} from '../../framework/ui-face'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import type {Task} from '../../../../../packages/demo/model'
import {taskMarkdownResources,type MarkdownResource} from '../../../../../packages/demo/conversation/markdown-resources'
import {AttachmentPreview} from './AttachmentPreview'
import {AttachmentWorkspace,useAttachmentWorkspace} from './AttachmentWorkspace'
import {attachmentDetail} from '../../../../../packages/demo/conversation/attachment-reader'
import {fileHistoryRunning} from '../../../../../packages/demo/conversation/file-history'
import {Icon} from '../../ui/Icon'
import {WorkContent} from './ConversationPanel'
import css from '../../ui/Workspace.module.css'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {searchSourcesDetail} from '../../../../../packages/demo/conversation/search-source-reader'
import {SearchSourcesPanel} from './SearchSources'
import {answerLinkDetail} from '../../../../../packages/demo/conversation/answer-link-reader'
import {AnswerLinkWorkspace} from './AnswerLinkWorkspace'
import {useConversationFileActions} from './useConversationFileActions'
import {insertCanvasMark,removeCanvasMark} from '../../../../../packages/demo/browser/chat-editor'
import {waitingForAnswer} from '../../../../../packages/demo/conversation/question'
import type {CanvasMarkPort} from '../../../../../packages/demo/browser/image-canvas-marks'

/** A nonmodal content surface: switching context never discards the opened artifact. */
export function ConversationContext(props:UIProps){
 useSyncExternalStore(props.panels.subscribe,props.panels.getSnapshot)
 const data=props.useData(s=>s),route=props.useRoute(s=>s),view=props.useStore(s=>s)
 const task=conversationTask(data,route.id??'')
 const conversation=presentConversation(data,route.id??'',props.panels)
 const panelTask=conversation.turns.find(item=>item.task.id===view.panelTaskId)?.task??task
 const panels=panelTask?props.panels.resolve(panelTask,conversationArtifact(data,panelTask.id),conversation.key).filter(p=>p.surfaces.includes('panel')):[]
 const resources=conversationResources(data,route.id??'')
 const selectedTool=toolDetail(data,route.id??'',view.toolSelection)
 const projectCodeActive=!!selectedTool&&projectCodeDetail(selectedTool.recorded)
 const projectCandidate=projectCodeActive&&selectedTool?conversationArtifact(data,selectedTool.task.id):undefined
 const projectPreview=projectCodeArtifact(selectedTool?.recorded,projectCandidate)?projectCandidate:undefined
 const jobPanel=jobWorkspaceState(data,route.id??'',view.toolSelection)
 const selectedJob=jobPanel.detail
 const selectedGroup=jobPanel.group
 const groupPane=jobPanel.groupPane
 const jobList=jobPanel.entries
 const selectedJobResource=selectedJob??selectedGroup
 const selectedQuestion=questionPreview(data,route.id??'',view.toolSelection)
 const selectedAttachment=attachmentDetail(data,route.id??'',view.attachmentSelection)
 const selectedSources=searchSourcesDetail(data,route.id??'',view.toolSelection)
 const selectedLink=answerLinkDetail(data,route.id??'',view.toolSelection)
 const options=[...(view.workPanel==='link'?[{id:'link',label:props.t('answerLinkWorkspace')}]:[]),...(view.workPanel==='sources'?[{id:'sources',label:props.t('chatSourcesCount')}]:[]),...(view.workPanel==='attachment'?[{id:'attachment',label:selectedAttachment?.file.name??props.t('attachmentPreview')}]:[]),...(view.workPanel==='question'?[{id:'question',label:selectedQuestion?.preview.title??props.t('plan')}]:[]),...(view.workPanel==='job'?[{id:'job',label:props.t('childAgent')}]:[]),...(view.workPanel==='tool'?[{id:'tool',label:props.t('toolDetails')}]:[]),...contextTabs(conversation.work,conversation.files.length+resources.families.length+resources.replies.length+resources.links.length,panels,props.t)]
 const active=options.some(option=>option.id===view.workPanel)?view.workPanel:options[0].id
 const attachmentWorkspace=useAttachmentWorkspace(props,data,route.id??'',conversation.key,view.attachmentSelection,active,selectedAttachment,composerFor(view.composers,conversation.key).references??[],view.attachmentShareRequest)
 const detail=panelTask?presentChatTurn(data,panelTask):undefined
 const insert=(action:ConversationDraftAction)=>{try{props.actions.reference(action.intent.reference,conversationKey(data,route.id),action.intent.prompt);props.actions.context(false);props.actions.preview(false);requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}}
 const fileActions=useConversationFileActions(props,data,route.id??'',conversation.key,task?.id)
 const canvasDraft=composerFor(view.composers,conversation.key)
 const editor=()=>document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')
 const canvasMarkPort:CanvasMarkPort|undefined=task&&!waitingForAnswer(task)?{
  insert:mark=>{const node=editor();if(!node||node.dataset.editorSource!==canvasDraft.draft)return false;try{return insertCanvasMark(node,mark,next=>{props.actions.canvasMark(conversation.key,next,mark);return true})}catch(error){props.notify(error instanceof Error?error.message:String(error));return false}},
  remove:id=>{const node=editor();if(!node||node.dataset.editorSource!==canvasDraft.draft)return false;return removeCanvasMark(node,id,next=>{props.actions.draft(next,conversation.key);return true})},
 }:undefined
 const returnToJob=()=>{const target=jobPanel.back,current=view.toolSelection;if(!target||!current)return;props.actions.job(target);focusJobPanelReturn(current.itemId,target.jobPanel==='list')}
 if(active==='attachment')return <AttachmentWorkspace {...props} data={data} routeId={route.id??''} scope={conversation.key} selection={view.attachmentSelection} source={view.attachmentSource} shareRequest={view.attachmentShareRequest} detail={selectedAttachment} readerExpanded={view.readerExpanded} preview={view.preview} running={fileHistoryRunning(data,route.id??'')} state={attachmentWorkspace}/>
 return <>{active==='job'&&!jobPanel.list&&<header className="th-cascade-header" data-testid="job-panel-header">{jobPanel.back&&<Button aria-label={props.t('jobBack')} onClick={returnToJob}><Icon name="back" size={16}/></Button>}<strong title={selectedJobResource?.item.title}>{selectedJobResource?.item.title??props.t('childAgent')}</strong></header>}{active!=='job'&&!(active==='tool'&&projectCodeActive)&&!(active==='question'&&selectedQuestion?.workspace)&&<header className={css.workspaceTabbar} data-recorded={!!selectedTool?.recorded&&active==='tool'||undefined}><strong className={css.grow}>{selectedTool?.recorded&&active==='tool'?<span className="th-recorded-toolbar">{props.t(selectedTool.recorded.kind==='terminal'?'recordedTerminal':selectedTool.recorded.kind==='search'?'recordedSearch':'recordedEditor')} <i/> {props.t(selectedTool.recorded.kind==='terminal'?'recordedExecuting':selectedTool.recorded.kind==='search'?'recordedSearching':'recordedCreating')} <code>{selectedTool.recorded.kind==='terminal'?selectedTool.recorded.command.replace(/\n/g,' '):selectedTool.recorded.kind==='search'?selectedTool.recorded.query:selectedTool.recorded.path}</code></span>:options.find(option=>option.id===active)?.label}</strong>{active==='tool'&&selectedTool?.imageGeneration&&<Button data-canvas-expand aria-label={props.t(view.readerExpanded?'restoreReader':'expandReader')} title={props.t(view.readerExpanded?'restoreReader':'expandReader')} aria-pressed={view.readerExpanded} onClick={()=>props.actions.readerExpanded(!view.readerExpanded)}><Icon name={view.readerExpanded?'panel':'expand'} size={16}/></Button>}{view.preview&&<Button onClick={()=>props.actions.context(false)}>{props.t('backToPreview')}</Button>}<Button aria-label={props.t('close')} onClick={()=>props.actions.context(false)}><Icon name="close" size={16}/></Button></header>}

 {active==='link'?<section className={css.previewContent} data-resource-scroll={conversation.key+':link:'+selectedLink?.task.id+':'+selectedLink?.task.attempt+':'+selectedLink?.blockId}><AnswerLinkWorkspace detail={selectedLink}/></section>:active==='sources'?<section className={css.previewContent} style={{padding:0}} data-resource-scroll={conversation.key+':sources:'+selectedSources?.task.id+':'+selectedSources?.task.attempt+':'+selectedSources?.eventId}><SearchSourcesPanel metadata={selectedSources?.metadata}/></section>:active==='question'?<div className={css.previewContent} style={selectedQuestion?.workspace?{padding:0,background:'var(--main)'}:undefined} data-resource-scroll={conversation.key+':question:'+selectedQuestion?.task.id+':'+selectedQuestion?.task.attempt+':'+selectedQuestion?.question.id}><QuestionDocument detail={selectedQuestion}/></div>:active==='job'?<div className={css.previewContent} style={{padding:0,background:'var(--main)'}} data-resource-scroll={conversation.key+':job:'+(selectedJobResource?.task.id??jobPanel.anchor?.task.id)+':'+(selectedJobResource?.task.attempt??jobPanel.anchor?.task.attempt)+':'+(selectedJobResource?.item.id??jobPanel.anchor?.event.id)+':'+(jobPanel.list?'list':'detail')}>{jobList&&jobListSelection&&<div hidden={!jobPanel.list}><JobPanelList {...jobList} onOpen={(entry,itemId)=>props.actions.job(jobListSelection(entry,jobPanel.listSelection!,itemId))} canChange={entry=>entry.task.id===conversation.latestTurnId&&entry.task.attempt===data.tasks.find(item=>item.id===entry.task.id)?.attempt&&!(['failed','cancelled'].includes(entry.task.status))} onChange={(entry,action)=>props.updateWorkCard(entry.task.id,entry.task.attempt,entry.item.id,action)}/></div>}{!jobPanel.list&&<>{groupPane&&<div hidden={!selectedGroup}><JobGroupDetail key={groupPane.item.id} detail={groupPane} visible={!!selectedGroup} onOpen={itemId=>props.actions.job(jobChildSelection(groupPane,view.toolSelection,itemId))} onStop={groupPane.item.identity&&groupPane.task.id===conversation.latestTurnId&&groupPane.task.attempt===data.tasks.find(item=>item.id===groupPane.task.id)?.attempt&&!(['failed','cancelled'].includes(groupPane.task.status))?()=>props.updateWorkCard(groupPane.task.id,groupPane.task.attempt,groupPane.item.id,{kind:'job-group-stop',childId:groupPane.item.id,parentJobId:groupPane.item.identity!.parentJobId,groupKey:groupPane.item.identity!.groupKey}):undefined} onRetry={groupPane.task.id===conversation.latestTurnId&&groupPane.task.attempt===data.tasks.find(item=>item.id===groupPane.task.id)?.attempt&&!(['failed','cancelled'].includes(groupPane.task.status))?()=>{void props.updateWorkCard(groupPane.task.id,groupPane.task.attempt,groupPane.item.id,{kind:'job-group',childId:groupPane.item.id,command:'retry'})}:undefined}/></div>}{!selectedGroup&&<JobDetail key={[selectedJob?.task.id,selectedJob?.task.attempt,selectedJob?.item.id].join(':')} detail={selectedJob} onStop={selectedJob&&selectedJob.task.id===conversation.latestTurnId&&selectedJob.task.attempt===data.tasks.find(item=>item.id===selectedJob.task.id)?.attempt&&!(['failed','cancelled'].includes(selectedJob.task.status))?()=>props.updateWorkCard(selectedJob.task.id,selectedJob.task.attempt,selectedJob.item.id,{kind:'job-stop',childId:selectedJob.item.id,jobId:selectedJob.item.jobId}):undefined}/>}</>}</div>:active==='tool'?<div className={css.previewContent+(selectedTool?.recorded?' '+css.recordedToolContent:'')} data-resource-scroll={conversation.key+':tool:'+selectedTool?.task.id+':'+selectedTool?.task.attempt+':'+selectedTool?.item.id}><ToolDetail detail={selectedTool} projectPreview={projectPreview} onProjectMode={projectPreview?mode=>{props.actions.artifactView(projectPreview,{mode});fileActions.onOpenArtifact(projectPreview)}:undefined} conversationScope={conversation.key} onMark={canvasMarkPort} canvasMarks={canvasDraft.canvasMarks} draft={canvasDraft.draft} onWorkCard={selectedTool&&selectedTool.task.id===conversation.latestTurnId&&selectedTool.task.attempt===data.tasks.find(item=>item.id===selectedTool.task.id)?.attempt&&!(['failed','cancelled'].includes(selectedTool.task.status))?(eventId,action)=>props.updateWorkCard(selectedTool.task.id,selectedTool.task.attempt,eventId,action):undefined} {...fileActions}/></div>:active==='details'?<ConversationDetails jobSections={jobPanelSummaries(data,route.id??'')} onJob={(entry,anchor,list)=>props.actions.job(jobSummarySelection(entry,anchor,list))} detail={detail} task={panelTask} scope={conversation.key} dark={data.theme==='dark'} disclosure={props.t('chatMockDisclosure')} onReference={props.openReference} onOpenFile={fileActions.onOpenFile} onWorkCard={panelTask&&panelTask.id===conversation.latestTurnId&&!(['failed','cancelled'].includes(panelTask.status))?(eventId,action)=>props.updateWorkCard(panelTask.id,panelTask.attempt,eventId,action):undefined} onTool={itemId=>{const selection={taskId:panelTask!.id,attempt:panelTask!.attempt,itemId};if(jobDetail(data,route.id??'',selection)||jobGroupDetail(data,route.id??'',selection))props.actions.job(selection);else props.actions.tool(selection)}} onNavigate={id=>{props.actions.context(false);props.actions.preview(false);requestAnimationFrame(()=>revealChatTurn(id))}}/>:<WorkContent resourceFiles={{scope:conversation.key,families:resources.families,replies:resources.replies,links:resources.links,onOpenLink:props.actions.answerLink,onLocateLink:fileActions.onLocateLink,onLinkAction:fileActions.onLinkAction,onOpenFile:fileActions.onOpenFile,onOpenArtifact:fileActions.onOpenArtifact,onReferenceArtifact:fileActions.onReferenceArtifact}} panel={active as 'plan'|'files'|'plugin'} work={conversation.work} files={conversation.files} panels={panels} t={props.t} onGoalStatus={()=>{const work=conversation.work;if(work?.goal)void props.goalStatus(work.rootTaskId,work.goal.status==='paused'?'active':'paused')}} onToggleTodo={index=>{const work=conversation.work;if(work)void props.toggleTodo(work.rootTaskId,index)}} onUseTodo={index=>{const todo=conversation.work?.todos[index];if(!todo)return;try{props.actions.draft(appendComposerPrompt(composerFor(view.composers,conversation.key).draft,props.t('todoPrompt')+' '+todo.title),conversation.key);props.actions.context(false);props.actions.preview(false);props.notify(props.t('todoDrafted'));requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}}} onFileOrigin={fileActions.onFileOrigin} onUseFile={fileActions.onUseFile} onInsert={insert}/>}
 {active==='tool'&&<ToolHistory recorded={!!selectedTool?.recorded} completed={selectedTool?.task.status==='succeeded'||selectedTool?.task.status==='approved'} navigation={toolNavigation(data,conversation.key,view.toolSelection)} onSelect={selection=>props.actions.tool(selection)}/>}
 </>
}

/** The details surface owns its temporary reader and returns focus to its trigger. */
function ConversationDetails({detail,task,scope,dark,disclosure,onReference,onOpenFile,onTool,onWorkCard,onNavigate,jobSections,onJob}:{jobSections:ReturnType<typeof jobPanelSummaries>;onJob:(entry:JobPanelEntry,anchor:JobPanelEntry,list:boolean)=>void;detail?:ReturnType<typeof presentChatTurn>;task?:Task;scope:string;dark:boolean;disclosure:string;onReference:UIProps['openReference'];onOpenFile:(file:ChatAttachment,source?:{taskId:string;attempt:number})=>boolean;onTool:(id:string)=>void;onWorkCard?:WorkCardHandler;onNavigate:(id:string)=>void}){
 const [file,setFile]=useState<ChatAttachment|null>(null),trigger=useRef<HTMLElement|null>(null)
 const project=detail?projectCardArtifact(detail):undefined
 const resources=task?taskMarkdownResources(task,detail?.sources):undefined
 function openResource(resource:MarkdownResource,source:HTMLElement){if(resource.kind==='attachment'){if(task&&onOpenFile(resource.file,{taskId:task.id,attempt:task.attempt}))return;trigger.current=source;setFile(resource.file)}else onReference(resource.reference,task?.id)}
 function closeResource(){setFile(null);const source=trigger.current;trigger.current=null;requestAnimationFrame(()=>{if(source?.isConnected)source.focus({preventScroll:true})})}
 return <><section className={css.previewContent} data-detail-task={task?.id} data-resource-scroll={scope+':details:'+task?.id}><div className={css.workPanel}><p>{disclosure}</p>{detail&&task&&<TaskActivity detailed groups={detail.workTrace} contributions={detail.contributions} dependencies={detail.dependencies} activity={detail.activity} machine={detail.machine} provider={detail.provider} dark={dark} onProject={project?()=>onReference(fixedArtifactReference(scope,project),task.id):undefined} resources={resources} onResource={openResource} onTool={onTool} onWorkCard={onWorkCard} collaboration={detail.collaboration} collaborationStatus={detail.collaborationStatus} onNavigate={onNavigate}/>}<JobPanelSummary sections={jobSections} onOpen={onJob}/></div></section><AttachmentPreview file={file} onClose={closeResource}/></>
}

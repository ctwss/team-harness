import {useState,useSyncExternalStore} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {PropsRenderSlots} from '@deepseek-ai/dsh-client-ui-slots'
import type {UIProps} from '../framework/ui-face'
import {composerFor} from '../framework/ui-face'
import type {Task,Snapshot,Artifact,FeedbackTarget} from '../../../../packages/demo/model'
import {isCurrentArtifact} from '../../../../packages/demo/model'
import {text} from '../../../../packages/demo/i18n'
import {conversationWork,conversationFiles,conversationKey,presentConversation,conversationTasks} from '../../../../packages/demo/chat'
import {TaskWorkspace,ReviewPanel} from './Experience'
import {Composer} from './Composer'
import {ChatTranscript} from './Chat'
import {WorkTabs,WorkContent} from './ConversationPanel'
import {ConversationTail} from './ConversationTail'
import {ConversationExtension,ConversationExtensionBoundary} from './ConversationExtension'
import {StatusTag} from './StatusTag'
import {Icon} from './Icon'
import css from './Workspace.module.css'
import {focusPreviewTrigger} from './preview-focus'

export function ConversationPage({task,data,...props}:UIProps&PropsRenderSlots<'team.conversation.extension'>&{task:Task;data:Snapshot}){
 const {actions,t,go}=props
 useSyncExternalStore(props.panels.subscribe,props.panels.getSnapshot)
 const bot=data.bots.find(b=>b.id===task.botId),machine=data.machines.find(m=>m.id===task.machineId)
 const conversation=presentConversation(data,task.id,props.panels)
 const work=conversation.work
 return <div className={css.taskPage}>
  <div className={css.taskHeader}>
   <Button className={css.headerIcon} aria-label={t('back')} title={t('back')} onClick={()=>go({page:'tasks'})}><Icon name="back" size={18}/></Button>
   <div className={css.grow}><h1 title={task.title}>{task.title}</h1><p>{bot?.name} · {machine?.name}</p></div>
   {task.pausedAt!==undefined?<span className={css.status}>{t('waitingControl')}</span>:<StatusTag status={task.status}/>}
  </div>
  <div className={css.taskScroll} data-chat-scroll><div className={css.conversationPage}>
   {task.pausedAt!==undefined&&<div className={css.error}>{t('waitingControl')} <Button onClick={()=>go({page:'machines',id:task.machineId})}>{t('machineWorkspace')}</Button></div>}
   <ChatTranscript
    key={conversation.key}
    turns={conversation.turns}
    dark={data.theme==='dark'}
    notify={props.notify}
    onEdit={prompt=>{
     actions.draft(prompt,conversation.key)
     document.querySelector<HTMLTextAreaElement>('textarea[aria-label="'+t('title')+'"]')?.focus()
    }}
    renderTail={(items,turnId)=><ConversationTail
     items={items}
     onPlan={()=>actions.workPanel('plan',task.id)}
     onRetry={id=>void props.retry(id)}
     onOpen={value=>actions.selected(value.id,task.id)}
     onApprove={value=>void props.approve(value.taskId,value.id)}
     onShare={value=>void props.share(value.id)}
     renderExtension={view=>{
      const onOpen=()=>actions.workPanel('plugin',turnId)
      const fallback=<ConversationExtension view={view} onOpen={onOpen}/>
      return <ConversationExtensionBoundary key={view.id} view={view}>
       {view.kind==='notice'?fallback:props.renderSlot('team.conversation.extension',{view,onOpen},{entryKey:view.id})??fallback}
      </ConversationExtensionBoundary>
     }}
    />}
   />
   <details className={css.taskContext}><summary>{t('taskContextPanel')}</summary><TaskWorkspace {...props} taskId={task.id}/></details>
  </div></div>
  <div className={css.taskInput}>{work?.goal&&<button className={css.goalBar} data-testid="goal-bar" data-state={work.goal.status} aria-label={t('viewGoal')} onClick={()=>actions.workPanel('plan',task.id)}><Icon name={work.goal.status==='complete'?'check':'sparkles'} size={15}/><span>{work.goal.title}</span><small>{t(work.goal.status==='active'?'goalActive':work.goal.status==='paused'?'goalPaused':'goalComplete')}</small><Icon name="chevron" size={13}/></button>}<Composer {...props} followupId={task.id}/></div>
 </div>
}

export function Preview(props:UIProps){
 const [target,setTarget]=useState<FeedbackTarget>('hero'),[tab,setTab]=useState<'implementation'|'design'|'reviewFeedback'>('implementation')
 const data=props.useData(s=>s);const route=props.useRoute(s=>s);const view=props.useStore(s=>s)
 const task=route.page==='task'?data.tasks.find(item=>item.id===route.id):undefined
 useSyncExternalStore(props.panels.subscribe,props.panels.getSnapshot)
 const work=task?conversationWork(data,task.id):undefined
 const files=task?conversationFiles(data,task.id):[]
 const selected=data.artifacts.find(item=>item.id===view.selected)
 const belongs=task&&view.selectedForTask===task.id&&selected&&conversationTasks(data,task.id).some(turn=>turn.id===selected.taskId)
 const artifact=task?belongs?selected:data.artifacts.find(item=>item.id===task.artifactId):selected
 const panelTask=task?conversationTasks(data,task.id).find(turn=>turn.id===view.panelTaskId)??task:undefined
 const panelArtifact=data.artifacts.find(item=>item.id===panelTask?.artifactId)
 const pluginPanels=panelTask?props.panels.resolve(panelTask,panelArtifact).filter(view=>view.surfaces.includes('panel')):[]
 const panel=view.workPanel==='artifact'&&!artifact&&task||view.workPanel==='plugin'&&pluginPanels.length===0?'plan':view.workPanel
 const close=()=>{props.actions.preview(false);if(view.previewStart)document.getElementById('workspace-launcher')?.focus();else if(artifact)focusPreviewTrigger(artifact.id)}
 const tabbar=<header className={css.workspaceTabbar}><div role="tablist" aria-label={props.t('deliverables')}><button role="tab" aria-selected="true" className={css.workspaceTab}><Icon name={view.previewStart?'squarePlus':'tasks'} size={15}/><span>{view.previewStart?props.t('newWorkspaceTab'):artifact?.title??task?.title}</span></button></div><Button aria-label={props.t('newWorkspaceTab')} title={props.t('newWorkspaceTab')} onClick={props.actions.workspace}><Icon name="plus" size={16}/></Button><span className={css.grow}/><Button aria-label={props.t('close')} onClick={close}><Icon name="close" size={16}/></Button></header>
 if(view.previewStart)return <>{tabbar}<div className={css.workspaceStart}><div className={css.workspaceStartContent}><span className={css.workspaceStartIcon}><Icon name="squarePlus" size={24}/></span><h2>{props.t('newWorkspaceTab')}</h2><p>{props.t('startFrom')}</p><div className={css.workspaceLaunchers}>{([{page:'artifacts',icon:'tasks',title:'workspacePreview'},{page:'machines',icon:'machines',title:'workspaceConnections'},{page:'infrastructure',icon:'infrastructure',title:'workspaceInfrastructure'},{page:'activity',icon:'activity',title:'workspaceDiscussion'}] as const).map(item=><button key={item.page} onClick={()=>{props.actions.preview(false);props.go({page:item.page})}}><Icon name={item.icon} size={19}/><span>{props.t(item.title)}</span></button>)}<button className={css.workspaceNewTask} onClick={()=>{props.actions.clear();props.go({page:'overview'})}}><Icon name="squarePlus" size={19}/><span>{props.t('workspaceNewTask')}</span></button></div></div></div></>
 if(task&&panel!=='artifact')return <>{tabbar}<WorkTabs panel={panel} artifact={artifact} panels={pluginPanels} t={props.t} onSelect={props.actions.workPanel}/><WorkContent panel={panel} work={work} files={files} panels={pluginPanels} t={props.t} onGoalStatus={()=>{if(work?.goal)void props.goalStatus(work.rootTaskId,work.goal.status==='paused'?'active':'paused')}} onInsert={value=>{const key=conversationKey(data,task.id),draft=composerFor(view.composers,key).draft;props.actions.draft(draft.trim()?draft.trimEnd()+'\n\n'+value:value,key);document.querySelector<HTMLTextAreaElement>('textarea')?.focus()}}/></>
 if(!artifact)return null
 return <>{tabbar}{task&&<WorkTabs panel={panel} artifact={artifact} panels={pluginPanels} t={props.t} onSelect={props.actions.workPanel}/>}
 <div className={css.previewTabs} role="tablist" aria-label={props.t('deliverables')}>{(['implementation','design','reviewFeedback'] as const).map(key=><button key={key} role="tab" aria-selected={tab===key} onClick={()=>setTab(key)}>{props.t(key)}</button>)}</div>
 <div className={css.previewContent}><div hidden={tab!=='implementation'}><ResultPreview key={artifact.id} artifact={artifact} selected={target} onPick={!artifact.approved&&isCurrentArtifact(data,artifact)?value=>{setTarget(value);setTab('reviewFeedback');requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('aside [data-testid="artifact-review"] textarea')?.focus())}:undefined}/></div><section hidden={tab!=='design'} className={css.design}><span className={css.eyebrow}>{props.t('design')}</span><h2>{artifact.title}</h2><p>{artifact.content}</p><div className={css.tags}><span>{props.t('archived')}</span><span>{artifact.taskId}</span></div></section><div hidden={tab!=='reviewFeedback'}><ReviewPanel key={artifact.id} {...props} artifact={artifact} target={target} onTarget={setTarget}/></div></div><footer className={css.previewFooter}><Button variant="outline" onClick={()=>props.download(artifact)}><Icon name="download" size={16}/>{props.t('download')}</Button><Button variant="primary" onClick={()=>void props.share(artifact.id)}>{props.t('share')}</Button></footer></>
}
export function ResultPreview({artifact,onPick,selected}:{artifact:Artifact;onPick?:(target:FeedbackTarget)=>void;selected?:FeedbackTarget}){
 const [clicked,setClicked]=useState(false),[annotating,setAnnotating]=useState(false)
 const picking=annotating&&!!onPick
 const headline=artifact.presentation?.headline??artifact.title,summary=artifact.presentation?.summary??text('previewSub')
 return <>{onPick&&<div className={css.annotationToolbar}><Button variant="outline" aria-pressed={annotating} onClick={()=>setAnnotating(v=>!v)}><Icon name="activity" size={15}/>{text(annotating?'previewInteraction':'annotate')}</Button>{picking&&<small>{text('selectHint')}</small>}</div>}
 <div className={css.result} data-annotating={picking}><div className={css.resultNav}><strong>ST★RLIGHT</strong><span>{text('readonly')}<Icon name="external" size={12}/></span></div><span className={css.resultPill}>DESIGN → BUILD → SHARE</span>
 {picking?<h2><button className={css.pickTitle} aria-pressed={selected==='hero'} onClick={()=>onPick?.('hero')}>{headline}</button></h2>:<h2>{headline}</h2>}
 {picking?<button className={css.pickSummary} aria-pressed={selected==='layout'} onClick={()=>onPick?.('layout')}>{summary}</button>:<p>{summary}</p>}
 <button aria-pressed={picking?selected==='action':undefined} onClick={()=>picking?onPick?.('action'):setClicked(true)}>{clicked?text('previewFeedback'):artifact.presentation?.action??text('previewAction')}<Icon name="external" size={13}/></button><div className={css.orbit}><div className={css.orbitInner}>✧</div><span>✧</span><i>◎</i></div><div className={css.resultFoot}><span>{text('design')}</span><span>{text('implementation')}</span><span>{text('shareTitle')}</span></div></div></>
}

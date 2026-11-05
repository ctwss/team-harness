import {revealChatTurn} from '../../../../../packages/demo/web-ui'
import {developmentViewState} from '../../../../../packages/demo/artifacts/view-state'
import {ContentBoundary} from './ContentBoundary'
import {lineReference,documentReference,codeReference,artifactReference,type ContextReference} from '../../../../../packages/demo/conversation/context'
import {artifactSources,conversationKey} from '../../../../../packages/demo/conversation/queries'
import type {DevelopmentAnchor} from '../../../../../packages/demo/development'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {type DocumentRange} from '../../../../../packages/demo/artifacts/content'
import {ContentDiff} from './ContentDiff'
import { useState } from 'react'
import {artifactWorkspace,type PreviewAction} from '../../../../../packages/demo/artifacts/workspace'
import { conversationTask } from '../../../../../packages/demo/collaboration'
import { conversationArtifact,conversationTasks } from '../../../../../packages/demo/conversation/queries'
import type { FeedbackTarget } from '../../../../../packages/demo/model'
import type { UIProps } from '../../framework/ui-face'
import { ReviewPanel } from '../../ui/Experience'
import { Icon } from '../../ui/Icon'
import { focusPreviewTrigger } from '../../ui/preview-focus'
import { Select } from '../../ui/Select'
import css from '../../ui/Workspace.module.css'
import { DevelopmentWorkspace } from './DevelopmentWorkspace'
import {ProjectVersionHistory} from './ProjectVersionHistory'

import { ResultPreview } from './ResultPreview'
import {ArtifactSources} from './ArtifactSources'
import {ConversationContext} from '../conversation/ConversationContext'
export function Preview(props:UIProps){
 const [mode,setMode]=useState<{key:string;kind:'review'|'diff'}>(),[target,setTarget]=useState<FeedbackTarget>('hero'),[expenseOptions,setExpenseOptions]=useState(false)
 const [versionHistory,setVersionHistory]=useState(false)
 const data=props.useData(s=>s),route=props.useRoute(s=>s),view=props.useStore(s=>s)
 const task=route.page==='task'?conversationTask(data,route.id!):undefined
 const selected=data.artifacts.find(a=>a.id===view.selected)
 const turns=task?conversationTasks(data,task.id):[]
 const belongs=task&&view.selectedForTask===task.id&&selected&&turns.some(t=>t.id===selected.taskId)
 const artifact=task?(belongs?selected:conversationArtifact(data,task.id)):selected
 const modeKey=artifact?artifact.id+':'+(view.documentSource?.request??0):''
 const review=mode?.key===modeKey&&mode.kind==='review'
 const comparing=mode?.key===modeKey&&mode.kind==='diff'
 const toggle=(kind:'review'|'diff')=>setMode(current=>current?.key===modeKey&&current.kind===kind?undefined:{key:modeKey,kind})
 const close=()=>{props.actions.preview(false);if(artifact)focusPreviewTrigger(artifact.id)}
 if(view.contextOpen)return <ConversationContext {...props}/>
 if(!artifact)return null
 const quoteReference=(create:()=>ContextReference)=>{try{const reference=create();props.actions.reference(reference,conversationKey(data,reference.taskId));if(route.page!=='task')props.go({page:'task',id:reference.taskId});requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true][aria-label="'+props.t('title')+'"]')?.focus());return true}catch(error){props.notify(error instanceof Error?error.message:String(error));return false}}
 const quote=(anchor?:DevelopmentAnchor,range?:DocumentRange,request?:string)=>quoteReference(()=>({...(range?documentReference(data,artifact,range):artifactReference(data,artifact,anchor)),...(request!==undefined?{request}:{})}))
 const {comparison,versions,previousVersion,nextVersion,capabilities,feedbackCount,actions,modes,kind}=artifactWorkspace(data,artifact)
 const expense=!!artifact.development?.expenseRelease
 const origin=()=>{if(!revealChatTurn(artifact.taskId)){props.go({page:'task',id:artifact.taskId});props.actions.preview(false)}}
 const openVersion=(id:string)=>{setVersionHistory(false);setMode(undefined);props.actions.selected(id,task?.id);requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid=development-toolbar] [aria-label=\"版本历史\"]')?.focus())}
 const performAction=(id:string)=>{
  const action=actions.find(item=>item.id===id)?.id
  if(!action)return
  const handlers:Record<PreviewAction,()=>void>={
   'copy-content':()=>{void copyBrowserText(artifact.title+'\n\n'+artifact.content).then(ok=>props.notify(props.t(ok?'contentCopied':'copyFailed')))},
   reference:()=>{quote()},download:()=>props.download(artifact),compare:()=>toggle('diff'),review:()=>toggle('review'),approve:()=>{void props.approve(artifact.taskId,artifact.id)},
  }
  handlers[action]()
 }
 return <>{expense&&<div className={css.expenseControlsToggle} data-open={expenseOptions||undefined}><button type="button" data-testid="expense-options" aria-label="成果选项" aria-expanded={expenseOptions} onClick={()=>setExpenseOptions(!expenseOptions)}>⋯</button></div>}<header className={css.workspaceTabbar} hidden={expense&&!expenseOptions}>{view.resourceTrail.length>0&&<Button aria-label={props.t('previousResource')} title={props.t('previousResource')} onClick={()=>props.actions.previousResource()}><Icon name="back" size={16}/></Button>}<strong className={css.grow}>{artifact.title}</strong>{artifact.approved&&<small>{props.t('approved')}</small>}<Select label={props.t('devVersion')} value={artifact.id} options={versions.map(a=>({id:a.id,label:'v'+a.version}))} onChange={id=>{setMode(undefined);props.actions.selected(id,task?.id)}}/><Button variant="outline" onClick={()=>void props.share(artifact.id)}>{props.t('share')}</Button><Select label={props.t('moreActions')} placeholder="⋯" value="" options={actions.map(action=>({id:action.id,label:props.t(action.label)}))} onChange={performAction}/><Button aria-label={props.t('close')} onClick={close}><Icon name="close" size={16}/></Button></header>
 {modes.length>1&&<div className={css.previewModes} hidden={expense&&!expenseOptions} role="group" aria-label={props.t('previewMode')} data-preview-mode={comparing?'diff':review?'review':'read'}><Button aria-label={props.t(review||comparing?'backToPreview':'previewRead')} aria-pressed={!review&&!comparing} onClick={()=>setMode(undefined)}><Icon name="tasks" size={14}/>{props.t('previewRead')}</Button>{modes.includes('diff')&&<Button className={css.modeButton} aria-label={props.t('compareVersion')} title={props.t('compareVersion')} aria-pressed={comparing} onClick={()=>toggle('diff')}><Icon name="activity" size={14}/>{props.t('compareVersion')}</Button>}{modes.includes('review')&&<Button className={css.modeButton} aria-label={props.t('reviewQuick')} title={props.t('reviewQuick')+(feedbackCount?' · '+feedbackCount+' '+props.t('pendingFeedback'):'')} aria-pressed={review} data-feedback-count={feedbackCount||undefined} onClick={()=>toggle('review')}><Icon name="edit" size={14}/>{props.t('reviewFeedback')}{feedbackCount>0&&<span className={css.reviewBadge} aria-hidden="true">{feedbackCount}</span>}</Button>}{review&&capabilities.canApprove&&<Button className={css.modeButton} aria-label={props.t('approveQuick')} title={props.t('approve')} onClick={()=>void props.approve(artifact.taskId,artifact.id).then(()=>requestAnimationFrame(()=>{const active=document.activeElement as HTMLElement|null;if(active&&active!==document.body&&active.isConnected)return;document.querySelector<HTMLElement>('aside[data-open=true] [role=button],aside[data-open=true] button')?.focus()}))}><Icon name="check" size={14}/></Button>}</div>}
 <div className={css.artifactProvenance} hidden={expense&&!expenseOptions} data-testid="artifact-provenance"><button onClick={origin}>{props.t('artifactOrigin')}</button><Button className={css.versionStep} aria-label={props.t('previousVersion')} title={props.t('previousVersion')} disabled={!previousVersion} onClick={()=>{if(previousVersion){setMode(undefined);props.actions.selected(previousVersion.id,task?.id)}}}><Icon name="back" size={14}/></Button><Button className={css.versionStep} aria-label={props.t('nextVersion')} title={props.t('nextVersion')} disabled={!nextVersion} onClick={()=>{if(nextVersion){setMode(undefined);props.actions.selected(nextVersion.id,task?.id)}}}><Icon name="forward" size={14}/></Button>{versions[0]?.id!==artifact.id&&<span>{props.t('historicalVersion')} · v{artifact.version} · <button className={css.latestVersion} onClick={()=>{setMode(undefined);props.actions.selected(versions[0].id,task?.id)}}>{props.t('latestVersion')} v{versions[0]?.version}</button></span>}</div>
 <ContentBoundary key={artifact.id} onFix={message=>quote(undefined,undefined,props.t('previewFixPrompt')+message)}>{comparison&&<div hidden={!comparing} className={css.previewContent} data-resource-scroll={comparing?artifact.id+':diff':undefined} {...(view.documentSource?.artifactId===artifact.id?{'data-resource-focus':true}:{})}><ContentDiff key={artifact.id} comparison={comparison} onReference={(target,line)=>{quoteReference(()=>lineReference(data,target,line))}}/></div>}{capabilities.canReview&&<div hidden={!review} className={css.previewContent} data-resource-scroll={review?artifact.id+':review':undefined} {...(view.documentSource?.artifactId===artifact.id?{'data-resource-focus':true}:{})}><ReviewPanel key={artifact.id} {...props} artifact={artifact} target={target} onTarget={setTarget}/></div>}<div className={css.previewReadingPane} hidden={review||comparing}>{kind==='development'&&artifact.development?<DevelopmentWorkspace onHistory={()=>setVersionHistory(true)} key={artifact.id} state={view.artifactViews[artifact.id]??developmentViewState(artifact.development)} onState={patch=>props.actions.artifactView(artifact,patch)} artifact={artifact} task={task} data={data} pinned={!!belongs} source={view.documentSource?.artifactId===artifact.id?view.documentSource:undefined} onReference={(anchor,request)=>quote(anchor,undefined,request)} onCodeReference={(range,request)=>{quoteReference(()=>({...codeReference(data,artifact,range),request}))}} onDevelop={(id,command)=>void props.develop(id,command,artifact.id)} onFeedback={(anchor,content)=>props.feedback(artifact.id,'layout',content,anchor)} onRevise={()=>void props.revise(artifact.id,task?.botId??'developer',task?.id)}/>:<div className={css.previewContent} data-resource-scroll={!review&&!comparing?artifact.id+':document':undefined} {...(view.documentSource?.artifactId===artifact.id?{'data-resource-focus':true}:{})}><ArtifactSources key={artifact.id} sources={artifactSources(data,artifact)} onOpen={reference=>props.openReference(reference,task?.id,true)}/><ResultPreview key={artifact.id} artifact={artifact} selected={target} source={view.documentSource?.artifactId===artifact.id?view.documentSource:undefined} onReference={(range,request)=>quote(undefined,range,request)} onPick={capabilities.canAnnotateLegacy?value=>{setTarget(value);setMode({key:modeKey,kind:'review'})}:undefined}/></div>}</div>
 </ContentBoundary>{versionHistory&&<ProjectVersionHistory versions={versions} currentId={artifact.id} onClose={()=>setVersionHistory(false)} onOpen={openVersion} commits={artifact.projectCode?.commits} allVersions={data.artifacts}/>}</>
}

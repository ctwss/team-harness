import {revealChatTurn} from '../../../../../packages/demo/web-ui'
import {developmentViewState} from '../../../../../packages/demo/artifacts/view-state'
import {ContentBoundary} from './ContentBoundary'
import {lineReference,documentReference,artifactReference,type ContextReference} from '../../../../../packages/demo/conversation/context'
import {artifactSources,conversationKey} from '../../../../../packages/demo/conversation/queries'
import type {DevelopmentAnchor} from '../../../../../packages/demo/development'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {artifactComparison,type DocumentRange} from '../../../../../packages/demo/artifacts/content'
import {ContentDiff} from './ContentDiff'
import { useState } from 'react'
import { artifactCapabilities } from '../../../../../packages/demo/artifacts/presentation'
import { conversationTask } from '../../../../../packages/demo/collaboration'
import { conversationArtifact,conversationTasks } from '../../../../../packages/demo/conversation/queries'
import type { FeedbackTarget } from '../../../../../packages/demo/model'
import { artifactVersions } from '../../../../../packages/demo/model'
import type { UIProps } from '../../framework/ui-face'
import { ReviewPanel } from '../../ui/Experience'
import { Icon } from '../../ui/Icon'
import { focusPreviewTrigger } from '../../ui/preview-focus'
import { Select } from '../../ui/Select'
import css from '../../ui/Workspace.module.css'
import { DevelopmentWorkspace } from './DevelopmentWorkspace'

import { ResultPreview } from './ResultPreview'
import {ArtifactSources} from './ArtifactSources'
import {ConversationContext} from '../conversation/ConversationContext'
export function Preview(props:UIProps){
 const [mode,setMode]=useState<{key:string;kind:'review'|'diff'}>(),[target,setTarget]=useState<FeedbackTarget>('hero')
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
 const quoteReference=(create:()=>ContextReference)=>{try{const reference=create();props.actions.reference(reference,conversationKey(data,reference.taskId));if(route.page!=='task')props.go({page:'task',id:reference.taskId});requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('textarea[aria-label="'+props.t('title')+'"]')?.focus());return true}catch(error){props.notify(error instanceof Error?error.message:String(error));return false}}
 const quote=(anchor?:DevelopmentAnchor,range?:DocumentRange,request?:string)=>quoteReference(()=>({...(range?documentReference(data,artifact,range):artifactReference(data,artifact,anchor)),...(request!==undefined?{request}:{})}))
 const comparison=artifactComparison(data,artifact)
 const versions=artifactVersions(data,artifact)
 const versionIndex=versions.findIndex(item=>item.id===artifact.id),previousVersion=versionIndex>=0?versions[versionIndex+1]:undefined,nextVersion=versionIndex>0?versions[versionIndex-1]:undefined
 const origin=()=>{if(!revealChatTurn(artifact.taskId)){props.go({page:'task',id:artifact.taskId});props.actions.preview(false)}}
 const capabilities=artifactCapabilities(data,artifact)
 const feedbackCount=data.feedback.filter(item=>item.artifactId===artifact.id&&item.status==='open').length
 return <><header className={css.workspaceTabbar}>{view.resourceTrail.length>0&&<Button aria-label={props.t('previousResource')} title={props.t('previousResource')} onClick={()=>props.actions.previousResource()}><Icon name="back" size={16}/></Button>}<strong className={css.grow}>{artifact.title}</strong>{artifact.approved&&<small>{props.t('approved')}</small>}<Select label={props.t('devVersion')} value={artifact.id} options={versions.map(a=>({id:a.id,label:'v'+a.version}))} onChange={id=>{setMode(undefined);props.actions.selected(id,task?.id)}}/><Button className={css.versionStep} aria-label={props.t('previousVersion')} title={props.t('previousVersion')} disabled={!previousVersion} onClick={()=>{if(previousVersion){setMode(undefined);props.actions.selected(previousVersion.id,task?.id)}}}><Icon name="back" size={14}/></Button><Button className={css.versionStep} aria-label={props.t('nextVersion')} title={props.t('nextVersion')} disabled={!nextVersion} onClick={()=>{if(nextVersion){setMode(undefined);props.actions.selected(nextVersion.id,task?.id)}}}><Icon name="forward" size={14}/></Button>{comparison&&<Button className={css.versionStep} aria-label={props.t('compareVersion')} title={props.t('compareVersion')} aria-pressed={comparing} onClick={()=>toggle('diff')}><Icon name="activity" size={14}/></Button>}{capabilities.canReview&&<Button className={css.versionStep} aria-label={props.t('reviewQuick')} title={props.t('reviewQuick')+(feedbackCount?' · '+feedbackCount+' '+props.t('pendingFeedback'):'')} aria-pressed={review} data-feedback-count={feedbackCount||undefined} onClick={()=>toggle('review')}><Icon name="edit" size={14}/>{feedbackCount>0&&<span className={css.reviewBadge} aria-hidden="true">{feedbackCount}</span>}</Button>}{capabilities.canApprove&&<Button className={css.versionStep} aria-label={props.t('approveQuick')} title={props.t('approve')} onClick={()=>void props.approve(artifact.taskId,artifact.id).then(()=>requestAnimationFrame(()=>{const active=document.activeElement as HTMLElement|null;if(active&&active!==document.body&&active.isConnected)return;document.querySelector<HTMLElement>('aside[data-open=true] [role=button],aside[data-open=true] button')?.focus()}))}><Icon name="check" size={14}/></Button>}<Button variant="outline" onClick={()=>void props.share(artifact.id)}>{props.t('share')}</Button><Select label={props.t('moreActions')} placeholder="⋯" value="" options={[{id:'copy-content',label:props.t('copyContent')},{id:'reference',label:props.t('referenceToChat')},{id:'download',label:props.t('download')},...(comparison?[{id:'compare',label:props.t('compareVersion')}]:[]),...(capabilities.canReview?[{id:'review',label:props.t('reviewFeedback')},...(capabilities.canApprove?[{id:'approve',label:props.t('approve')}]:[])]:[])]} onChange={id=>{if(id==='copy-content')void copyBrowserText(artifact.title+'\n\n'+artifact.content).then(ok=>props.notify(props.t(ok?'contentCopied':'copyFailed')));else if(id==='reference')quote();else if(id==='download')props.download(artifact);else if(id==='compare')toggle('diff');else if(id==='review')toggle('review');else void props.approve(artifact.taskId,artifact.id)}}/><Button aria-label={props.t('close')} onClick={close}><Icon name="close" size={16}/></Button></header>
 <div className={css.artifactProvenance} data-testid="artifact-provenance"><button onClick={origin}>{props.t('artifactOrigin')}</button>{versions[0]?.id!==artifact.id&&<span>{props.t('historicalVersion')} · v{artifact.version} · <button className={css.latestVersion} onClick={()=>{setMode(undefined);props.actions.selected(versions[0].id,task?.id)}}>{props.t('latestVersion')} v{versions[0]?.version}</button></span>}</div>
 <ContentBoundary key={artifact.id} onFix={message=>quote(undefined,undefined,props.t('previewFixPrompt')+message)}>{comparison&&comparing?<div className={css.previewContent} data-resource-scroll={artifact.id+(comparing?':diff':review?':review':':document')} {...(view.documentSource?.artifactId===artifact.id?{'data-resource-focus':true}:{})}><Button onClick={()=>setMode(undefined)}>{props.t('backToPreview')}</Button><ContentDiff key={artifact.id} comparison={comparison} onReference={(target,line)=>{quoteReference(()=>lineReference(data,target,line))}}/></div>:review?<div className={css.previewContent} data-resource-scroll={artifact.id+(comparing?':diff':review?':review':':document')} {...(view.documentSource?.artifactId===artifact.id?{'data-resource-focus':true}:{})}><ReviewPanel key={artifact.id} {...props} artifact={artifact} target={target} onTarget={setTarget}/></div>:artifact.development?<DevelopmentWorkspace key={artifact.id} state={view.artifactViews[artifact.id]??developmentViewState(artifact.development)} onState={patch=>props.actions.artifactView(artifact,patch)} artifact={artifact} task={task} data={data} pinned={!!belongs} source={view.documentSource?.artifactId===artifact.id?view.documentSource:undefined} onReference={(anchor,request)=>quote(anchor,undefined,request)} onDevelop={(id,command)=>void props.develop(id,command,artifact.id)} onFeedback={(anchor,content)=>props.feedback(artifact.id,'layout',content,anchor)} onRevise={()=>void props.revise(artifact.id,task?.botId??'developer',task?.id)}/>:<div className={css.previewContent} data-resource-scroll={artifact.id+(comparing?':diff':review?':review':':document')} {...(view.documentSource?.artifactId===artifact.id?{'data-resource-focus':true}:{})}><ArtifactSources key={artifact.id} sources={artifactSources(data,artifact)} onOpen={reference=>props.openReference(reference,task?.id,true)}/><ResultPreview key={artifact.id} artifact={artifact} selected={target} source={view.documentSource?.artifactId===artifact.id?view.documentSource:undefined} onReference={(range,request)=>quote(undefined,range,request)} onPick={capabilities.canAnnotateLegacy?value=>{setTarget(value);setMode({key:modeKey,kind:'review'})}:undefined}/></div>}
 </ContentBoundary></>
}

import {developmentViewState} from '../../../../../packages/demo/artifacts/view-state'
import {documentReference,artifactReference} from '../../../../../packages/demo/conversation/context'
import {conversationKey} from '../../../../../packages/demo/conversation/queries'
import type {DevelopmentAnchor} from '../../../../../packages/demo/development'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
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
 const quote=(anchor?:DevelopmentAnchor,range?:DocumentRange)=>{try{const key=conversationKey(data,artifact.taskId);props.actions.reference(range?documentReference(data,artifact,range):artifactReference(data,artifact,anchor),key);if(route.page!=='task')props.go({page:'task',id:artifact.taskId});requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('textarea[aria-label="'+props.t('title')+'"]')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}}
 const comparison=artifactComparison(data,artifact)
 const versions=artifactVersions(data,artifact)
 const capabilities=artifactCapabilities(data,artifact)
 return <><header className={css.workspaceTabbar}><strong className={css.grow}>{artifact.title}</strong>{artifact.approved&&<small>{props.t('approved')}</small>}<Select label={props.t('devVersion')} value={artifact.id} options={versions.map(a=>({id:a.id,label:'v'+a.version}))} onChange={id=>{setMode(undefined);props.actions.selected(id,task?.id)}}/><Button variant="outline" onClick={()=>void props.share(artifact.id)}>{props.t('share')}</Button><Select label={props.t('moreActions')} placeholder="⋯" value="" options={[{id:'reference',label:props.t('referenceToChat')},{id:'download',label:props.t('download')},...(comparison?[{id:'compare',label:props.t('compareVersion')}]:[]),...(capabilities.canReview?[{id:'review',label:props.t('reviewFeedback')},...(capabilities.canApprove?[{id:'approve',label:props.t('approve')}]:[])]:[])]} onChange={id=>{if(id==='reference')quote();else if(id==='download')props.download(artifact);else if(id==='compare')toggle('diff');else if(id==='review')toggle('review');else void props.approve(artifact.taskId,artifact.id)}}/><Button aria-label={props.t('close')} onClick={close}><Icon name="close" size={16}/></Button></header>
 {comparison&&comparing?<div className={css.previewContent}><Button onClick={()=>setMode(undefined)}>{props.t('backToPreview')}</Button><ContentDiff comparison={comparison}/></div>:review?<div className={css.previewContent}><ReviewPanel key={artifact.id} {...props} artifact={artifact} target={target} onTarget={setTarget}/></div>:artifact.development?<DevelopmentWorkspace key={artifact.id} state={view.artifactViews[artifact.id]??developmentViewState(artifact.development)} onState={patch=>props.actions.artifactView(artifact,patch)} artifact={artifact} task={task} data={data} pinned={!!belongs} onReference={quote} onDevelop={(id,command)=>void props.develop(id,command,artifact.id)} onFeedback={(anchor,content)=>props.feedback(artifact.id,'layout',content,anchor)} onRevise={()=>void props.revise(artifact.id,task?.botId??'developer',task?.id)}/>:<div className={css.previewContent}><ResultPreview key={artifact.id} artifact={artifact} selected={target} source={view.documentSource?.artifactId===artifact.id?view.documentSource:undefined} onReference={range=>quote(undefined,range)} onPick={capabilities.canAnnotateLegacy?value=>{setTarget(value);setMode({key:modeKey,kind:'review'})}:undefined}/></div>}
 </>
}

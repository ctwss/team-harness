import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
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
export function Preview(props:UIProps){
 const [reviewId,setReviewId]=useState(''),[target,setTarget]=useState<FeedbackTarget>('hero')
 const data=props.useData(s=>s),route=props.useRoute(s=>s),view=props.useStore(s=>s)
 const task=route.page==='task'?conversationTask(data,route.id!):undefined
 const selected=data.artifacts.find(a=>a.id===view.selected)
 const turns=task?conversationTasks(data,task.id):[]
 const belongs=task&&view.selectedForTask===task.id&&selected&&turns.some(t=>t.id===selected.taskId)
 const artifact=task?(belongs?selected:conversationArtifact(data,task.id)):selected
 const review=!!artifact&&reviewId===artifact.id
 const close=()=>{props.actions.preview(false);if(artifact)focusPreviewTrigger(artifact.id)}
 if(!artifact)return null
 const versions=artifactVersions(data,artifact)
 const capabilities=artifactCapabilities(data,artifact)
 return <><header className={css.workspaceTabbar}><strong className={css.grow}>{artifact.title}</strong>{artifact.approved&&<small>{props.t('approved')}</small>}<Select label={props.t('devVersion')} value={artifact.id} options={versions.map(a=>({id:a.id,label:'v'+a.version}))} onChange={id=>{setReviewId('');props.actions.selected(id,task?.id)}}/><Button variant="outline" onClick={()=>void props.share(artifact.id)}>{props.t('share')}</Button><Select label={props.t('moreActions')} placeholder="⋯" value="" options={[{id:'download',label:props.t('download')},...(capabilities.canReview?[{id:'review',label:props.t('reviewFeedback')},...(capabilities.canApprove?[{id:'approve',label:props.t('approve')}]:[])]:[])]} onChange={id=>{if(id==='download')props.download(artifact);else if(id==='review')setReviewId(id=>id===artifact.id?'':artifact.id);else void props.approve(artifact.taskId,artifact.id)}}/><Button aria-label={props.t('close')} onClick={close}><Icon name="close" size={16}/></Button></header>
 {review?<div className={css.previewContent}><ReviewPanel key={artifact.id} {...props} artifact={artifact} target={target} onTarget={setTarget}/></div>:artifact.development?<DevelopmentWorkspace key={artifact.id} artifact={artifact} task={task} data={data} pinned={!!belongs} onDevelop={(id,command)=>void props.develop(id,command)} onFeedback={(anchor,content)=>props.feedback(artifact.id,'layout',content,anchor)} onRevise={()=>void props.revise(artifact.id,task?.botId??'developer',task?.id)}/>:<div className={css.previewContent}><ResultPreview key={artifact.id} artifact={artifact} selected={target} onPick={capabilities.canAnnotateLegacy?value=>{setTarget(value);setReviewId(artifact.id)}:undefined}/></div>}
 </>
}

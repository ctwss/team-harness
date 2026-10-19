import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { useState } from 'react'
import { text } from '../../../../../packages/demo/i18n'
import type { Artifact,FeedbackTarget } from '../../../../../packages/demo/model'
import { Icon } from '../../ui/Icon'
import css from '../../ui/Workspace.module.css'
import {DocumentPreview} from './DocumentPreview'
import type {DocumentRange} from '../../../../../packages/demo/artifacts/content'
import { DevelopmentApp } from './DevelopmentApp'

export function ResultPreview({artifact,onPick,selected,onReference,source}:{artifact:Artifact;onPick?:(target:FeedbackTarget)=>void;selected?:FeedbackTarget;onReference?:(range:DocumentRange,request?:string)=>void;source?:{range:DocumentRange;request:number}}){
 return artifact.development?<DevelopmentApp development={artifact.development}/>:!artifact.presentation?<DocumentPreview content={artifact.content} onReference={onReference} source={source}/>:<LegacyResultPreview artifact={artifact} onPick={onPick} selected={selected}/>
}

function LegacyResultPreview({artifact,onPick,selected}:{artifact:Artifact;onPick?:(target:FeedbackTarget)=>void;selected?:FeedbackTarget}){
 const [clicked,setClicked]=useState(false),[annotating,setAnnotating]=useState(false)
 const picking=annotating&&!!onPick
 const headline=artifact.presentation?.headline??artifact.title,summary=artifact.presentation?.summary??text('previewSub')
 return <>{onPick&&<div className={css.annotationToolbar}><Button variant="outline" aria-pressed={annotating} onClick={()=>setAnnotating(v=>!v)}><Icon name="activity" size={15}/>{text(annotating?'previewInteraction':'annotate')}</Button>{picking&&<small>{text('selectHint')}</small>}</div>}
 <div className={css.result} data-annotating={picking}><div className={css.resultNav}><strong>ST★RLIGHT</strong><span>{text('readonly')}<Icon name="external" size={12}/></span></div><span className={css.resultPill}>DESIGN → BUILD → SHARE</span>
 {picking?<h2><button className={css.pickTitle} aria-pressed={selected==='hero'} onClick={()=>onPick?.('hero')}>{headline}</button></h2>:<h2>{headline}</h2>}
 {picking?<button className={css.pickSummary} aria-pressed={selected==='layout'} onClick={()=>onPick?.('layout')}>{summary}</button>:<p>{summary}</p>}
 <button aria-pressed={picking?selected==='action':undefined} onClick={()=>picking?onPick?.('action'):setClicked(true)}>{clicked?text('previewFeedback'):artifact.presentation?.action??text('previewAction')}<Icon name="external" size={13}/></button><div className={css.orbit}><div className={css.orbitInner}>✧</div><span>✧</span><i>◎</i></div><div className={css.resultFoot}><span>{text('design')}</span><span>{text('implementation')}</span><span>{text('shareTitle')}</span></div></div></>
}

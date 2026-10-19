import {useLayoutEffect,useRef,useState,type RefObject} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Artifact} from '../../../../../packages/demo/model'
import {acceptedComment,commentDraft,type DevelopmentViewState} from '../../../../../packages/demo/artifacts/view-state'
import {anchorLabel,type DevelopmentAnchor} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Development.module.css'

export function DevelopmentComment({artifact,anchor,state,inputRef,onState,onFeedback,editable,onQueue}:{onQueue:(request:string)=>void;editable:boolean;artifact:Artifact;anchor:DevelopmentAnchor;state:DevelopmentViewState;inputRef:RefObject<HTMLTextAreaElement>;onState:(patch:Partial<DevelopmentViewState>)=>void;onFeedback:(anchor:DevelopmentAnchor,content:string)=>Promise<boolean|undefined>}){
 const draft=commentDraft(state)
 const [saving,setSaving]=useState(false),pending=useRef(false),current=useRef(state),alive=useRef(true)
 useLayoutEffect(()=>{current.current=state},[state])
 useLayoutEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 const save=async()=>{
  if(!editable||pending.current||!draft.trim())return
  pending.current=true;setSaving(true)
  try{if(await onFeedback(anchor,draft)&&alive.current)onState(acceptedComment(current.current,anchor,draft))}
  finally{pending.current=false;if(alive.current)setSaving(false)}
 }
 return <section className={css.commentEditor} data-testid="development-comment">
  <div><Icon name="activity" size={15}/><strong>{anchorLabel(anchor)}</strong><span>v{artifact.version}</span><button aria-label={t('close')} onClick={()=>onState({anchor:undefined})}><Icon name="close" size={15}/></button></div>
  <textarea readOnly={!editable} ref={inputRef} aria-label={t('devFeedback')} placeholder={t('devFeedbackPlaceholder')} maxLength={2000} value={draft} onChange={e=>onState({commentDrafts:{...state.commentDrafts,[anchor.element]:e.target.value}})}/>
  {editable&&<Button disabled={saving||!draft.trim()||draft.length>1000} onClick={()=>onQueue(draft)}>{t('queueChange')}</Button>}
  {editable?<Button variant="primary" disabled={saving||!draft.trim()} onClick={()=>void save()}>{t('saveFeedback')}</Button>:<p className={css.statusNote}>{t('devVersionReadonly')}</p>}
 </section>
}

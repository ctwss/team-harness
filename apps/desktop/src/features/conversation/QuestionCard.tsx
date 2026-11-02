import {questionDrafts,useQuestionDraft} from './question-drafts'
import {SecretRequestCard} from './SecretRequestCard'
import {DataControlCard} from './DataControlCard'
import {TouchpointCard} from './TouchpointCard'
import {TerminalConfirmation} from './TerminalConfirmation'
import {useLayoutEffect,useRef,useState,type RefObject} from 'react'
import {approvalIcon,approvalTitle,questionCardPresentation,questionResponseText,type TaskQuestion} from '../../../../../packages/demo/conversation/question'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {QueueCard} from './QueueCard'
import {ChatMarkdown} from './ChatMarkdown'
import css from './QuestionCard.module.css'

function QuestionPreview({preview,onPreview}:{preview:NonNullable<TaskQuestion['preview']>;onPreview:()=>void}){
 return <div role="button" tabIndex={0} aria-label={t('open')+' '+preview.title} className="th-question-preview th-question-preview-button" data-testid="question-preview" onClick={onPreview} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onPreview()}}}><span className={'th-question-preview-heading '+css.previewHeading}><svg className={css.documentIcon} viewBox="0 0 20 22" aria-hidden="true"><path fill="#527ee3" d="M2 0h11l7 7v13a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2Z"/><path fill="#a7c3f2" d="M13 0v5a2 2 0 0 0 2 2h5Z"/><path fill="#fff" d="M5 10h3v1H5zm5 0h2v1h-2zm-5 3h10v1H5zm0 3h10v1H5z"/></svg>{preview.title}</span><div className={'th-question-preview-excerpt '+css.previewExcerpt} aria-hidden="true" {...{inert:''}}><ChatMarkdown text={preview.excerpt}/></div></div>
}

function ImmediateAnswer({question,root,onPreview}:{question:TaskQuestion;root:RefObject<HTMLElement>;onPreview:()=>void}){
 const selected=new Set(question.response?.selected??[])
 return <section ref={root} className="th-question th-question-answered th-question-recorded" data-testid="question-answered" tabIndex={-1}>
  <details><summary><Icon name="activity" size={16}/><span>{t('questionHasQuestion')}</span><span>{t(question.options.length?'questionShowOptions':'questionShowAnswer')}</span><Icon name="down" size={13}/></summary>
   <div className="th-question-recorded-body">{question.introduction&&<p>{question.introduction}</p>}<div className="th-question-prompt"><ChatMarkdown text={question.prompt}/></div>{question.preview&&<QuestionPreview preview={question.preview} onPreview={onPreview}/>}
    <div className="th-question-options">{question.options.map(option=><div key={option.id} className="th-question-option" data-selected={selected.has(option.id)}>{option.label}</div>)}</div>
    {question.response?.text&&<textarea className={'th-question-note '+css.questionNote} rows={1} aria-label={t(question.options.length?'questionOtherIdeas':'questionYourAnswer')} value={question.response.text} readOnly/>}
   </div>
  </details>{!question.replyInNextTurn&&<div className="th-question-reply">{questionResponseText(question)}</div>}
 </section>
}

function ApprovalDetails({question}:{question:TaskQuestion}){
 const approval=question.approval!
 if(approval.kind==='data-control'||approval.kind==='touchpoint')return null
 return <><p>{question.prompt}</p>{approval.kind==='manus-api'?<><strong>{t('approvalApiActions')}</strong><ul>{approval.actions.map(action=><li key={action}>{action}</li>)}</ul><p>{approval.description}</p></>:approval.kind==='media'?<><p>{approval.description}</p>{question.response?.selected[0]==='allow'&&<ul><li>{t('approvalMediaRights')}</li><li>{t('approvalMediaTerms')}</li></ul>}</>:<dl><div><dt>{t('approvalDevice')}</dt><dd>{approval.device}</dd></div><div><dt>{t('approvalTarget')}</dt><dd>{approval.target}</dd></div>{approval.purpose&&<div><dt>{t('approvalPurpose')}</dt><dd>{approval.purpose}</dd></div>}</dl>}</>
}
function ApprovalCard({question,active,root,submitting,selected,storageError,submissionError,onChoose}:{question:TaskQuestion;active:boolean;root:RefObject<HTMLElement>;submitting:boolean;selected:string[];storageError:boolean;submissionError:boolean;onChoose:(id:string,acknowledgements?:string[])=>void}){
 const approval=question.approval!,title=approvalTitle(approval.kind),result=question.response?.selected[0]
 const [rights,setRights]=useState(false),[terms,setTerms]=useState(false)
 return <section ref={root} className="th-approval" data-testid="approval-card" data-approval-id={question.id} data-question-id={!result&&active?question.id:undefined} data-status={result??(active?'pending':'ended')} aria-busy={submitting} tabIndex={-1}>
  {result?<details><summary><Icon name={approvalIcon(approval.kind)} size={16}/><span>{title}</span><small>{t(result==='allow'?'approvalAllowed':'approvalDenied')}</small><Icon name="down" size={14}/></summary><ApprovalDetails question={question}/></details>:<><header><Icon name={approvalIcon(approval.kind)} size={16}/><strong>{title}</strong></header><ApprovalDetails question={question}/>{active&&approval.kind==='media'&&<fieldset className="th-approval-checks"><label className="th-approval-check-label"><input className="th-approval-check-input" type="checkbox" checked={rights} disabled={submitting} onChange={event=>setRights(event.target.checked)}/>{t('approvalMediaRights')}</label><label className="th-approval-check-label"><input className="th-approval-check-input" type="checkbox" checked={terms} disabled={submitting} onChange={event=>setTerms(event.target.checked)}/>{t('approvalMediaTerms')}</label></fieldset>}{active?<div className="th-approval-actions">{[...question.options].reverse().map(option=><button key={option.id} className="th-approval-choice" data-approval-choice={option.id} type="button" disabled={submitting||approval.kind==='media'&&option.id==='allow'&&(!rights||!terms)} onClick={()=>onChoose(option.id,approval.kind==='media'&&option.id==='allow'?['media-rights','media-terms']:undefined)}>{submitting&&selected[0]===option.id?t('questionSubmitting'):option.label}</button>)}</div>:<p>{t('approvalEnded')}</p>}</>}
  <p className="th-approval-mock">{t('approvalMock')}</p>{active&&!result&&submissionError&&<p role="alert">{t(approval.kind==='media'?'approvalMediaSubmitError':'approvalSubmitError')}</p>}{storageError&&<p role="status">{t('composerStorageError')}</p>}
 </section>
}

export function QuestionCard({question,active,onAnswer,onPreview,onExplain}:{question:TaskQuestion;active:boolean;onAnswer:(selected:string[],note:string)=>Promise<boolean|undefined>;onPreview:()=>void;onExplain:(prompt:string)=>void}){
 const {selected,note,submitting,storageError,submissionError}=useQuestionDraft(question)
 const root=useRef<HTMLElement>(null),noteInput=useRef<HTMLTextAreaElement>(null),selection=new Set(selected),rich=questionCardPresentation(question)
 useLayoutEffect(()=>{if(!active||document.activeElement!==noteInput.current)return;const frame=requestAnimationFrame(()=>{if(document.activeElement===noteInput.current)noteInput.current?.form?.scrollIntoView({block:'end',inline:'nearest'})});return()=>cancelAnimationFrame(frame)},[active,note])
 function choose(id:string,acknowledgements?:string[]){void questionDrafts.choose(question,id,onAnswer,acknowledgements).then(ok=>{if(ok&&(question.approval||question.secret))requestAnimationFrame(()=>{if(question.approval?.kind==='data-control'||question.approval?.kind==='touchpoint'||question.terminalConfirmation)document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus({preventScroll:true});else root.current?.focus({preventScroll:true})})})}
 async function submit(){const current=questionDrafts.get(question);if(current.submitting||!current.selected.length&&!current.note.trim())return;const ok=await questionDrafts.submit(question,onAnswer);if(ok)requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}
 if(question.queue)return <QueueCard question={question} active={active} submitting={submitting} onChoose={choose}/>
 if(question.secret)return <SecretRequestCard question={question} active={active} root={root} submitting={submitting} onChoose={choose}/>
 if(question.approval?.kind==='data-control')return <DataControlCard question={question} active={active} submitting={submitting} onChoose={choose}/>
 if(question.approval?.kind==='touchpoint')return <TouchpointCard question={question} active={active} submitting={submitting} onChoose={choose}/>
 if(question.terminalConfirmation)return <TerminalConfirmation question={question} active={active} submitting={submitting} onChoose={choose} onExplain={onExplain}/>
 if(question.approval)return <ApprovalCard question={question} active={active} root={root} submitting={submitting} selected={selected} storageError={storageError} submissionError={submissionError} onChoose={choose}/>
 if(question.response&&rich)return <ImmediateAnswer question={question} root={root} onPreview={onPreview}/>
 if(question.response)return <section ref={root} className="th-question th-question-answered" data-testid="question-answered" tabIndex={-1}><details><summary><Icon name="check" size={16}/><span>{t('questionAnswered')}</span><Icon name="down" size={13}/></summary><p>{questionResponseText(question)}</p></details></section>
 if(!active)return <p className="th-question-ended">{t('questionStopped')}</p>
 return <section ref={root} className="th-question" data-testid="question-card" data-question-id={question.id} data-question-mode={question.presentation??(question.selectSends?'immediate':undefined)} aria-label={t('waitingAnswer')}>
  <div className="th-question-heading"><Icon name="activity" size={18}/><span>{rich?t('questionHasQuestion'):question.prompt}</span>{rich&&question.multiple&&<small>{t('questionMultiHint')}</small>}</div>
  {rich&&<>{question.introduction&&<p>{question.introduction}</p>}<div className="th-question-prompt"><ChatMarkdown text={question.prompt}/></div>{question.preview&&<QuestionPreview preview={question.preview} onPreview={onPreview}/>}</>}
  {!rich&&question.options.length>0&&<p className="th-question-hint">{t(question.multiple?'questionMultiple':'questionSingle')}</p>}
  <form className={rich?css.questionForm:undefined} onSubmit={event=>{event.preventDefault();void submit()}}>
  <div className="th-question-options" role="group" aria-label={question.prompt}>{question.options.map(option=><button key={option.id} type="button" className="th-question-option" aria-pressed={selection.has(option.id)} disabled={submitting} onClick={()=>choose(option.id)}><span className="th-question-check" data-multiple={question.multiple}>{selection.has(option.id)&&<Icon name="check" size={12}/>}</span><span><strong>{option.label}</strong>{option.description&&<small>{option.description}</small>}</span></button>)}</div>
  {rich?<textarea ref={noteInput} className={'th-question-note '+css.questionNote} rows={1} aria-label={t(question.options.length?'questionOtherIdeas':'questionYourAnswer')} placeholder={t(question.options.length?'questionOtherIdeas':'questionYourAnswer')} maxLength={1000} value={note} disabled={submitting} onChange={event=>questionDrafts.set(question,{note:event.target.value})} onKeyDown={event=>{if(event.key!=='Enter'||event.shiftKey||event.nativeEvent.isComposing)return;event.preventDefault();event.stopPropagation();if(!event.repeat)void submit()}}/>:<details className="th-question-supplement"><summary>{t('questionSupplement')}</summary><textarea className="th-question-note" aria-label={t('questionOptional')} placeholder={t('questionOptional')} maxLength={1000} value={note} disabled={submitting} onChange={event=>questionDrafts.set(question,{note:event.target.value})}/></details>}
   <div className="th-question-footer"><span role="status">{submissionError?t('questionSubmitError'):storageError?t('composerStorageError'):''}</span><button type="submit" className="th-workspace-primary" disabled={submitting||!selected.length&&!note.trim()}>{t(submitting?'questionSubmitting':rich?'questionSend':'questionAnswer')}{!rich&&<Icon name="forward" size={15}/>}</button></div>
  </form>
 </section>
}

import {questionDrafts,useQuestionDraft} from './question-drafts'
import {useRef} from 'react'
import {questionResponseText,type TaskQuestion} from '../../../../../packages/demo/conversation/question'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function QuestionCard({question,active,onAnswer}:{question:TaskQuestion;active:boolean;onAnswer:(selected:string[],note:string)=>Promise<boolean|undefined>}){
 const {selected,note,submitting,storageError}=useQuestionDraft(question)
 const root=useRef<HTMLElement>(null),selection=new Set(selected)
 function choose(id:string){questionDrafts.set(question,{selected:selected.includes(id)?selected.filter(value=>value!==id):question.multiple?[...selected,id]:[id]})}
 if(question.response)return <section ref={root} className="th-question th-question-answered" data-testid="question-answered" tabIndex={-1}><details><summary><Icon name="check" size={16}/><span>{t('questionAnswered')}</span><Icon name="down" size={13}/></summary><p>{questionResponseText(question)}</p></details></section>
 if(!active)return <p className="th-question-ended">{t('questionStopped')}</p>
 return <section ref={root} className="th-question" data-testid="question-card" data-question-id={question.id} aria-label={t('waitingAnswer')}>
  <div className="th-question-heading"><Icon name="activity" size={18}/><span>{question.prompt}</span></div>
  {question.options.length>0&&<p className="th-question-hint">{t(question.multiple?'questionMultiple':'questionSingle')}</p>}
  <form onSubmit={async event=>{event.preventDefault();if(submitting||!selected.length&&!note.trim())return;const ok=await questionDrafts.submit(question,onAnswer);if(ok)requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}}>
   <div className="th-question-options" role="group" aria-label={question.prompt}>{question.options.map(option=><button key={option.id} type="button" className="th-question-option" aria-pressed={selection.has(option.id)} disabled={submitting} onClick={()=>choose(option.id)}><span className="th-question-check" data-multiple={question.multiple}>{selection.has(option.id)&&<Icon name="check" size={12}/>}</span><span><strong>{option.label}</strong>{option.description&&<small>{option.description}</small>}</span></button>)}</div>
   <details className="th-question-supplement"><summary>{t('questionSupplement')}</summary><textarea className="th-question-note" aria-label={t('questionOptional')} placeholder={t('questionOptional')} maxLength={1000} value={note} disabled={submitting} onChange={event=>questionDrafts.set(question,{note:event.target.value})}/></details>
   <div className="th-question-footer"><span role="status">{storageError?t('composerStorageError'):''}</span><button type="submit" className="th-workspace-primary" disabled={submitting||!selected.length&&!note.trim()}>{t(submitting?'questionSubmitting':'questionAnswer')}<Icon name="forward" size={15}/></button></div>
  </form>
 </section>
}

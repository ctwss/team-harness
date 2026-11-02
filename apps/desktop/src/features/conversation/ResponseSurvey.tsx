import {useEffect,useRef,useState} from 'react'
import {surveyIssues,surveyIssueLabels,type ResponseSurvey as Survey,type SurveyCommand,type SurveyIssue,type SurveyScore} from '../../../../../packages/demo/conversation/response-survey'
import {text as t} from '../../../../../packages/demo/i18n'

export function ResponseSurvey({survey,onAction}:{survey:Survey;onAction:(command:SurveyCommand)=>Promise<boolean|undefined>}){
 const [issue,setIssue]=useState<SurveyIssue>(),[comment,setComment]=useState(''),[allow,setAllow]=useState(survey.allowCollectInfo),[busy,setBusy]=useState(false),alive=useRef(true),pending=useRef(false)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 async function perform(command:SurveyCommand){if(pending.current)return;pending.current=true;setBusy(true);try{await onAction(command)}finally{pending.current=false;if(alive.current)setBusy(false)}}
 const stars=<div className="th-survey-stars" role="group" aria-label={t(survey.score?'surveyTitle':'surveyTitleDesktop')}>{([1,2,3,4,5] as SurveyScore[]).map(score=><button type="button" key={score} aria-label={t('surveyRate').replace('{count}',String(score))} aria-pressed={survey.score===score} data-survey-score={score} disabled={busy} onClick={()=>void perform({kind:'rate',score})}><span aria-hidden="true" data-filled={!!survey.score&&score<=survey.score}>★</span></button>)}</div>
 if(!survey.score)return <section className="th-response-survey th-survey-offered" data-testid="response-survey"><span>{t('surveyTitleDesktop')}</span>{stars}</section>
 return <section className="th-response-survey" data-testid="response-survey"><header><strong>{t('surveyTitle')}</strong>{stars}</header>
  {survey.score<=3&&<label>{t('surveyIssue')}<select aria-label={t('surveyIssue')} value={issue??''} disabled={busy} onChange={event=>setIssue(event.target.value as SurveyIssue||undefined)}><option value="">{t('questionOptional')}</option>{surveyIssues.map(value=><option key={value} value={value}>{t(surveyIssueLabels[value])}</option>)}</select></label>}
  <label>{t('surveyComment')}<textarea aria-label={t('surveyComment')} maxLength={2000} value={comment} disabled={busy} onChange={event=>setComment(event.target.value)}/></label>
  <div className="th-survey-footer"><label><input type="checkbox" checked={allow} disabled={busy} onChange={event=>setAllow(event.target.checked)}/>{t('responseCollect')}</label><button type="button" disabled={busy} onClick={()=>void perform({kind:'skip'})}>{t('surveySkip')}</button><button type="button" className="th-survey-submit" disabled={busy} onClick={()=>void perform({kind:'submit',...((survey.score??0)<=3&&issue?{issue}:{}),comment,allowCollectInfo:allow})}>{t('surveySubmit')}</button></div><small>{t('responseFeedbackMock')}</small>
 </section>
}

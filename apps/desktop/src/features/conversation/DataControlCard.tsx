import {useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {TaskQuestion} from '../../../../../packages/demo/conversation/question'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function DataControlCard({question,active,submitting,onChoose}:{question:TaskQuestion;active:boolean;submitting:boolean;onChoose:(id:string)=>void}){
 const [open,setOpen]=useState(false),request=question.approval
 if(!request||request.kind!=='data-control'||!active||question.response)return null
 const detail=request.detail
 return <><section id={'question-'+question.id} className="th-data-control" data-testid="data-control-card" data-question-id={question.id} tabIndex={-1}><div className="th-data-control-summary"><Icon name="info" size={16}/><p><strong>{request.source}</strong> · {t(request.sourceType==='tool'?'dataControlTool':'dataControlConnector')}<br/>{t('dataControlRequired')}：{request.requiredLevel}{request.currentLevel&&<> · {t('dataControlCurrent')}：{request.currentLevel}</>}</p></div><p className="th-data-control-prompt">{question.prompt}</p>{detail&&<p className="th-data-control-excerpt">{detail.content}</p>}<small>{t('dataControlMock')}</small><div className="th-data-control-actions"><button type="button" data-data-control="deny" disabled={submitting} onClick={()=>onChoose('deny')}>{t('dataControlSkip')}</button>{detail&&<button type="button" data-data-control="details" disabled={submitting} onClick={()=>setOpen(true)}>{t('dataControlDetail')}</button>}<button type="button" data-data-control="allow" disabled={submitting} onClick={()=>onChoose('allow')}>{t('dataControlAccept')}</button></div></section>
  {detail&&<Modal open={open} title={detail.filename??t('dataControlDetailTitle')} onClose={()=>setOpen(false)} headless backdropBlur={false} className="th-data-control-dialog"><h2>{detail.filename??t('dataControlDetailTitle')}</h2><pre data-data-control-content>{detail.content}</pre><small>{t('dataControlMock')}</small><div className="th-data-control-actions"><button type="button" onClick={()=>setOpen(false)}>{t('calendarCancel')}</button><button type="button" data-data-control-modal-allow disabled={submitting} onClick={()=>{setOpen(false);onChoose('allow')}}>{t('dataControlAccept')}</button></div></Modal>}
 </>
}

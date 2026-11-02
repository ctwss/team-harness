import {useState,type RefObject} from 'react'
import type {TaskQuestion} from '../../../../../packages/demo/conversation/question'
import {secretAcknowledgement} from '../../../../../packages/demo/conversation/question'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function SecretRequestCard({question,active,root,submitting,onChoose}:{question:TaskQuestion;active:boolean;root:RefObject<HTMLElement>;submitting:boolean;onChoose:(id:string,acknowledgements?:string[])=>void}){
 const [checked,setChecked]=useState<string[]>([]),secret=question.secret!
 const result=question.response?.selected[0],finished=!!result
 const resultLabel=secret.result==='failed'?'secretFailed':result==='deny'?'secretRejected':'secretComplete'
 const pending=secret.stage==='pending',partial=checked.length>0&&checked.length<secret.keys.length
 const importValues=()=>setChecked([...secret.keys])
 return <section ref={root} tabIndex={-1} className="th-secret-request" data-testid="secret-request" data-question-id={question.id} data-secret-stage={finished?secret.result??(result==='deny'?'rejected':'completed'):active?secret.stage:'ended'}>
  {finished?<details open><summary><Icon name={result==='deny'||secret.result==='failed'?'info':'check'} size={16}/><strong>{t(resultLabel)}</strong><Icon name="down" size={14}/></summary><ul>{secret.keys.map(key=><li key={key}>{key}</li>)}</ul></details>:<><header><Icon name="cable" size={16}/><strong>{secret.mode==='edit'?t('secretEdit'):question.prompt}</strong></header>
   <div className="th-secret-keys">{secret.keys.map(key=><label key={key} className="th-secret-key"><span>{key}</span><span><input type="checkbox" className="th-secret-ack" data-secret-ack={key} disabled={!active||submitting||pending} checked={checked.includes(key)} onChange={event=>setChecked(event.target.checked?[...checked,key]:checked.filter(item=>item!==key))}/> {t('secretPlaceholder')}</span></label>)}</div>
   {secret.importFrom&&active&&!pending&&<button type="button" className="th-secret-import" data-secret-import onClick={importValues}>{t('secretImport').replace('{name}',secret.importFrom)} · {t('secretImportNow')}</button>}
   {partial&&<p className="th-secret-hint" data-secret-hint role="status">{t('secretFillAll')}</p>}
   {!active?<p>{t('questionStopped')}</p>:pending?<p role="status">{t('secretPending')}</p>:<div className="th-secret-actions"><button type="button" className="th-secret-action" data-secret-choice="deny" disabled={submitting} onClick={()=>onChoose('deny')}>{t('cancel')}</button><button type="button" className="th-secret-action" data-secret-choice="allow" disabled={submitting||checked.length!==secret.keys.length} onClick={()=>onChoose('allow',secret.keys.map(secretAcknowledgement))}>{t('secretSave')}</button></div>}</>}
  <small className="th-secret-foot">{t('secretManage')} {t('secretStored')} {t('secretMock')}</small>
 </section>
}

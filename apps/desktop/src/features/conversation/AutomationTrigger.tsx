import {useState} from 'react'
import type {AutomationTriggerOutput} from '../../../../../packages/demo/conversation/automation-trigger'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/automation-trigger.css'

/** A recorded trigger card; controls only switch local views of the snapshot. */
export function AutomationTrigger({output,onOpen}:{output:AutomationTriggerOutput;onOpen?:()=>void}){
 const [view,setView]=useState<'text'|'code'>('text'),[retryFor,setRetryFor]=useState<AutomationTriggerOutput['snapshot']>(),snapshot=output.snapshot,retry=!!snapshot&&retryFor===snapshot
 if(output.state==='loading')return <section className="th-automation-card th-automation-loading" data-testid="automation-trigger" data-automation-uid={output.uid} data-automation-state="loading" role="status" aria-label={t('automationLoading')}><i/><i/><i/><small>{t('automationMock')}</small></section>
 if(output.state!=='ready'||!snapshot)return <section className="th-automation-card th-automation-unavailable" data-testid="automation-trigger" data-automation-uid={output.uid} data-automation-state={output.state}><Icon name="tasks" size={18}/><span><strong>{output.title}</strong><small>{t(output.state==='deleted'&&output.owner?'automationDeleted':'automationUnavailable')}</small><small>{t('automationMock')}</small></span></section>
 return <section className="th-automation-card" data-testid="automation-trigger" data-automation-uid={output.uid} data-automation-state={snapshot.status} data-automation-view={view}>
  <header><div><div className="th-automation-sources">{snapshot.sources.map((source,index)=><span key={source+':'+index} title={source}><Icon name="tasks" size={16}/></span>)}</div><strong>{snapshot.title||output.title}</strong></div><div className="th-automation-views" role="group" aria-label={t('automationConfiguration')}><button type="button" data-automation-text aria-label={t('automationTextView')} aria-pressed={view==='text'} onClick={()=>setView('text')}><Icon name="type" size={16}/></button><button type="button" data-automation-code aria-label={t('automationCodeView')} aria-pressed={view==='code'} onClick={()=>setView('code')}><Icon name="fileCode" size={16}/></button></div></header>
  <div className="th-automation-body"><strong>{t('automationConfiguration')}</strong>{view==='code'?<div><small>{t('automationConfiguration')}</small><pre>{snapshot.code||'—'}</pre></div>:<><div><small>{t('automationWhen')}</small>{snapshot.conditionState==='loading'?<p role="status">{t('automationConditionLoading')}</p>:snapshot.conditionState==='error'?<><p>{t('automationConditionError')}</p><button type="button" data-automation-retry onClick={()=>setRetryFor(snapshot)}>{t('automationRetry')}</button>{retry&&<p role="status">{t('automationRetryUnavailable')}</p>}</>:<p>{snapshot.condition||'—'}</p>}</div><div><small>{t('automationThen')}</small><p>{snapshot.description||'—'}</p></div></>}</div>
  <footer><span><i data-status={snapshot.status}/>{t(snapshot.status==='active'?'automationActive':snapshot.status==='paused'?'automationPaused':'automationExpired')}</span>{output.owner&&onOpen&&<button type="button" data-automation-details onClick={onOpen}>{t('automationDetails')}</button>}</footer><small className="th-automation-mock">{t('automationMock')}</small>
 </section>
}

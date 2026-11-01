import {useState} from 'react'
import type {WorkTraceItem} from '../../../../../packages/demo/model'
import {integrationResultId,integrationResultSubtitle,integrationResultTitle,integrationTitle} from '../../../../../packages/demo/conversation/integration-read'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function IntegrationRead({item,onInspect,onOpen}:{item:Extract<WorkTraceItem,{type:'tool'}>;onInspect?:()=>void;onOpen:(id:string)=>void}){
 const [open,setOpen]=useState(false),output=item.output
 if(output?.kind!=='integration')return null
 const available=item.status==='succeeded'&&!output.error&&output.results.length>0
 const status=item.status==='running'?t('integrationRunning'):item.status==='failed'||output.error?(output.error||t('integrationFailed')):t('integrationResults').replace('{count}',String(output.results.length))
 return <section className="th-integration-card" data-testid="integration-read" data-step-item-id={item.id} data-provider={output.provider} data-status={item.status}>
  <button type="button" className="th-integration-heading" disabled={!available} aria-expanded={available?open:undefined} onClick={()=>{onInspect?.();setOpen(!open)}}><Icon name="browser" size={16}/><strong>{integrationTitle(output)}</strong><span>{status}</span>{available&&<Icon name={open?'down':'chevron'} size={15}/>}</button>
  <small className="th-integration-mock">{t('integrationMock')}</small>
  {available&&open&&<ul className="th-integration-results">{output.results.map(result=><li key={result.id}><button type="button" data-integration-result={result.id} onClick={()=>{onInspect?.();onOpen(integrationResultId(item.id,result.id))}}><strong>{integrationResultTitle(result)}</strong>{integrationResultSubtitle(result)&&<small>{integrationResultSubtitle(result)}</small>}</button></li>)}</ul>}
 </section>
}

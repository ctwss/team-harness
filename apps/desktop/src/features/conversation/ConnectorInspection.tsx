import type {ConnectorInspectionEvent,InspectedConnector} from '../../../../../packages/demo/conversation/connector-inspection'
import {connectorInspectionRows} from '../../../../../packages/demo/conversation/connector-inspection'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

function Connector({item,onInspect}:{item:InspectedConnector;onInspect?:()=>void}){
 return <article data-connector-id={item.id}>
  <div className="th-inspection-name"><Icon name="cable" size={16}/><strong>{item.name}</strong></div>
  <details data-testid="inspection-configuration" onToggle={event=>{if(event.currentTarget.open)onInspect?.()}}><summary aria-label={t('inspectionConfiguration')+' · '+item.name}>{t('inspectionConfiguration')}</summary><dl>{connectorInspectionRows(item).map(row=><div key={row.id}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl></details>
  {item.tools&&<details data-testid="inspection-tools" onToggle={event=>{if(event.currentTarget.open)onInspect?.()}}><summary aria-label={t('inspectionTools')+' · '+item.name}>{t('inspectionTools')} <small>{item.tools.status==='available'?item.tools.items.length:''}</small></summary>{item.tools.status==='available'?(item.tools.items.length?<ul>{item.tools.items.map(tool=><li key={tool.name}><strong>{tool.name}</strong>{tool.description&&<p>{tool.description}</p>}</li>)}</ul>:<p>{t('inspectionNone')}</p>):<p>{t(item.tools.status==='authorization_required'?'inspectionAuthorization':'inspectionUnavailable')}</p>}</details>}
  {item.secrets&&<details data-testid="inspection-secrets" onToggle={event=>{if(event.currentTarget.open)onInspect?.()}}><summary aria-label={t('inspectionSecrets')+' · '+item.name}>{t('inspectionSecrets')} <small>{item.secrets.status==='available'?item.secrets.items.length:''}</small></summary>{item.secrets.status==='available'?(item.secrets.items.length?<ul>{item.secrets.items.map(secret=><li key={JSON.stringify([secret.kind,secret.name])}><strong>{secret.name}</strong> <small>{secret.kind}</small></li>)}</ul>:<p>{t('inspectionNone')}</p>):<p>{t('inspectionUnavailable')}</p>}</details>}
 </article>
}
export function ConnectorInspection({event,onInspect}:{event:ConnectorInspectionEvent;onInspect?:()=>void}){
 return <section className="th-inspection" data-testid="connector-inspection" data-step-item-id={event.id}><header><Icon name="cable" size={16}/><strong>{t('inspectionConnector')}</strong><small>{t('inspectionRead')}</small></header><div className="th-inspection-body">{event.connectors.length?event.connectors.map(item=><Connector key={item.id} item={item} onInspect={onInspect}/>):<p>{t('inspectionEmpty')}</p>}</div></section>
}

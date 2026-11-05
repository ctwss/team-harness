import type {ConnectorInspectionEvent,InspectedConnector,ConnectorChangeOperation} from '../../../../../packages/demo/conversation/connector-inspection'
import {connectorInspectionRows,connectorReviewChanges} from '../../../../../packages/demo/conversation/connector-inspection'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

const operationTone:{[K in ConnectorChangeOperation]:string}={create:'var(--success)',update:'var(--accent)',delete:'var(--error)'}
function operationLabel(operation:ConnectorChangeOperation){return operation==='create'?t('inspectionCreate'):operation==='update'?t('inspectionUpdate'):t('inspectionDelete')}
function ChangeValue({row}:{row:ReturnType<typeof connectorReviewChanges>[number]}){
 if(row.operation==='update')return <>{row.oldValue!=null&&<><span style={{color:'var(--muted)',textDecoration:'line-through'}}>{row.oldValue}</span> <Icon name="arrow" size={12}/> </>}{row.newValue!=null&&row.newValue}</>
 if(row.operation==='delete')return <span style={{color:'var(--muted)',textDecoration:'line-through'}}>{row.oldValue!=null?row.oldValue:''}</span>
 return <>{row.newValue!=null?row.newValue:''}</>
}

function Connector({item,onInspect}:{item:InspectedConnector;onInspect?:()=>void}){
 const review=item.review
 const changes=connectorReviewChanges(item)
 return <article data-connector-id={item.id}>
  <div className="th-inspection-name"><Icon name="cable" size={16}/><strong>{item.name}</strong>{review?.operation&&<span style={{padding:'2px 6px',borderRadius:'999px',fontSize:12,color:'var(--on-accent)',background:operationTone[review.operation]}}>{operationLabel(review.operation)}</span>}{review?.resultChip!=null&&<span data-testid="inspection-result" style={{display:'inline-flex',alignItems:'center',gap:4,marginLeft:'auto',fontSize:12,color:review.resultChipTone==='error'?'var(--error)':'var(--muted)'}}><Icon name={review.resultChipTone==='error'?'close':'check'} size={14}/>{review.resultChip}</span>}</div>
  {changes.length>0&&<details data-testid="inspection-review" onToggle={event=>{if(event.currentTarget.open)onInspect?.()}}><summary aria-label={t('inspectionReviewChanges')+' · '+item.name}>{t('inspectionReviewChanges')} <small>{changes.length}</small></summary><dl>{changes.map(row=><div key={row.id}><dt>{row.label}{row.operation&&<span style={{marginLeft:4,color:operationTone[row.operation]}}>{operationLabel(row.operation)}</span>}</dt><dd><ChangeValue row={row}/></dd></div>)}</dl></details>}
  <details data-testid="inspection-configuration" onToggle={event=>{if(event.currentTarget.open)onInspect?.()}}><summary aria-label={t('inspectionConfiguration')+' · '+item.name}>{t('inspectionConfiguration')}</summary><dl>{connectorInspectionRows(item).map(row=><div key={row.id}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl></details>
  {item.tools&&<details data-testid="inspection-tools" onToggle={event=>{if(event.currentTarget.open)onInspect?.()}}><summary aria-label={t('inspectionTools')+' · '+item.name}>{t('inspectionTools')} <small>{item.tools.status==='available'?item.tools.items.length:''}</small></summary>{item.tools.status==='available'?(item.tools.items.length?<ul>{item.tools.items.map(tool=><li key={tool.name}><strong>{tool.name}</strong>{tool.description&&<p>{tool.description}</p>}</li>)}</ul>:<p>{t('inspectionNone')}</p>):<p>{t(item.tools.status==='authorization_required'?'inspectionAuthorization':'inspectionUnavailable')}</p>}</details>}
  {item.secrets&&<details data-testid="inspection-secrets" onToggle={event=>{if(event.currentTarget.open)onInspect?.()}}><summary aria-label={t('inspectionSecrets')+' · '+item.name}>{t('inspectionSecrets')} <small>{item.secrets.status==='available'?item.secrets.items.length:''}</small></summary>{item.secrets.status==='available'?(item.secrets.items.length?<ul>{item.secrets.items.map(secret=><li key={JSON.stringify([secret.kind,secret.name])}><strong>{secret.name}</strong> <small>{secret.kind}</small></li>)}</ul>:<p>{t('inspectionNone')}</p>):<p>{t('inspectionUnavailable')}</p>}</details>}
  {review?.notice!=null&&<p style={{color:'var(--secondary)'}}>{review.notice}</p>}
  {review?.error!=null&&<p role="alert" style={{color:'var(--error)'}}>{review.error}</p>}
 </article>
}
export function ConnectorInspection({event,onInspect}:{event:ConnectorInspectionEvent;onInspect?:()=>void}){
 return <section className="th-inspection" data-testid="connector-inspection" data-step-item-id={event.id}><header><Icon name="cable" size={16}/><strong>{t('inspectionConnector')}</strong><small>{t('inspectionRead')}</small></header><div className="th-inspection-body">{event.connectors.length?event.connectors.map(item=><Connector key={item.id} item={item} onInspect={onInspect}/>):<p>{t('inspectionEmpty')}</p>}</div></section>
}

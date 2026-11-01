import type {ResourceAccessEvent} from '../../../../../packages/demo/conversation/resource-access'
import {resourceAccessTitle} from '../../../../../packages/demo/conversation/resource-access'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function ResourceAccess({event,onInspect}:{event:ResourceAccessEvent;onInspect?:()=>void}){
 if(event.resourceType==='data_api'){
  if(!event.resources.length)return null
  return <section className="th-resource-access th-resource-access-api" data-testid="resource-access" data-step-item-id={event.id} data-resource-type={event.resourceType}><header><Icon name="cable" size={18}/><strong>{event.brief}</strong>{event.quota==='exhausted'&&<small>{t('resourceAccessQuota')}</small>}</header><ul>{event.resources.map(resource=><li key={resource.id}>{resource.provider&&<small>{resource.provider}</small>}<span>{resource.title}</span></li>)}</ul></section>
 }
 return <details className="th-resource-access" data-testid="resource-access" data-step-item-id={event.id} data-resource-type={event.resourceType} onToggle={e=>{if(e.currentTarget.open)onInspect?.()}}><summary aria-label={t(resourceAccessTitle[event.resourceType])+' · '+event.brief}><Icon name="bookOpen" size={18}/><span>{event.brief} ({event.resources.length})</span><Icon name="down" size={14}/></summary>{event.resources.length?<ul>{event.resources.map(resource=><li key={resource.id}>{resource.title}</li>)}</ul>:<p>{t('resourceAccessEmpty')}</p>}</details>
}

import {useState} from 'react'
import {applySuggestion} from '../../../../../packages/demo/composer-suggestion'
import {socialSearchState,type SocialSearchEvent} from '../../../../../packages/demo/conversation/social-search'
import type {WorkTraceState} from '../../../../../packages/demo/conversation/work-trace'
import type {MarkdownResource} from '../../../../../packages/demo/conversation/markdown-resources'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function SocialSearch({event,state,onInspect,onResource}:{event:SocialSearchEvent;state:WorkTraceState;onInspect?:()=>void;onResource?:(resource:MarkdownResource,trigger:HTMLElement)=>void}){
 const [open,setOpen]=useState(false),status=socialSearchState(event,state),ready=status==='ready'
 return <section className="th-social-search" data-social-id={event.id} data-social-state={status}><button type="button" className="th-social-heading" disabled={!ready} aria-expanded={ready?open:undefined} onClick={()=>{onInspect?.();setOpen(!open)}}><Icon name={event.source==='creator-search'?'team':'search'} size={16}/><strong>{t(event.source==='creator-search'?'socialCreators':'socialHashtag')} · {event.query}</strong><span>{status==='loading'?t('socialLoading'):status==='stopped'?t('socialStopped'):status==='failed'?event.error||t('socialFailed'):status==='empty'?t('socialEmpty'):t('socialCount').replace('{count}',String(event.total??event.results.length))}</span>{ready&&<Icon name={open?'down':'chevron'} size={15}/>}</button>
  <small className="th-social-mock">{t('socialMock')}</small>{ready&&open&&<ul>{event.results.map(result=><li key={result.id}><div><strong>{result.name}</strong>{result.metrics&&<small>{result.metrics}</small>}{result.description&&<p>{result.description}</p>}</div><div className="th-social-actions">{result.media&&onResource&&<button type="button" data-social-media={result.id} onClick={click=>{onInspect?.();onResource({kind:'attachment',file:result.media!},click.currentTarget)}}>{t('socialViewMedia')}</button>}{event.source==='creator-search'&&result.contact&&<button type="button" data-social-contact={result.id} onClick={()=>{onInspect?.();applySuggestion('social:'+event.id+':'+result.id,t('socialDraftPrompt').replace('{contact}',result.contact!))}}>{t('socialDraft')}</button>}</div></li>)}</ul>}</section>
}

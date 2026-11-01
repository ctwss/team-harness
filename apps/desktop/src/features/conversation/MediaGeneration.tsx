import {mediaGenerationStatus,mediaGenerationTitle,type MediaGenerationEvent} from '../../../../../packages/demo/conversation/media-generation'
import type {MarkdownResource} from '../../../../../packages/demo/conversation/markdown-resources'
import {Icon} from '../../ui/Icon'

export function MediaGeneration({event,onResource,onInspect}:{event:MediaGenerationEvent;onResource?:(resource:MarkdownResource,trigger:HTMLElement)=>void;onInspect?:()=>void}){
 const content=<><span className="th-generated-media-icon"><Icon name={event.mediaType==='video'?'browser':'artifacts'} size={20}/></span><span className="th-generated-media-text"><strong>{mediaGenerationTitle(event)}</strong><small>{mediaGenerationStatus(event)}</small></span><Icon name={event.status==='succeeded'?'check':event.status==='failed'?'info':'activity'} size={16}/></>
 const attrs={'data-testid':'media-generation','data-step-item-id':event.id,'data-media-type':event.mediaType,'data-generation-status':event.status}
 return event.status==='succeeded'&&event.file&&onResource?<button type="button" className="th-generated-media" {...attrs} onClick={click=>{onInspect?.();onResource({kind:'attachment',file:event.file!},click.currentTarget)}}>{content}</button>:<div className="th-generated-media" role="status" {...attrs}>{content}</div>
}

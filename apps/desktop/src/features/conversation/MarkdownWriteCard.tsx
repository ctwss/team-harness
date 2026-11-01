import type {WorkTraceItem} from '../../../../../packages/demo/model'
import type {WorkTraceState} from '../../../../../packages/demo/conversation/work-trace'
import {markdownWriteView} from '../../../../../packages/demo/conversation/markdown-write'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function MarkdownWriteCard({item,state,onOpen}:{item:Extract<WorkTraceItem,{type:'tool'}>;state:WorkTraceState;onOpen?:()=>void}){
 const view=markdownWriteView(item,state)
 if(!view)return null
 return <div className="th-markdown-write" data-testid="markdown-write-card" data-step-item-id={item.id}><button type="button" disabled={!onOpen} onClick={onOpen} title={view.path??view.name}><Icon name="edit" size={16}/><span>{t(view.status)} <strong>{view.name}</strong></span><small>{t('markdownLines').replace('{count}',String(view.lines))}</small><Icon name="chevron" size={14}/></button><small>{t('markdownMock')}</small></div>
}

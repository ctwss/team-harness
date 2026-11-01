import type {WorkTraceItem} from '../../../../../packages/demo/model'
import {addonCardState,canOpenAddon} from '../../../../../packages/demo/conversation/addon-card'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import type {WorkTraceState} from '../../../../../packages/demo/conversation/work-trace'

export function AddonCard({item,state,onOpen}:{item:Extract<WorkTraceItem,{type:'tool'}>;state:WorkTraceState;onOpen?:()=>void}){
 const output=item.output
 if(output?.kind!=='addon'||output.hidden)return null
 const available=canOpenAddon(item)&&!!onOpen
 const cardState=addonCardState(item.status,output.error,state)
 return <section className="th-addon-card" data-addon-id={item.id} data-addon-state={cardState}><div><Icon name="cable" size={20}/><span><strong>{output.title}</strong><small>{cardState==='stopped'?t('addonStopped'):cardState==='loading'?t('addonLoading'):cardState==='failed'?output.error??t('addonFailed'):t('addonReady')}</small></span>{available&&<button type="button" data-addon-open onClick={onOpen}>{t('addonOpen')}</button>}</div><small>{t('addonMock')}</small></section>
}

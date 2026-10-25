import type {ConversationWork} from '../../../../../packages/demo/model'
import type {ConversationPanelView} from '../../../../../packages/demo/conversation-panels'
import type {UIProps} from '../../framework/ui-face'

export function contextTabs(work:ConversationWork|undefined,files:number,panels:readonly ConversationPanelView[],t:UIProps['t']){
 return [...(work?.plan||work?.goal?[{id:'plan',label:t('plan')}]:[]),...(files?[{id:'files',label:t('files')}]:[]),...(panels.length?[{id:'plugin',label:t('plugin')}]:[]),{id:'details',label:t('contextDetails')}]
}

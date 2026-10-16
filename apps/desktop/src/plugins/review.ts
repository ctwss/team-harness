import type { Context } from '@deepseek-ai/cordis'
import type {} from '../framework/ui-face'
import { reviewConversationPanel } from '../../../../packages/demo/conversation-panels'
import {ConversationExtension} from '../features/conversation/ConversationExtension'

export const inject=['teamConversationPanels','slots']
export function apply(ctx:Context):void {
 ctx.effect(()=>ctx.teamConversationPanels.register(reviewConversationPanel),'team review conversation panel')
 ctx.slots.register({name:'team.conversation.extension',key:'review'},ConversationExtension)
}

import type { Context } from '@deepseek-ai/cordis'
import type {} from '../framework/ui-face'
import { reviewConversationPanel } from '../../../../packages/demo/conversation-panels'

export const inject=['teamConversationPanels']
export function apply(ctx:Context):void {
 ctx.effect(()=>ctx.teamConversationPanels.register(reviewConversationPanel),'team review conversation panel')
}

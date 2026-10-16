import { DemoModel } from '../../packages/demo/model'
import type {ChatAttachment} from '../../packages/demo/attachments'
import {createConversationPanels,reviewConversationPanel} from '../../packages/demo/conversation-panels'

// uni-app keeps visited pages mounted. One App-owned service keeps their
// subscriptions consistent even when no storage event fires in this window.
let model: DemoModel | undefined
const composers = new Map<string,{draft:string;attachments:ChatAttachment[];connectorIds?:string[]}>()
export const mobileConversationPanels=createConversationPanels()
mobileConversationPanels.register(reviewConversationPanel)
export function mobileComposer(key:string):{draft:string;attachments:ChatAttachment[];connectorIds?:string[]}{return composers.get(key)??{draft:'',attachments:[] as ChatAttachment[]}}
export function saveMobileComposer(key:string,draft:string,attachments:ChatAttachment[],connectorIds?:string[]){composers.set(key,{draft,attachments,connectorIds})}
export function clearMobileComposers(){composers.clear()}
export function getMobileModel(): DemoModel {
  if (!model) model = new DemoModel(localStorage)
  return model
}
export function disposeMobileModel(): void {
  model?.dispose()
  model = undefined
}

import {createQuestionDrafts} from '../../packages/demo/browser/question-drafts'
import {text} from '../../packages/demo/i18n'
import { DemoModel } from '../../packages/demo/model'
import {readComposers,emptyComposer,type ComposerDraft} from '../../packages/demo/browser/composers'
import {createConversationPanels,reviewConversationPanel} from '../../packages/demo/conversation-panels'

// uni-app keeps visited pages mounted. One App-owned service keeps their
// subscriptions consistent even when no storage event fires in this window.
let model: DemoModel | undefined
let releaseQuestions:(()=>void)|undefined
let composers:Record<string,ComposerDraft>|undefined
function draftStore(){if(!composers){try{composers=typeof localStorage==='undefined'?{}:readComposers(localStorage,'team-harness.composers.mobile.v1')}catch{composers={};getMobileModel().notify(text('composerStorageError'))}}return composers}
export const mobileQuestionDrafts=createQuestionDrafts(()=>localStorage,'team-harness.questions.mobile.v1')
export const mobileConversationPanels=createConversationPanels()
mobileConversationPanels.register(reviewConversationPanel)
export function mobileComposer(key:string):ComposerDraft{return draftStore()[key]??emptyComposer()}
export function saveMobileComposer(key:string,value:ComposerDraft){draftStore()[key]=value;try{if(typeof localStorage!=='undefined')localStorage.setItem('team-harness.composers.mobile.v1',JSON.stringify(composers))}catch{getMobileModel().notify(text('composerStorageError'))}}
export function clearMobileComposers(){composers={};if(typeof localStorage!=='undefined')localStorage.removeItem('team-harness.composers.mobile.v1')}
export function getMobileModel(): DemoModel {
  if (!model) {
    const current=new DemoModel(localStorage)
    model=current
    mobileQuestionDrafts.reconcile(current.getSnapshot().tasks)
    releaseQuestions=current.subscribe(()=>mobileQuestionDrafts.reconcile(current.getSnapshot().tasks))
  }
  return model
}
export function disposeMobileModel(): void {
  releaseQuestions?.()
  releaseQuestions=undefined
  model?.dispose()
  model = undefined
}

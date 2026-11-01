import {trySkillComposer,type ComposerDraft} from '../../../../../packages/demo/browser/composers'
import type {AnswerSkill} from '../../../../../packages/demo/conversation/answer-skill'
import {composerFor,type UIProps} from '../../framework/ui-face'

/** Keep the new-task draft when carrying a locally simulated skill into it. */
export function tryAnswerSkill(props:UIProps,composers:Record<string,ComposerDraft>,skill:AnswerSkill){
 try{
  const next=trySkillComposer(composerFor(composers,'new'),skill)
  props.actions.attachments(next.attachments,'new')
  props.actions.context(false)
  props.go({page:'overview'})
  props.notify(props.t('answerSkillTryReady'))
  requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())
 }catch(error){props.notify(error instanceof Error?error.message:String(error))}
}

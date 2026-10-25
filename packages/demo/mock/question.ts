import type {TaskQuestion} from '../conversation/question'
import {text} from '../i18n'

/** Only an explicit request for a decision opens this local demonstration. */
export function mockQuestion(prompt:string,id:string):TaskQuestion|undefined {
 if(!/先(?:向我|跟我|和我)?(?:询问|提问|确认)|先问我|让我选择|需要我选择/i.test(prompt))return undefined
 return {schema:1,id:id+':question',prompt:text('questionDeliveryPrompt'),multiple:/多选/.test(prompt),options:/自由回答|开放问题/.test(prompt)?[]:[
  {id:'concise',label:text('questionConcise'),description:text('questionConciseHint')},
  {id:'balanced',label:text('questionBalanced'),description:text('questionBalancedHint')},
  {id:'detailed',label:text('questionDetailed'),description:text('questionDetailedHint')},
 ]}
}

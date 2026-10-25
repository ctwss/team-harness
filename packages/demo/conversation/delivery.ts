import type {Task} from '../model'

/** Display projection only; a terminal run and a delivered answer are separate facts. */
export function projectTurnDelivery(task:Task,response=task.answer??''){
 const isRunEnded=!['queued','running'].includes(task.status)
 const hasFinalMessage=(task.answerDeliveryKind===undefined||task.answerDeliveryKind==='result')&&!!(response.trim()||task.answerContents?.blocks.length)
 return {key:task.id+':'+task.attempt,isRunEnded,hasFinalMessage,canCollapse:['succeeded','approved'].includes(task.status)&&hasFinalMessage}
}
export type TurnDelivery=ReturnType<typeof projectTurnDelivery>

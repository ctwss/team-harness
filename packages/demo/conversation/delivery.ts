import type {Task} from '../model'

/** The last terminal event after this attempt's latest start, if one was saved. */
export function taskCompletedAt(task:Task):number|undefined {
 if(!['succeeded','approved','failed','cancelled'].includes(task.status))return
 const events=task.events??[];let start=-1
 for(let index=0;index<events.length;index++)if(events[index].status==='queued'||events[index].status==='running')start=index
 return start<0?undefined:events.slice(start+1).reverse().find(event=>['succeeded','failed','cancelled'].includes(event.status))?.at
}

/** Display projection only; a terminal run and a delivered answer are separate facts. */
export function projectTurnDelivery(task:Task,response=task.answer??''){
 const isRunEnded=!['queued','running'].includes(task.status)
 const hasFinalMessage=(!task.contentStream||task.contentStream.items.some(item=>item.type==='answer'))&&(task.answerDeliveryKind===undefined||task.answerDeliveryKind==='result')&&!!(response.trim()||task.answerContents?.blocks.length)
 return {key:task.id+':'+task.attempt,isRunEnded,hasFinalMessage,canCollapse:['succeeded','approved'].includes(task.status)&&hasFinalMessage}
}
export type TurnDelivery=ReturnType<typeof projectTurnDelivery>
/** The recovered renderer suppresses history-invisible cards only once a final reply has arrived and the run has ended. */
export function hideHistoryInvisible(delivery:TurnDelivery):boolean{return delivery.isRunEnded&&delivery.hasFinalMessage}

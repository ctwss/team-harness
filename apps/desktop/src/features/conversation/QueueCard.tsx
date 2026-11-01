import {queueWaitText,type TaskQuestion} from '../../../../../packages/demo/conversation/question'
import {text as t} from '../../../../../packages/demo/i18n'

export function QueueCard({question,active,submitting,onChoose}:{question:TaskQuestion;active:boolean;submitting:boolean;onChoose:(id:string)=>void}){
 const queue=question.queue!
 if(!active||question.response)return null
 return <section className="th-queue-card" data-testid="queue-card" data-question-id={question.id} data-queue-status={queue.status}><p>{t(queue.status==='waiting'?'queueCardWaiting':'queueCardError')}</p><div className="th-queue-details">{queue.status==='waiting'&&<p><strong>{t('queueCardEstimate')}：</strong>{queueWaitText(queue.waitSeconds)}</p>}{queue.modes.length>0&&<><strong>{t('queueCardAlternative')}</strong><ul>{queue.modes.map((mode,index)=><li key={mode.id}>{question.options[index+1].label} · {queueWaitText(mode.waitSeconds)}</li>)}</ul></>}<div className="th-queue-actions">{question.options.map(option=><button type="button" key={option.id} className="th-queue-action" data-queue-choice={option.id} disabled={submitting} onClick={()=>onChoose(option.id)}>{option.label}</button>)}</div></div><small>{t('queueCardMock')}</small></section>
}

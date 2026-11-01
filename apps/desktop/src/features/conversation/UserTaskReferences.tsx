import type {UserTaskReference} from '../../../../../packages/demo/conversation/task-references'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function UserTaskReferences({items,onOpen}:{items?:UserTaskReference[];onOpen:(id:string)=>void}){
 if(!items?.length)return null
 return <div className="th-user-task-references" data-testid="user-task-references" aria-label={t('taskReferencesMock')}>
  {items.map(item=>item.available?<button type="button" className="th-user-task-item" key={item.sessionId} data-task-reference={item.sessionId} onClick={()=>onOpen(item.sessionId)} title={item.title||item.sessionId}><Icon name="activity" size={16}/><span className="th-user-task-title">{item.title||item.sessionId}</span></button>:<span key={item.sessionId} data-task-reference={item.sessionId} className="th-user-task-item th-user-task-unavailable"><Icon name="activity" size={16}/><span className="th-user-task-title">{item.title||item.sessionId}</span></span>)}
  <small>{t('taskReferencesMock')}</small>
 </div>
}

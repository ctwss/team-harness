import {useState} from 'react'
import {AttachmentPreview} from './AttachmentPreview'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import {Icon} from '../../ui/Icon'
import type { ConversationWork } from '../../../../../packages/demo/model'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import type { UIProps } from '../../framework/ui-face'
import type { ConversationDraftAction,ConversationPanelView } from '../../../../../packages/demo/conversation-panels'
import css from '../../ui/Workspace.module.css'

export type WorkPanelKey = 'details' | 'plan' | 'files' | 'plugin'

export function WorkContent({ panel, work, files, panels, t, onInsert,onGoalStatus,onToggleTodo,onUseTodo,onFileOrigin,onUseFile }: {
  panel: WorkPanelKey
  work?: ConversationWork
  files: ChatAttachment[]
  panels: readonly ConversationPanelView[]
  t: UIProps['t']
  onInsert: (action: ConversationDraftAction) => void
  onGoalStatus:()=>void
  onToggleTodo:(index:number)=>void
  onUseTodo:(index:number)=>void
  onFileOrigin:(file:ChatAttachment)=>void
  onUseFile:(file:ChatAttachment)=>void
}) {
  const [file,setFile]=useState<ChatAttachment>()
  return <div className={css.previewContent} data-resource-scroll={'context:'+(work?.rootTaskId??files.map(file=>file.id).join(','))+':'+panel} data-testid="conversation-work-panel">
    {panel === 'plan' && <section className={css.workPanel}>
      {work?.goal&&<><h2>{t('goal')}</h2><p>{work.goal.title}</p><small>{t(work.goal.status==='active'?'goalActive':work.goal.status==='paused'?'goalPaused':'goalComplete')}</small>{work.goal.status!=='complete'&&<Button variant="outline" onClick={onGoalStatus}>{t(work.goal.status==='paused'?'goalResume':'goalPause')}</Button>}</>}
      <h2>{t('plan')}</h2>
      {work?.plan ? <>
        <small>{t('planRevision')} {work.plan.revision}</small><p>{work.plan.summary}</p>
        <ul>{work.plan.items.map(item => <li key={item}>{item}</li>)}</ul>
        <h3 className={css.todoHeading}><span>{t('todo')}</span><small>{work.todos.filter(todo=>todo.status==='done').length}/{work.todos.length}</small></h3>
        <div className={css.todoProgress} role="progressbar" aria-label={t('planProgress')} aria-valuemin={0} aria-valuemax={work.todos.length} aria-valuenow={work.todos.filter(todo=>todo.status==='done').length}><span style={{width:(work.todos.length?work.todos.filter(todo=>todo.status==='done').length/work.todos.length*100:0)+'%'}}/></div>
        <ul className={css.todoList}>{work.todos.map((todo,index) => <li key={todo.title} data-state={todo.status}><Button className={css.todoToggle} aria-label={(todo.status==='done'?t('todoActive'):t('todoDone'))+' · '+todo.title} aria-pressed={todo.status==='done'} onClick={()=>onToggleTodo(index)}><span aria-hidden="true">{todo.status==='done'?'✓':'○'}</span></Button><span>{todo.title}</span><Button className={css.todoAction} aria-label={t('useTodo')+' · '+todo.title} title={t('useTodo')} onClick={()=>onUseTodo(index)}><Icon name="forward" size={13}/></Button></li>)}</ul>
      </> : <p>{t('noPlan')}</p>}
    </section>}
    {panel === 'files' && <section className={css.workPanel}>
      {files.length ? <ul className={css.contextFiles}>{files.map(file => <li key={file.id}><button data-context-file-open={file.id} onClick={()=>setFile(file)}><strong>{file.name}</strong><small>{file.type} · {Math.ceil(file.size / 1024)} KB</small></button><div><Button onClick={()=>onFileOrigin(file)}>{t('attachmentOrigin')}</Button><Button onClick={()=>onUseFile(file)}>{t('useAttachment')}</Button></div></li>)}</ul> : <p>{t('noFiles')}</p>}
    </section>}
    {panel === 'plugin' && <section className={css.workPanel}>
      {panels.map(view=><div className={css.pluginCard} key={view.id}><strong>{view.title}</strong><p>{view.description}</p><span>{view.subject} · {view.status}</span>
        {view.actions.map(action=><Button key={action.intent.reference.id} variant="primary" onClick={()=>onInsert(action)}>{action.label}</Button>)}
      </div>)}
    </section>}
    {file&&<AttachmentPreview file={file} onClose={()=>setFile(undefined)}/>}
  </div>
}

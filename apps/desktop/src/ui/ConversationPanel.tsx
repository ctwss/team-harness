import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { Artifact, ConversationWork } from '../../../../packages/demo/model'
import type { ChatAttachment } from '../../../../packages/demo/chat'
import type { UIProps } from '../framework/ui-face'
import type { ConversationPanelView } from '../../../../packages/demo/conversation-panels'
import css from './Workspace.module.css'

export type WorkPanelKey = 'artifact' | 'plan' | 'files' | 'plugin'

export function WorkTabs({ panel, artifact, panels, t, onSelect }: {
  panel: WorkPanelKey
  artifact?: Artifact
  panels: readonly ConversationPanelView[]
  t: UIProps['t']
  onSelect: (key: WorkPanelKey) => void
}) {
  const tabs: WorkPanelKey[] = ['plan','files',...(panels.length?['plugin' as const]:[]),...(artifact?['artifact' as const]:[])]
  return <div className={css.previewTabs} role="tablist" aria-label={t('chatContext')}>
    {tabs.map(key => <button key={key} role="tab" aria-selected={panel === key} onClick={() => onSelect(key)}>{t(key === 'artifact' ? 'chatResult' : key)}</button>)}
  </div>
}

export function WorkContent({ panel, work, files, panels, t, onInsert }: {
  panel: Exclude<WorkPanelKey, 'artifact'>
  work?: ConversationWork
  files: ChatAttachment[]
  panels: readonly ConversationPanelView[]
  t: UIProps['t']
  onInsert: (value: string) => void
}) {
  return <div className={css.previewContent} data-testid="conversation-work-panel">
    {panel === 'plan' && <section className={css.workPanel}>
      <h2>{t('plan')}</h2>
      {work?.plan ? <>
        <small>{t('planRevision')} {work.plan.revision}</small><p>{work.plan.summary}</p>
        <ul>{work.plan.items.map(item => <li key={item}>{item}</li>)}</ul>
        <h3>{t('todo')}</h3><ul>{work.todos.map(todo => <li key={todo.title} data-state={todo.status}>{todo.status === 'done' ? '✓' : '○'} {todo.title}</li>)}</ul>
      </> : <p>{t('noPlan')}</p>}
    </section>}
    {panel === 'files' && <section className={css.workPanel}>
      <h2>{t('files')}</h2>
      {files.length ? <ul>{files.map(file => <li key={file.id}><strong>{file.name}</strong><small>{file.type} · {Math.ceil(file.size / 1024)} KB</small>{file.excerpt && <p>{file.excerpt.slice(0, 400)}</p>}</li>)}</ul> : <p>{t('noFiles')}</p>}
    </section>}
    {panel === 'plugin' && <section className={css.workPanel}>
      <h2>{t('plugin')}</h2>{panels.map(view=><div className={css.pluginCard} key={view.id}><strong>{view.title}</strong><p>{view.description}</p><span>{view.subject} · {view.status}</span>
        <Button variant="primary" onClick={() => onInsert(view.draftSuggestion)}>{t('insertContext')}</Button>
      </div>)}
    </section>}
  </div>
}

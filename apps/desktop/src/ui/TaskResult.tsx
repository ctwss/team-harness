import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { Artifact } from '../../../../packages/demo/model'
import { text as t } from '../../../../packages/demo/i18n'
import { Icon } from './Icon'
import css from './TaskResult.module.css'

export function TaskResult({
  artifact,
  onOpen,
  onApprove,
  onShare,
  current=true,
}: {
  artifact: Artifact
  onOpen: () => void
  onApprove: () => void
  onShare: () => void
  current?:boolean
}) {
  return (
    <section className={css.result} data-testid="task-result" aria-label={t('chatResult')}>
      <div className={css.info}>
        <span className={css.icon}>
          <Icon name="artifacts" size={22} />
        </span>
        <div>
          <small>
            {t('chatResult')} · v{artifact.version}
          </small>
          <h2>{artifact.title}</h2>
          <p role="status">{t(artifact.approved ? 'approved' : 'chatResultReady')}</p>
        </div>
      </div>
      <div className={css.actions}>
        <Button variant="outline" data-preview-open={artifact.id} onClick={onOpen}>
          {t('open')}
        </Button>
        <Button variant="primary" disabled={artifact.approved||!current} onClick={onApprove}>
          {t(artifact.approved ? 'approved' : 'approve')}
        </Button>
        <Button onClick={onShare}>{t('share')}</Button>
      </div>
    </section>
  )
}

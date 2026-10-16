import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import {artifactKind} from '../../../../../packages/demo/artifacts/presentation'
import type { Artifact } from '../../../../../packages/demo/model'
import { text as t } from '../../../../../packages/demo/i18n'
import { Icon } from '../../ui/Icon'
import css from './TaskResult.module.css'

export function TaskResult({
  artifact,
  onOpen,
}: {
  artifact: Artifact
  onOpen: () => void
}) {
  return (
    <section className={css.result} data-testid="task-result" aria-label={t(artifactKind(artifact))}>
      <div className={css.info}>
        <span className={css.icon}>
          <Icon name="artifacts" size={22} />
        </span>
        <div>
          <small>
            {t(artifactKind(artifact))} · v{artifact.version}{artifact.approved?' · '+t('approved'):''}
          </small>
          <h2>{artifact.title}</h2>
          <p role="status">{t(artifact.approved?'approved':artifact.reviewRequired?'chatResultReady':'chatSettled')}</p>
        </div>
      </div>
      <div className={css.actions}><Button variant="outline" data-preview-open={artifact.id} onClick={onOpen}>{t('open')}</Button></div>
    </section>
  )
}

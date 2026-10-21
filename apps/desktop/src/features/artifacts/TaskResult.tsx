import {useEffect,useState} from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import {artifactKind} from '../../../../../packages/demo/artifacts/presentation'
import type { Artifact } from '../../../../../packages/demo/model'
import { text as t } from '../../../../../packages/demo/i18n'
import { Icon } from '../../ui/Icon'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {downloadArtifact} from '../../../../../packages/demo/browser/download'
import css from './TaskResult.module.css'

export function TaskResult({
  artifact,
  onOpen,
}: {
  artifact: Artifact
  onOpen: () => void
}) {
  const [action,setAction]=useState<'copied'|'copyFailed'|'downloaded'|''>('')
  useEffect(()=>{if(!action)return;const timer=setTimeout(()=>setAction(''),1800);return()=>clearTimeout(timer)},[action])
  return (
    <section className={css.result} data-testid="task-result" data-task-result aria-label={t(artifactKind(artifact))}>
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
      <div className={css.actions}><Button aria-label={t(action==='copied'?'contentCopied':'copyContent')} title={t(action==='copied'?'contentCopied':'copyContent')} data-action={action==='copied'?'copied':action==='copyFailed'?'copy-failed':'copy'} onClick={()=>void copyBrowserText(artifact.title+'\n\n'+artifact.content).then(ok=>setAction(ok?'copied':'copyFailed'))}><Icon name={action==='copied'?'check':'copy'} size={14}/></Button><Button aria-label={t(action==='downloaded'?'downloadStarted':'download')} title={t(action==='downloaded'?'downloadStarted':'download')} data-action={action==='downloaded'?'downloaded':'download'} onClick={()=>{downloadArtifact(artifact);setAction('downloaded')}}><Icon name="download" size={14}/></Button><Button variant="outline" data-preview-open={artifact.id} onClick={onOpen}>{t('open')}</Button></div>
      <span className={css.actionStatus} role="status" aria-live="polite">{action==='copied'?t('contentCopied'):action==='copyFailed'?t('copyFailed'):action==='downloaded'?t('downloadStarted'):''}</span>
    </section>
  )
}

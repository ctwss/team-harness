import {useEffect,useState} from 'react'
import { Button,Menu } from '@deepseek-ai/dsh-client-ui-primitives'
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
  const [menu,setMenu]=useState(false)
  async function copyContent(){
    setMenu(false)
    try{setAction(await copyBrowserText(artifact.title+'\n\n'+artifact.content)?'copied':'copyFailed')}catch{setAction('copyFailed')}
  }
  return (
    <section className={css.result} data-testid="task-result" data-task-result aria-label={t(artifactKind(artifact))}>
      <button type="button" className={css.info} data-preview-open={artifact.id} onClick={onOpen} aria-label={t('open')+' '+artifact.title}>
        <span className={css.icon}><Icon name="artifacts" size={20}/></span>
        <span className={css.copy}><strong>{artifact.title}</strong><small>{t(artifactKind(artifact))} · v{artifact.version}{artifact.approved?' · '+t('approved'):artifact.reviewRequired?' · '+t('chatResultReady'):''}</small></span>
        <Icon name="chevron" size={15}/>
      </button>
      <Menu open={menu} onClose={()=>setMenu(false)} portal autoFocus side="bottom" align="end" listClassName={css.menu} anchor={<Button className={css.more} aria-label={t('resultMore')} title={t('resultMore')} aria-haspopup="menu" aria-expanded={menu} onClick={()=>setMenu(value=>!value)}><Icon name="more" size={17}/></Button>}>
        <button type="button" role="menuitem" data-action="copy" onClick={()=>void copyContent()}><Icon name="copy" size={15}/>{t('copyContent')}</button>
        <button type="button" role="menuitem" data-action="download" onClick={()=>{setMenu(false);downloadArtifact(artifact);setAction('downloaded')}}><Icon name="download" size={15}/>{t('download')}</button>
      </Menu>
      <span className={css.actionStatus} role="status" aria-live="polite">{action==='copied'?t('contentCopied'):action==='copyFailed'?t('copyFailed'):action==='downloaded'?t('downloadStarted'):''}</span>
    </section>
  )
}

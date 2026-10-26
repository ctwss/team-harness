import {useEffect,useState} from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import {Menu} from '../../framework/Menu'
import {artifactKind,artifactIcon} from '../../../../../packages/demo/artifacts/presentation'
import type { Artifact } from '../../../../../packages/demo/model'
import { text as t } from '../../../../../packages/demo/i18n'
import { Icon } from '../../ui/Icon'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {downloadArtifact} from '../../../../../packages/demo/browser/download'
import css from './TaskResult.module.css'

export function TaskResult({
  artifact,
  onOpen,
  previousVersion,
}: {
  previousVersion?:number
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
        <span className={css.icon}><Icon name={artifactIcon(artifact)} size={20}/></span>
        <span className={css.copy}><strong>{artifact.title}</strong><small>{t(artifactKind(artifact))} · v{artifact.version}{previousVersion?' · '+t('deliveryChanges').replace('{previous}',String(previousVersion)).replace('{current}',String(artifact.version)):''}{artifact.approved?' · '+t('approved'):artifact.reviewRequired?' · '+t('chatResultReady'):''}</small></span>
        <Icon name="chevron" size={15}/>
      </button>
      <Menu open={menu} onClose={()=>setMenu(false)} portal autoFocus side="bottom" align="end" listClassName={css.menu} items={[{id:'copy',label:t('copyContent'),icon:<Icon name="copy" size={15}/>},{id:'download',label:t('download'),icon:<Icon name="download" size={15}/>}]} onSelect={id=>{setMenu(false);if(id==='copy')void copyContent();else{downloadArtifact(artifact);setAction('downloaded')}}} anchor={<Button className={css.more} aria-label={t('resultMore')} title={t('resultMore')} aria-haspopup="menu" aria-expanded={menu} onClick={()=>setMenu(value=>!value)}><Icon name="more" size={17}/></Button>}/>
      <span className={css.actionStatus} role="status" aria-live="polite">{action==='copied'?t('contentCopied'):action==='copyFailed'?t('copyFailed'):action==='downloaded'?t('downloadStarted'):''}</span>
    </section>
  )
}

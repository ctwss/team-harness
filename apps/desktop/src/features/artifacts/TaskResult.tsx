import {useEffect,useState} from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import {Menu} from '../../framework/Menu'
import {artifactKind,artifactIcon,artifactDocumentPreview,artifactResultMetadata} from '../../../../../packages/demo/artifacts/presentation'
import type { Artifact } from '../../../../../packages/demo/model'
import { text as t } from '../../../../../packages/demo/i18n'
import { Icon } from '../../ui/Icon'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {downloadArtifact} from '../../../../../packages/demo/browser/download'
import {ChatMarkdown} from '../conversation/ChatMarkdown'
import css from './TaskResult.module.css'

function ResultHeading({artifact,metadata,size}:{artifact:Artifact;metadata:string;size:number}){
 return <><span className={css.icon}><Icon name={artifactIcon(artifact)} size={size}/></span><span className={css.copy}><strong>{artifact.title}</strong><small>{metadata}</small></span></>
}
function DocumentResult({artifact,preview,metadata,onOpen}:{artifact:Artifact;preview:NonNullable<ReturnType<typeof artifactDocumentPreview>>;metadata:string;onOpen:()=>void}){
 return <div className={css.documentMain}>
  <button type="button" className={css.documentHit} data-preview-open={artifact.id} onClick={onOpen} aria-label={t('open')+' '+artifact.title}/>
  <div className={css.documentHeader} aria-hidden="true"><ResultHeading artifact={artifact} metadata={metadata} size={18}/></div>
  <div className={css.documentPreview} data-testid="artifact-inline-preview" aria-hidden="true" {...{inert:''}}><div className={css.documentContent}><ChatMarkdown text={preview.text} incomplete={preview.truncated}/></div></div>
 </div>
}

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
  const preview=artifactDocumentPreview(artifact)
  const metadata=artifactResultMetadata(artifact,previousVersion)
  async function copyContent(){
    setMenu(false)
    try{setAction(await copyBrowserText(artifact.title+'\n\n'+artifact.content)?'copied':'copyFailed')}catch{setAction('copyFailed')}
  }
  return (
    <section className={`${css.result} ${preview?css.document:''}`} data-testid="task-result" data-task-result aria-label={t(artifact.development?.expenseRelease?'mobileApp':artifactKind(artifact))}>
      {preview?<DocumentResult artifact={artifact} preview={preview} metadata={metadata} onOpen={onOpen}/>:<button type="button" className={css.info} data-preview-open={artifact.id} onClick={onOpen} aria-label={t('open')+' '+artifact.title}>
        <ResultHeading artifact={artifact} metadata={metadata} size={20}/>
        <Icon name="chevron" size={15}/>
      </button>}
      <Menu open={menu} onClose={()=>setMenu(false)} portal autoFocus side="bottom" align="end" className={preview?css.documentMenu:undefined} listClassName={css.menu} items={[{id:'copy',label:t('copyContent'),icon:<Icon name="copy" size={15}/>},{id:'download',label:t('download'),icon:<Icon name="download" size={15}/>}]} onSelect={id=>{setMenu(false);if(id==='copy')void copyContent();else{downloadArtifact(artifact);setAction('downloaded')}}} anchor={<Button className={css.more} aria-label={t('resultMore')} title={t('resultMore')} aria-haspopup="menu" aria-expanded={menu} onClick={()=>setMenu(value=>!value)}><Icon name="more" size={17}/></Button>}/>
      <span className={css.actionStatus} role="status" aria-live="polite">{action==='copied'?t('contentCopied'):action==='copyFailed'?t('copyFailed'):action==='downloaded'?t('downloadStarted'):''}</span>
    </section>
  )
}

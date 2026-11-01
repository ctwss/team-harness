import {useEffect,useRef,useState} from 'react'
import type {ConversationContent} from '../../../../../packages/demo/conversation/presentation'
import {projectInviteEmail} from '../../../../../packages/demo/conversation/project-delivery'
import {webPublishView,type ProjectVisibility} from '../../../../../packages/demo/conversation/web-publish'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {observeDetailsMenu} from '../../../../../packages/demo/browser/details-menu'
import {text as t} from '../../../../../packages/demo/i18n'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {WebPublishLink} from './WebPublishLink'

type Project=NonNullable<Extract<ConversationContent,{kind:'artifact'}>['projectDelivery']>
export function WebPublishPanel({project,visibility,busy,onVisibility,onAuto,onInvite,onPublish,onClose,onExplain}:{project:Project;visibility:ProjectVisibility;busy:boolean;onVisibility:(value:ProjectVisibility)=>void;onAuto:(value:boolean)=>void;onInvite:(kind:'add-invite'|'remove-invite',email:string)=>Promise<boolean|undefined>;onPublish:()=>void;onClose:()=>void;onExplain:(prompt:string)=>void}){
 const view=webPublishView(project,visibility)
 const [email,setEmail]=useState(''),[invalid,setInvalid]=useState(false),[removing,setRemoving]=useState<string>(),[errorOpen,setErrorOpen]=useState(false),[copied,setCopied]=useState<boolean>(),scopeMenu=useRef<HTMLDetailsElement>(null)
 useEffect(()=>{if(scopeMenu.current)return observeDetailsMenu(scopeMenu.current)},[])
 const linkScope=project.visibility==='link'?'link':'public'
 async function add(){const address=projectInviteEmail(email);if(!address||project.invitedEmails.includes(address)){setInvalid(true);return}if(await onInvite('add-invite',address)){setEmail('');setInvalid(false)}}
 async function remove(){if(removing&&await onInvite('remove-invite',removing))setRemoving(undefined)}
 async function copyError(){try{setCopied(await copyBrowserText(project.publishError??''))}catch{setCopied(false)}}
 return <div className="th-web-publish" data-web-publish={view.status}>
  <p className="th-web-publish-status">{t(view.status==='unpublished'?'mobileProjectNotPublished':view.status==='changed'?'webPublishChanged':'webPublishCurrent')}</p>
  {view.status!=='unpublished'&&<div className="th-web-publish-group"><strong>{t('webPublishUrl')}</strong>{project.publishedUrl?<WebPublishLink url={project.publishedUrl}/>:<p className="th-web-publish-empty">{t('webPublishNoUrl')}</p>}</div>}
  <div className="th-web-publish-group"><strong>{t('mobileProjectScope')}</strong><details ref={scopeMenu} className="th-web-publish-scope"><summary aria-label={t('mobileProjectScope')}>{t(visibility==='private'?'webPublishInvited':'webPublishAnyone')}</summary><div role="menu">{(['private',linkScope] as const).map(value=><button key={value} type="button" role="menuitemradio" aria-checked={visibility===value} data-web-publish-scope={value} disabled={busy} onClick={event=>{onVisibility(value);event.currentTarget.closest('details')!.open=false}}>{t(value==='private'?'webPublishInvited':'webPublishAnyone')}</button>)}</div></details></div>
  {visibility==='private'&&<section className="th-web-publish-invites"><div className="th-web-publish-invite-input"><input type="email" value={email} placeholder={t('webPublishInvitePlaceholder')} aria-label={t('webPublishInvitePlaceholder')} aria-invalid={invalid} disabled={busy} onChange={event=>{setEmail(event.target.value);setInvalid(false)}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();void add()}}}/><button type="button" data-web-invite-add disabled={busy||!email.trim()} onClick={()=>void add()}>{t('webPublishInvite')}</button></div>{invalid&&<small role="alert">{t('webPublishInviteInvalid')}</small>}{project.invitedEmails.map(address=><div className="th-web-publish-invite-row" key={address}><span>{address}</span><button type="button" aria-label={t('webPublishRemove')+' · '+address} disabled={busy} onClick={()=>setRemoving(address)}>×</button></div>)}<small>{t('webPublishInviteHint')}</small></section>}
  {project.publishedId&&project.visibility==='public'&&<div className="th-web-publish-group"><strong>{t('webPublishSeo')}</strong><p className="th-web-publish-empty">{t('webPublishSeoUnavailable')}</p></div>}
  <div className="th-web-publish-auto"><div><span>{t('webPublishAuto')}</span><small>{t('webPublishAutoHint')}</small></div><button type="button" role="switch" aria-label={t('webPublishAuto')} aria-checked={project.autoPublish} data-web-publish-auto disabled={busy} onClick={()=>onAuto(!project.autoPublish)}><span/></button></div>
  {project.publishError&&<button type="button" className="th-web-publish-error" data-web-publish-detail onClick={()=>{setCopied(undefined);setErrorOpen(true)}}><strong>{t('webPublishError')}</strong><span>{project.publishError}</span></button>}
  <small>{t('webProjectMock')}</small>
  {!view.canPublish&&<small>{t('webPublishNoChange')}</small>}
  <footer>{project.publishError&&view.fixPrompt?<><button type="button" disabled={busy} data-web-publish-retry onClick={onPublish}>{t('webPublishRetry')}</button><button type="button" className="th-mobile-project-confirm" data-web-publish-fix disabled={busy} onClick={()=>onExplain(view.fixPrompt!)}>{t('webPublishFix')}</button></>:<><button type="button" disabled={busy} onClick={onClose}>{t('close')}</button><button type="button" className="th-mobile-project-confirm" data-mobile-project-confirm disabled={busy||!view.canPublish} onClick={onPublish}>{t(view.status==='changed'?'webPublishUpdate':'webPublishNow')}</button></>}</footer>
  <Modal open={!!removing} title={t('webPublishRemoveTitle')} onClose={()=>{if(!busy)setRemoving(undefined)}} closeLabel={t('close')} className="th-web-publish-remove"><p>{removing}</p><small>{t('webPublishInviteHint')}</small><footer><button type="button" disabled={busy} onClick={()=>setRemoving(undefined)}>{t('webPublishCancel')}</button><button type="button" data-web-invite-remove-confirm disabled={busy} onClick={()=>void remove()}>{t('webPublishRemoveConfirm')}</button></footer></Modal>
  <Modal open={errorOpen} title={t('webPublishErrorDetails')} onClose={()=>setErrorOpen(false)} closeLabel={t('close')} className="th-web-publish-error-dialog"><pre>{project.publishError}</pre><footer><button type="button" data-web-publish-copy onClick={()=>void copyError()}>{t(copied===true?'webPublishCopiedError':copied===false?'webPublishCopyFailed':'webPublishCopyError')}</button><button type="button" onClick={()=>setErrorOpen(false)}>{t('close')}</button>{view.fixPrompt&&<button type="button" data-web-publish-detail-fix onClick={()=>onExplain(view.fixPrompt!)}>{t('webPublishFix')}</button>}</footer></Modal>
 </div>
}

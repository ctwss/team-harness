import {useEffect,useRef,useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import type {FileFavoriteRecord} from '../../../../../packages/demo/conversation/file-favorite'
import {attachmentCopyContent} from '../../../../../packages/demo/conversation/file-actions'
import {observeFloatingDetails} from '../../../../../packages/demo/browser/details-menu'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/file-actions.css'

export function AttachmentMore({file,favorite,onFavorite,onHistory,onLocate,onNotice}:{file:ChatAttachment;favorite?:FileFavoriteRecord;onFavorite:(expected:boolean)=>Promise<boolean|undefined>;onHistory?:()=>void;onLocate:()=>void;onNotice:(message:string)=>void}){
 const menu=useRef<HTMLDetailsElement>(null),alive=useRef(true),copy=attachmentCopyContent(file),[busy,setBusy]=useState(false)
 useEffect(()=>{alive.current=true;const stop=menu.current?observeFloatingDetails(menu.current,'[data-file-link-menu]'):undefined;return()=>{alive.current=false;stop?.()}},[])
 function close(){if(menu.current){menu.current.open=false;menu.current.querySelector<HTMLElement>('summary')?.focus({preventScroll:true})}}
 async function copyContent(){if(!copy)return;close();const ok=await copyBrowserText(copy.content);if(alive.current)onNotice(t(ok?'fileCopyDone':'copyFailed'))}
 async function toggleFavorite(){if(!favorite||busy)return;close();setBusy(true);try{await onFavorite(favorite.favorite)}finally{if(alive.current)setBusy(false)}}
 return <details ref={menu} className="th-file-link-menu th-attachment-more" data-testid="attachment-more"><summary aria-label={t('fileActionsMore')} title={t('fileActionsMore')}><Icon name="more" size={18}/></summary><div data-file-link-menu>{onHistory&&<button type="button" data-file-history onClick={()=>{close();onHistory()}}><Icon name="activity" size={16}/> {t('fileHistoryOpen')}</button>}<button type="button" data-file-locate onClick={()=>{close();onLocate()}}><Icon name="search" size={16}/> {t('fileLocateInTask')}</button>{copy&&<button type="button" data-file-copy onClick={()=>void copyContent()}><Icon name="copy" size={16}/> {t(copy.label)}</button>}{favorite&&<button type="button" data-file-favorite disabled={!favorite.canChange||busy} onClick={()=>void toggleFavorite()}><Icon name="star" size={16}/> {t(favorite.favorite?'fileFavoriteRemove':'fileFavoriteAdd')}</button>}</div></details>
}

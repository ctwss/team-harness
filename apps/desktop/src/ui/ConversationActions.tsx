import {useState} from 'react'
import {Button,Menu,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {conversationInfo} from '../../../../packages/demo/collaboration'
import {conversationActionOptions} from '../../../../packages/demo/workspace-navigation'
import {copyBrowserText} from '../../../../packages/demo/web-ui'
import type {UIProps} from '../framework/ui-face'
import {Icon} from './Icon'
import css from './Workspace.module.css'

export function ConversationActions({id,label,className,onOpenProjectFiles,...props}:UIProps&{id:string;label?:string;className?:string;onOpenProjectFiles?:()=>void}){
 const data=props.useData(s=>s)
 const [menuOpen,setMenuOpen]=useState(false),[renameOpen,setRenameOpen]=useState(false),[titleDraft,setTitleDraft]=useState('')
 const info=conversationInfo(data,id),items=[...conversationActionOptions(data,id),...(onOpenProjectFiles?[{id:'project-files',label:props.t('projectFileList')}]:[])]
 async function saveRename(){const ok=await props.renameConversation(id,titleDraft);if(ok)setRenameOpen(false)}
 async function copyLink(){const ok=await copyBrowserText(new URL('#/task/'+encodeURIComponent(id),location.href).href);props.notify(props.t(ok?'taskLinkCopied':'copyFailed'))}
 return <div className={className}>
  <Menu open={menuOpen} onClose={()=>setMenuOpen(false)} portal side="bottom" align="end" dense items={items} listClassName={css.taskMenu} onSelect={action=>{setMenuOpen(false);if(action==='project-files')requestAnimationFrame(()=>onOpenProjectFiles?.());else if(action==='rename'){setTitleDraft(info?.title??'');setRenameOpen(true)}else if(action==='pin')void props.pinConversation(id);else if(action==='unpin')void props.pinConversation(id);else if(action==='favorite')void props.favoriteConversation(id);else if(action==='unfavorite')void props.favoriteConversation(id);else if(action==='archive')void props.archiveConversation(id,true);else if(action==='unarchive')void props.archiveConversation(id,false);else if(action==='done')void props.setConversationDone(id,true);else if(action==='active')void props.setConversationDone(id,false);else if(action==='unread')void props.setConversationUnread(id,true);else if(action==='read')void props.setConversationUnread(id,false);else if(action==='copy-link')void copyLink()}} anchor={<Button className={css.headerIcon} aria-label={label??props.t('taskActions')} title={label??props.t('taskActions')} aria-haspopup="menu" aria-expanded={menuOpen} onClick={()=>setMenuOpen(value=>!value)}><Icon name="more" size={16}/></Button>}/>
  <Modal open={renameOpen} onClose={()=>setRenameOpen(false)} title={props.t('renameTask')} headless backdropBlur={false} className={css.renameDialog}>
   <header><h2>{props.t('renameTask')}</h2><Button aria-label={props.t('close')} onClick={()=>setRenameOpen(false)}><Icon name="close" size={18}/></Button></header>
   <label>{props.t('taskTitle')}<input data-modal-autofocus maxLength={60} value={titleDraft} onChange={event=>setTitleDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'&&!event.nativeEvent.isComposing&&titleDraft.trim()){event.preventDefault();void saveRename()}}}/></label>
   <footer><Button variant="outline" onClick={()=>setRenameOpen(false)}>{props.t('cancel')}</Button><Button disabled={!titleDraft.trim()} onClick={()=>{void saveRename()}}>{props.t('save')}</Button></footer>
  </Modal>
 </div>
}

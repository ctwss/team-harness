import {ConversationActions} from './ConversationActions'
import {retainedComposerScopes} from '../../../../packages/demo/browser/showcase-drafts'
import type {UIProps} from '../framework/ui-face'
import {conversationKey} from '../../../../packages/demo/conversation/queries'
import {conversationList,recentConversations,primaryNavigation} from '../../../../packages/demo/workspace-navigation'
import {pendingCount} from '../../../../packages/demo/experience'
import {Icon} from './Icon'
import {WorkspaceMenu} from './WorkspaceMenu'
import css from './Workspace.module.css'

export function Sidebar(props:UIProps){
 const {useRoute,useData,useStore,actions,go,t}=props
 const route=useRoute(s=>s),data=useData(s=>s)
 const composers=useStore(s=>s.composers)
 const conversations=recentConversations(conversationList(data,retainedComposerScopes(localStorage,composers))),current=route.page==='task'?conversationKey(data,route.id):''
 const count=pendingCount(data)
 return <aside className={css.sidebar} aria-label={t('navigation')}>
  <div className={css.sidebarScroll}>
   <div className={css.workspaceRow}><WorkspaceMenu onSettings={()=>actions.settings(true)}/></div>
   <button className={css.newTask} aria-label={t('newTask')} onClick={()=>{actions.preview(false);actions.context(false);go({page:'overview'})}}><span className={css.glyph}><Icon name="squarePlus" size={18}/></span><span>{t('newTask')}</span><kbd>Ctrl+⇧+O</kbd></button>
   <button className={route.page==='inbox'?css.navActive:css.navItem} aria-label={t('inbox')+(count?' '+count:'')} aria-current={route.page==='inbox'?'page':undefined} title={t('inbox')} onClick={()=>go({page:'inbox'})}><span className={css.glyph}><Icon name="inbox" size={18}/></span><span>{t('inbox')}</span>{count>0&&<span className={css.navCount}>{count}</span>}</button>
   <nav aria-label={t('navigation')}>{primaryNavigation.map(item=><button key={item.page} className={route.page===item.page?css.navActive:css.navItem} aria-current={route.page===item.page?'page':undefined} aria-label={t(item.label)} title={t(item.label)} onClick={()=>go({page:item.page})} data-testid={'nav-'+item.page}><span className={css.glyph}><Icon name={item.icon} size={18}/></span><span>{t(item.label)}</span></button>)}</nav>
   <div className={css.history}>{conversations.length>0&&<><div className={css.caption}>{t('recent')}</div>{conversations.map(item=><div className={css.historyRow} key={item.id}><button className={css.historyConversation} aria-current={current===item.id?'page':undefined} data-recent-conversation-id={item.id} data-testid={'conversation-'+item.latestId} data-unread={item.unread||undefined} title={item.title} onClick={()=>go({page:'task',id:item.latestId})}><span className={css.historyTaskIcon} data-task-icon={item.icon} data-state={item.activity} data-unread={item.unread||undefined}><Icon name={item.icon} size={17}/></span>{item.pinned&&<Icon name="pin" size={12}/>}<span>{item.title}</span>{item.done&&<Icon name="check" size={12}/>}{item.favorite&&<Icon name="star" size={12}/>}</button><ConversationActions {...props} className={css.historyActions} id={item.latestId} label={t('taskActions')+' · '+item.title}/></div>)}</>}<button data-testid="nav-tasks" aria-current={route.page==='tasks'?'page':undefined} className={css.allConversations} onClick={()=>go({page:'tasks'})}>{t('allConversations')}</button></div>

  </div>
  <footer className={css.sidebarFooter}>

   <div className={css.accountRow}><span className={css.member}>L</span><div><strong>{t('member')}</strong><small>{t('account')}</small></div><button aria-label={t('settings')} title={t('settings')} onClick={()=>actions.settings(true)}><Icon name="settings" size={18}/></button></div>
  </footer>
 </aside>
}

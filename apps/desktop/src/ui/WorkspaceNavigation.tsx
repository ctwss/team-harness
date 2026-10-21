import {retainedComposerScopes} from '../../../../packages/demo/browser/showcase-drafts'
import type {UIProps} from '../framework/ui-face'
import {conversationKey} from '../../../../packages/demo/conversation/queries'
import {conversationList,recentConversations,primaryNavigation,isCustomizePage} from '../../../../packages/demo/workspace-navigation'
import {pendingCount} from '../../../../packages/demo/experience'
import {Icon} from './Icon'
import {Select} from './Select'
import css from './Workspace.module.css'

export function Sidebar({useRoute,useData,useStore,actions,go,t}:UIProps){
 const route=useRoute(s=>s),data=useData(s=>s)
 const composers=useStore(s=>s.composers)
 const conversations=recentConversations(conversationList(data,retainedComposerScopes(localStorage,composers))),current=route.page==='task'?conversationKey(data,route.id):''
 const count=pendingCount(data)
 const search=()=>{actions.search(true);go({page:'tasks'})}
 return <aside className={css.sidebar} aria-label={t('navigation')}>
  <div className={css.sidebarScroll}>
   <button className={css.newTask} aria-label={t('newTask')} onClick={()=>{actions.preview(false);actions.context(false);go({page:'overview'})}}><span className={css.glyph}><Icon name="squarePlus" size={18}/></span><span>{t('newTask')}</span><kbd>Ctrl+⇧+O</kbd></button>
   <button className={route.page==='inbox'?css.navActive:css.navItem} aria-label={t('inbox')+(count?' '+count:'')} aria-current={route.page==='inbox'?'page':undefined} title={t('inbox')} onClick={()=>go({page:'inbox'})}><span className={css.glyph}><Icon name="inbox" size={18}/></span><span>{t('inbox')}</span>{count>0&&<span className={css.navCount}>{count}</span>}</button>
   <nav aria-label={t('navigation')}>{primaryNavigation.map(item=><button key={item.page} className={route.page===item.page?css.navActive:css.navItem} aria-current={route.page===item.page?'page':undefined} aria-label={t(item.label)} title={t(item.label)} onClick={()=>go({page:item.page})} data-testid={'nav-'+item.page}><span className={css.glyph}><Icon name={item.icon} size={18}/></span><span>{t(item.label)}</span></button>)}</nav>
   <button className={isCustomizePage(route.page)&&route.page==='team'?css.navActive:css.navItem} aria-label={t('team')} aria-current={route.page==='team'?'page':undefined} title={t('team')} onClick={()=>go({page:'team'})}><span className={css.glyph}><Icon name="team" size={18}/></span><span>{t('team')}</span></button>
   <button className={route.page==='machines'?css.navActive:css.navItem} aria-label={t('machines')} aria-current={route.page==='machines'?'page':undefined} title={t('machines')} onClick={()=>go({page:'machines'})}><span className={css.glyph}><Icon name="machines" size={18}/></span><span>{t('machines')}</span></button>
   <button className={route.page==='infrastructure'?css.navActive:css.navItem} aria-label={t('infrastructure')} aria-current={route.page==='infrastructure'?'page':undefined} title={t('infrastructure')} onClick={()=>go({page:'infrastructure'})}><span className={css.glyph}><Icon name="infrastructure" size={18}/></span><span>{t('infrastructure')}</span></button>
   <button className={css.navItem} aria-label={t('searchConversations')} title={t('searchConversations')} onClick={search}><span className={css.glyph}><Icon name="search" size={18}/></span><span>{t('searchConversations')}</span><kbd>Ctrl+K</kbd></button>
   <div className={css.history}>{conversations.length>0&&<><div className={css.caption}>{t('recent')}</div>{conversations.map(item=><button key={item.id} aria-current={current===item.id?'page':undefined} data-recent-conversation-id={item.id} data-unread={item.unread||undefined} title={item.title} onClick={()=>go({page:'task',id:item.latestId})}><i data-running={!!item.task&&['queued','running'].includes(item.task.status)} data-unread={item.unread||undefined}/>{item.pinned&&<Icon name="pin" size={12}/>}<span>{item.title}</span>{item.done&&<Icon name="check" size={12}/>}{item.favorite&&<Icon name="star" size={12}/>}</button>)}<button className={css.allConversations} onClick={()=>go({page:'tasks'})}>{t('allConversations')}</button></>}</div>
   <button className={route.page==='customize'?css.navActive:css.navItem} aria-label={t('customize')} title={t('customize')} aria-current={route.page==='customize'?'page':undefined} data-testid="nav-customize" onClick={()=>go({page:'customize'})}><span className={css.glyph}><Icon name="sliders" size={18}/></span><span>{t('customize')}</span></button>
  </div>
  <footer className={css.sidebarFooter}>
   <div className={css.workspaceRow}><Select icon="folder" label={t('workspace')} value="current" placeholder={t('workspaceName')} options={[{id:'current',label:t('workspaceName'),disabled:true},{id:'info',label:t('spaceInfo')}]} onChange={()=>go({page:'settings'})}/></div>
   <div className={css.accountRow}><span className={css.member}>L</span><div><strong>{t('member')}</strong><small>{t('account')}</small></div><button aria-label={t('settings')} title={t('settings')} onClick={()=>go({page:'settings'})}><Icon name="settings" size={18}/></button></div>
  </footer>
 </aside>
}

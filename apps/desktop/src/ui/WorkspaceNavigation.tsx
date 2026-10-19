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
  <div className={css.spaceIdentity}><span className={css.caption}>{t('workspace')}</span><div className={css.spaceRow}>
   <Select icon="folder" label={t('workspace')} value="current" placeholder={t('workspaceName')} options={[{id:'current',label:t('workspaceName'),disabled:true},{id:'info',label:t('spaceInfo')}]} onChange={()=>go({page:'settings'})}/>
   <button className={css.inboxButton} aria-label={t('inbox')+(count?' '+count:'')} aria-current={route.page==='inbox'?'page':undefined} title={t('inbox')} onClick={()=>go({page:'inbox'})}><Icon name="inbox" size={17}/>{count>0&&<span>{count}</span>}</button>
  </div></div>
  <button className={css.newTask} aria-label={t('newTask')} onClick={()=>{actions.preview(false);actions.context(false);go({page:'overview'})}}><Icon name="plus" size={18}/><span>{t('newTask')}</span></button>
  <button className={css.navItem} aria-label={t('searchConversations')} title={t('searchConversations')} onClick={search}><span className={css.glyph}><Icon name="search" size={18}/></span><span>{t('searchConversations')}</span></button>
  <nav aria-label={t('navigation')}>{primaryNavigation.map(item=><button key={item.page} className={route.page===item.page?css.navActive:css.navItem} aria-current={route.page===item.page?'page':undefined} aria-label={t(item.label)} title={t(item.label)} onClick={()=>go({page:item.page})} data-testid={'nav-'+item.page}><span className={css.glyph}><Icon name={item.icon} size={18}/></span><span>{t(item.label)}</span></button>)}</nav>
  <div className={css.history}>{conversations.length>0&&<><div className={css.caption}>{t('recent')}</div>{conversations.map(item=><button key={item.id} aria-current={current===item.id?'page':undefined} data-recent-conversation-id={item.id} title={item.title} onClick={()=>go({page:'task',id:item.latestId})}><i data-running={!!item.task&&['queued','running'].includes(item.task.status)}/><span>{item.title}</span></button>)}<button onClick={()=>go({page:'tasks'})}>{t('allConversations')}</button></>}</div>
  <button className={isCustomizePage(route.page)?css.navActive:css.navItem} aria-label={t('customize')} title={t('customize')} aria-current={isCustomizePage(route.page)?'page':undefined} data-testid="nav-customize" onClick={()=>go({page:'customize'})}><span className={css.glyph}><Icon name="sliders" size={18}/></span><span>{t('customize')}</span></button>
  <footer className={css.sidebarFooter}><span className={css.member}>L</span><div><strong>{t('member')}</strong><small>{t('account')}</small></div><button aria-label={t('settings')} title={t('settings')} onClick={()=>go({page:'settings'})}><Icon name="settings" size={18}/></button></footer>
 </aside>
}

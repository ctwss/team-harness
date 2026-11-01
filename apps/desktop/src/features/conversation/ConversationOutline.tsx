import {useEffect,useRef} from 'react'
import {bindConversationOutline} from '../../../../../packages/demo/browser/conversation-outline'
import type {conversationChapters} from '../../../../../packages/demo/conversation/presentation'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './ConversationOutline.module.css'

export function ConversationOutline({chapters,activeId,onNavigate}:{chapters:ReturnType<typeof conversationChapters>;activeId?:string;onNavigate:(id:string)=>void}){
 const menu=useRef<HTMLDetailsElement>(null)
 useEffect(()=>{if(menu.current)return bindConversationOutline(menu.current)},[])
 const navigate=(id:string)=>{
  if(menu.current){menu.current.open=false;menu.current.querySelector('summary')?.focus({preventScroll:true})}
  onNavigate(id)
 }
 return <details ref={menu} className={css.outline} data-testid="project-outline" data-chat-sticky>
  <summary data-chat-disclosure><Icon name="menu" size={14}/><span>{t('projectChapters')}</span><small>{chapters.find(chapter=>chapter.items.some(item=>item.id===activeId))?.title}</small><Icon name="down" size={12}/></summary>
  <nav aria-label={t('projectChapters')}>{chapters.map(chapter=><section key={chapter.id} data-testid="project-milestone" data-chapter-id={chapter.id}>
   <button onClick={()=>navigate(chapter.id)}><strong>{chapter.title}</strong></button><p>{chapter.summary}</p>
   {chapter.plan&&<details className={css.chapterPlan}><summary data-chat-disclosure>{t('projectStagePlan')} · v{chapter.plan.revision}</summary><ol>{chapter.plan.items.map(value=><li key={value}>{value}</li>)}</ol></details>}
   {chapter.items.map(item=><button key={item.id} aria-current={item.id===activeId?'location':undefined} onClick={()=>navigate(item.id)}><small>{item.kind}</small><span>{item.title}</span></button>)}
  </section>)}</nav>
 </details>
}

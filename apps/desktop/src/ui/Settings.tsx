import {useRef,useState} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Word} from '../../../../packages/demo/i18n'
import type {IconName} from '../../../../packages/demo/icons'
import {Icon} from './Icon'
import css from './Settings.module.css'

const sections: {key:Word;icon:IconName}[]=[{key:'generalSettings',icon:'sliders'},{key:'theme',icon:'palette'},{key:'shortcuts',icon:'keyboard'},{key:'demoData',icon:'inbox'},{key:'about',icon:'info'}]
const searchTerms:Partial<Record<Word,Word[]>>={generalSettings:['account','workspaceName','workspace','spaceInfo'],theme:['light','dark'],shortcuts:['searchShortcut','submitShortcut','newlineShortcut','closeShortcut'],demoData:['reset','failScenario','emptyScenario'],about:['disclaimer','localOnly']}
export function Settings({theme,t,onTheme,onReset,onFailure,onClose}:{theme:'light'|'dark';t:(key:Word)=>string;onTheme:(theme:'light'|'dark')=>void;onReset:(empty:boolean)=>void;onFailure:()=>void;onClose:()=>void}){
 const [query,setQuery]=useState(''),[selected,setSelected]=useState<Word>('generalSettings')
 const content=useRef<HTMLDivElement>(null)
 const matches=(key:Word)=>[key,...searchTerms[key]??[]].map(t).join(' ').includes(query.trim())
 const jump=(key:Word)=>{setSelected(key);content.current?.querySelector('[data-section="'+key+'"]')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 return <div className={css.page}><section className={css.window} aria-label={t('settings')}>
  <aside className={css.navigation}><div className={css.identity}><span className={css.logo}><Icon name="mark" size={21}/></span><div><strong>Team Harness</strong><small>{t('workspaceName')}</small></div></div>
   <label className={css.search}><Icon name="search" size={15}/><input aria-label={t('settingsSearch')} placeholder={t('settingsSearch')} value={query} onChange={event=>setQuery(event.target.value)}/></label>
   <p className={css.caption}>{t('settings')}</p><nav aria-label={t('settings')}>{sections.filter(section=>matches(section.key)).map(section=><button key={section.key} aria-current={selected===section.key?'location':undefined} onClick={()=>jump(section.key)}><Icon name={section.icon} size={16}/>{t(section.key)}</button>)}</nav>
   <div className={css.version}><Icon name="mark" size={16}/><span>Team Harness <small>{t('demo')} · Web</small></span></div>
  </aside>
  <div className={css.main}><header className={css.header}><div><h1>{t('settings')}</h1><p>{t('settingsIntro')}</p></div><Button aria-label={t('close')} onClick={onClose}><Icon name="close" size={18}/></Button></header>
   <div ref={content} className={css.scroll}>
    {!sections.some(section=>matches(section.key))&&<p className={css.noResults}>{t('empty')}</p>}
    <section data-section="generalSettings" hidden={!matches('generalSettings')} className={css.section}><h2>{t('spaceInfo')}</h2><p>{t('workspace')} · {t('workspaceName')}</p><p>{t('singleWorkspace')}</p><div className={css.account}><span className={css.avatar}>L</span><div><strong>{t('account')}</strong><p>{t('workspaceName')}</p></div><span className={css.badge}>{t('demo')}</span></div></section>
    <section data-section="theme" hidden={!matches('theme')} className={css.section}><h2>{t('theme')}</h2><p>{t('appearanceHint')}</p><div className={css.themeChoices}>{(['light','dark'] as const).map(value=><button key={value} aria-label={t(value)} aria-pressed={theme===value} onClick={()=>onTheme(value)} className={css.themeChoice}><span className={css.themeCanvas} data-theme-preview={value} aria-hidden="true"><span className={css.miniSidebar}><i/><i/><i/></span><span className={css.miniMain}><i/><span/><span/><b/></span></span><span className={css.themeLabel}>{t(value)}<span className={css.radio}>{theme===value&&<Icon name="check" size={12}/>}</span></span></button>)}</div></section>
    <section data-section="shortcuts" hidden={!matches('shortcuts')} className={css.section}><h2>{t('shortcuts')}</h2><div className={css.rows}>{([['searchShortcut','⌘ / Ctrl','K'],['submitShortcut','Enter'],['newlineShortcut','Shift','Enter'],['closeShortcut','Esc']] as const).map(([key,...keys])=><div key={key} className={css.row}><span>{t(key)}</span><span className={css.keys}>{keys.map(key=><kbd key={key}>{key}</kbd>)}</span></div>)}</div></section>
    <section data-section="demoData" hidden={!matches('demoData')} className={css.section}><h2>{t('demoData')}</h2><p>{t('demoDataHint')}</p><div className={css.rows}>{([{title:'failScenario',hint:'failureHint',action:onFailure},{title:'emptyScenario',hint:'emptyHint',action:()=>onReset(true)},{title:'reset',hint:'resetHint',action:()=>onReset(false)}] as const).map(item=><div key={item.title} className={css.row}><div><strong>{t(item.title)}</strong><p>{t(item.hint)}</p></div><Button variant="outline" onClick={item.action}>{t(item.title)}</Button></div>)}</div></section>
    <section data-section="about" hidden={!matches('about')} className={css.section}><h2>{t('about')}</h2><div className={css.about}><Icon name="mark" size={28}/><div><strong>Team Harness Studio</strong><p>{t('disclaimer')}</p><small>{t('localOnly')}</small></div></div></section>
   </div>
  </div>
 </section></div>
}

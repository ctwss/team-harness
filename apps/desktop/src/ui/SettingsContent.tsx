import type {ReactNode} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Word} from '../../../../packages/demo/i18n'
import type {SettingsViewKind} from '../../../../packages/demo/settings'
import {Icon} from './Icon'
import css from './Settings.module.css'
export interface SettingsContentProps {theme:'light'|'dark';t:(key:Word)=>string;onTheme:(theme:'light'|'dark')=>void;onReset:(empty:boolean)=>void;onFailure:()=>void;capabilities:ReactNode;demoConnections?:ReactNode}
const views:Record<SettingsViewKind,(props:SettingsContentProps)=>ReactNode>={
 general:({t})=><><h2 data-setting-target="spaceInfo">{t('spaceInfo')}</h2><p data-setting-target="workspaceName">{t('workspace')} · {t('workspaceName')}</p><p>{t('singleWorkspace')}</p><div className={css.account} data-setting-target="account"><span className={css.avatar}>L</span><div><strong>{t('account')}</strong><p>{t('workspaceName')}</p></div><span className={css.badge}>{t('demo')}</span></div></>,
 capabilities:({capabilities})=>capabilities,
 appearance:({theme,t,onTheme})=><><h2>{t('theme')}</h2><p>{t('appearanceHint')}</p><div className={css.themeChoices}>{(['light','dark'] as const).map(value=><button key={value} data-setting-target={value} aria-label={t(value)} aria-pressed={theme===value} onClick={()=>onTheme(value)} className={css.themeChoice}><span className={css.themeCanvas} data-theme-preview={value} aria-hidden="true"><span className={css.miniSidebar}><i/><i/><i/></span><span className={css.miniMain}><i/><span/><span/><b/></span></span><span className={css.themeLabel}>{t(value)}<span className={css.radio}>{theme===value&&<Icon name="check" size={12}/>}</span></span></button>)}</div></>,
 shortcuts:({t})=><><h2>{t('shortcuts')}</h2><div className={css.rows}>{([['searchShortcut','⌘ / Ctrl','K'],['submitShortcut','Enter'],['newlineShortcut','Shift','Enter'],['closeShortcut','Esc']] as const).map(([key,...keys])=><div key={key} className={css.row} data-setting-target={key}><span>{t(key)}</span><span className={css.keys}>{keys.map(key=><kbd key={key}>{key}</kbd>)}</span></div>)}</div></>,
 demo:({t,onFailure,onReset,demoConnections})=><><h2>{t('demoData')}</h2><p>{t('demoDataHint')}</p><div className={css.rows}>{([{title:'failScenario',hint:'failureHint',action:onFailure},{title:'emptyScenario',hint:'emptyHint',action:()=>onReset(true)},{title:'reset',hint:'resetHint',action:()=>onReset(false)}] as const).map(item=><div key={item.title} className={css.row} data-setting-target={item.title}><div><strong>{t(item.title)}</strong><p>{t(item.hint)}</p></div><Button variant="outline" onClick={item.action}>{t(item.title)}</Button></div>)}</div>{demoConnections}</>,
 about:({t})=><><h2>{t('about')}</h2><div className={css.about}><Icon name="mark" size={28}/><div><strong>Team Harness Studio</strong><p data-setting-target="disclaimer">{t('disclaimer')}</p><small data-setting-target="localOnly">{t('localOnly')}</small></div></div></>,
}
export function SettingsContent({view,...props}:SettingsContentProps&{view:SettingsViewKind}){return views[view](props)}

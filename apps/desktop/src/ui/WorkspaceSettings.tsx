import {useEffect,useState} from 'react'
import {Button,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {UIProps} from '../framework/ui-face'
import {capabilitySession} from '../../../../packages/demo/capabilities'
import {customizeSection,isCustomizePage} from '../../../../packages/demo/workspace-navigation'
import {Settings} from './Settings'
import {Capabilities} from './Capabilities'
import {Icon} from './Icon'
import css from './Workspace.module.css'

/** Own the settings lifetime and session cache, while actions remain in the DSH store. */
export function WorkspaceSettings(props:UIProps){
 const {actions,t,go}=props,state=props.useStore(s=>s),route=props.useRoute(s=>s)
 const configuration=props.useData(s=>s),theme=configuration.theme
 const [capabilityCache,setCapabilityCache]=useState(capabilitySession)
 /* Direct #/settings has no background page: open over the overview fallback without leaving a second settings route. */
 useEffect(()=>{if(route.page==='settings'){actions.settings(true);go({page:'overview'})}else if(isCustomizePage(route.page)){actions.capabilities(customizeSection(route.page,route.section),route.page==='infrastructure'||route.section==='resources'?'resources':route.id??'');go({page:'overview'})}},[route.page,route.id,route.section,actions,go])
 const closeSettings=()=>{actions.settings(false);if(route.page==='settings')go({page:'overview'});if(state.settingsPanel==='assistantCapabilities')requestAnimationFrame(()=>{const active=document.activeElement;if(!active||active===document.body||!active.isConnected)document.querySelector<HTMLElement>(state.capabilitySection==='environments'?'[aria-label=执行位置]':'[aria-label=选择连接器]')?.focus({preventScroll:true})})}
 return <>
 <Settings open={state.settingsOpen} capabilitySection={state.capabilitySection} onCapabilitySelect={section=>actions.capabilities(section)} selected={state.settingsPanel} onSelect={actions.settingsPanel} capabilities={<Capabilities {...props} session={capabilityCache}/>} demoConnections={<div className={css.demoConnections}><h3>{t('capabilityDemoTools')}</h3><p>{t('capabilityDemoToolsHint')}</p>{configuration.appConnections.map(connection=><Button key={connection.id} variant="outline" onClick={()=>void props.connectorFailure(connection.id)}>{connection.name} · {t('connectorFail')}</Button>)}{configuration.machines.map(machine=><Button key={machine.id} variant="outline" onClick={()=>void props.connectionFailure(machine.id)}>{machine.name} · {t('connectionFailure')}</Button>)}</div>} theme={theme} t={t} onTheme={value=>void props.theme(value)} onReset={empty=>props.actions.confirmation(empty?'empty':'reset')} onFailure={()=>{actions.settings(false);void props.create('演示：设计并实现团队首页','developer','workstation',true)}} onClose={closeSettings}/>
 <Modal open={!!state.confirmation} onClose={()=>actions.confirmation(null)} title={t('reset')} headless className={css.confirmation} backdropBlur={false}>
  <header><h2>{t('reset')}</h2><Button aria-label={t('close')} onClick={()=>actions.confirmation(null)}><Icon name="close" size={18}/></Button></header><p>{t('resetConfirm')}</p><footer><Button variant="outline" data-modal-autofocus onClick={()=>actions.confirmation(null)}>{t('cancel')}</Button><Button variant="primary" onClick={async()=>{const ok=await props.reset(state.confirmation==='empty');if(ok){setCapabilityCache(capabilitySession());actions.resetComposers();actions.clear();actions.settings(false);actions.confirmation(null)}}}>{t('confirm')}</Button></footer>
 </Modal>
 </>
}

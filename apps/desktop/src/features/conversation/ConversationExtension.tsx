import {Component,type ReactNode} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {ConversationPanelView} from '../../../../../packages/demo/conversation-panels'
import type {ConversationExtensionProps} from '../../framework/ui-face'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Chat.module.css'


/** Default presentation also serves unavailable or unrecognised plugin renderers. */
export function ConversationExtension({view,onOpen}:ConversationExtensionProps){
 return <section className={css.extension} data-testid="conversation-plugin" data-plugin-id={view.id}>
  <Icon name={view.kind==='notice'?'activity':'sparkles'} size={16}/>
  <div><strong>{view.title}</strong><p>{view.description}</p></div>
  {view.kind!=='notice'&&<Button onClick={onOpen}>{t('pluginOpen')}<Icon name="chevron" size={14}/></Button>}
 </section>
}

export class ConversationExtensionBoundary extends Component<{view:ConversationPanelView;children:ReactNode},{failed:boolean}>{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<ConversationExtension view={{...this.props.view,kind:'notice',title:t('pluginUnavailable'),description:t('pluginUnavailableHint'),actions:[]}} onOpen={()=>{}}/>:this.props.children}
}

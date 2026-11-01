import type {UIProps} from '../../framework/ui-face'
import {conversationArtifact,relatedContent} from '../../../../../packages/demo/conversation/queries'
import {conversationResources} from '../../../../../packages/demo/conversation/tool-detail'
import {presentConversation} from '../../../../../packages/demo/conversation/presentation'
import {conversationTask} from '../../../../../packages/demo/collaboration'
import {useState} from 'react'
import {Button,Menu} from '@deepseek-ai/dsh-client-ui-primitives'
import type {ProductMenuEntry as MenuEntry} from '../../framework/Menu'
import type {Artifact} from '../../../../../packages/demo/model'
import {Icon} from '../../ui/Icon'
import css from './RelatedContent.module.css'

const contextIcons={plan:'tasks',files:'folder',plugin:'cable',details:'info'} as const
function resourceMenuItems(options:ReturnType<typeof relatedContent>,artifacts:readonly Artifact[],t:UIProps['t']):MenuEntry[]{
 const byId=new Map(artifacts.map(artifact=>[artifact.id,artifact]))
 const groups=[{id:'artifacts',entries:options.filter(option=>option.artifactId)},{id:'chatContext',entries:options.filter(option=>option.panel)}] as const
 const items:MenuEntry[]=[]
 for(const group of groups){
  if(!group.entries.length)continue
  if(items.length)items.push({type:'separator',id:group.id+'-separator'})
  items.push({type:'label',id:group.id,text:t(group.id)})
  for(const option of group.entries){
   const artifact=option.artifactId?byId.get(option.artifactId):undefined
   const icon=option.panel?contextIcons[option.panel]:artifact?.kind==='website'?'build':'tasks'
   items.push({id:option.id,icon:<Icon name={icon} size={16}/>,label:<span className={css.label} data-related-option={option.id} title={option.label}><span>{option.label}</span>{artifact&&<small aria-hidden="true">v{artifact.version}</small>}</span>})
  }
 }
 return items
}

export function RelatedContent(props:UIProps){
 const [open,setOpen]=useState(false)
 const data=props.useData(s=>s),route=props.useRoute(s=>s),view=props.useStore(s=>s)
 const task=conversationTask(data,route.id??'')
 if(!task)return null
 const conversation=presentConversation(data,task.id,props.panels)
 const resources=conversationResources(data,task.id)
 const pluginTask=conversation.turns.slice().reverse().find(turn=>props.panels.resolve(turn.task,conversationArtifact(data,turn.task.id),conversation.key).some(panel=>panel.surfaces.includes('panel')))?.task
 const options=relatedContent(data,task.id,[...(conversation.work?.plan||conversation.work?.goal?['plan' as const]:[]),...(resources.uploads.length||resources.families.length||resources.replies.length||resources.links.length?['files' as const]:[]),...(pluginTask?['plugin' as const]:[]),'details'])
 const items=resourceMenuItems(options,data.artifacts,props.t)
 return <div className="conversation-resources"><Menu open={open} onClose={()=>setOpen(false)} portal side="bottom" align="end" autoFocus selectedId={view.contextOpen?'context:'+view.workPanel:'artifact:'+view.selected} items={items} listClassName={css.menu} onSelect={id=>{setOpen(false);const item=options.find(option=>option.id===id);if(item?.artifactId)props.actions.selected(item.artifactId,task.id);else if(item?.panel)props.actions.workPanel(item.panel,item.panel==='plugin'?pluginTask?.id:task.id)}} anchor={<Button className={css.trigger} aria-label={props.t('relatedContent')} title={props.t('relatedContent')} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Icon name="artifacts" size={16}/><span>{props.t('relatedContent')}</span><Icon name="down" size={12}/></Button>}/></div>
}

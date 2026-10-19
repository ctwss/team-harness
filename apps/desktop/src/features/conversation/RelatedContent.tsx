import type {UIProps} from '../../framework/ui-face'
import {conversationArtifact,relatedContent} from '../../../../../packages/demo/conversation/queries'
import {presentConversation} from '../../../../../packages/demo/conversation/presentation'
import {conversationTask} from '../../../../../packages/demo/collaboration'
import {Select} from '../../ui/Select'
export function RelatedContent(props:UIProps){
 const data=props.useData(s=>s),route=props.useRoute(s=>s),view=props.useStore(s=>s)
 const task=conversationTask(data,route.id??'')
 if(!task)return null
 const conversation=presentConversation(data,task.id,props.panels)
 const pluginTask=conversation.turns.slice().reverse().find(turn=>props.panels.resolve(turn.task,conversationArtifact(data,turn.task.id),conversation.key).some(panel=>panel.surfaces.includes('panel')))?.task
 const options=relatedContent(data,task.id,[...(conversation.work?.plan||conversation.work?.goal?['plan' as const]:[]),...(conversation.files.length?['files' as const]:[]),...(pluginTask?['plugin' as const]:[]),'details'])
 return <div className="conversation-resources"><Select label={props.t('relatedContent')} icon="artifacts" placeholder={props.t('relatedContent')} value={view.contextOpen?'context:'+view.workPanel:'artifact:'+view.selected} options={options} onChange={id=>{const item=options.find(option=>option.id===id);if(item?.artifactId)props.actions.selected(item.artifactId,task.id);else if(item?.panel)props.actions.workPanel(item.panel,item.panel==='plugin'?pluginTask?.id:task.id)}}/></div>
}

import {navigateResourceTabs,focusResourceTab,revealResourceTab} from '../../../../../packages/demo/browser/workspace-tabs'
import {useEffect,useMemo,useRef,useState} from 'react'
import type {UIProps} from '../../framework/ui-face'
import {workspaceResource,rememberWorkspaceResource,rememberWorkspaceVisit,closeWorkspaceResource,type WorkspaceResource} from '../../../../../packages/demo/conversation/workspace-resources'
import {Icon} from '../../ui/Icon'

export function WorkspaceResources({scope,taskId,artifactId,...props}:UIProps&{scope:string;taskId:string;artifactId?:string}){
 const data=props.useData(s=>s),view=props.useStore(s=>s)
 const [resources,setResources]=useState<WorkspaceResource[]>([])
 const history=useRef<string[]>([])
 const current=useMemo(()=>workspaceResource(data,scope,view.contextOpen?view.workPanel==='attachment'&&view.attachmentSelection?{kind:'attachment',selection:view.attachmentSelection}:(view.workPanel==='tool'||view.workPanel==='job'||view.workPanel==='question'||view.workPanel==='sources'||view.workPanel==='link')&&view.toolSelection?{kind:view.workPanel,selection:view.toolSelection}:{kind:'panel',panel:view.workPanel==='tool'||view.workPanel==='job'||view.workPanel==='question'||view.workPanel==='attachment'||view.workPanel==='sources'||view.workPanel==='link'?'details':view.workPanel,taskId:view.panelTaskId||taskId}:{kind:'artifact',artifactId:artifactId??''}),[data,scope,view.contextOpen,view.workPanel,view.toolSelection,view.attachmentSelection,view.panelTaskId,taskId,artifactId])
 useEffect(()=>{history.current=[]},[scope])
 useEffect(()=>{if(current){history.current=rememberWorkspaceVisit(history.current,current.id);setResources(previous=>rememberWorkspaceResource(previous,current))}},[current])
 useEffect(()=>{const frame=requestAnimationFrame(revealResourceTab);return ()=>cancelAnimationFrame(frame)},[current?.id])
 const scoped=resources.filter(resource=>workspaceResource(data,scope,resource.target))
 const visible=current?rememberWorkspaceResource(scoped,current):scoped
 function activate(resource:WorkspaceResource){
  const target=resource.target
  if(target.kind==='artifact')props.actions.selected(target.artifactId,taskId)
  else if(target.kind==='tool')props.actions.tool(target.selection)
  else if(target.kind==='job')props.actions.job(target.selection)
  else if(target.kind==='question')props.actions.questionPreview(target.selection)
  else if(target.kind==='sources')props.actions.searchSources(target.selection)
  else if(target.kind==='link')props.actions.answerLink(target.selection)
  else if(target.kind==='attachment')props.actions.attachment(target.selection)
  else props.actions.workPanel(target.panel,target.taskId)
 }
 function close(resource:WorkspaceResource){
  const next=closeWorkspaceResource(visible,resource.id,history.current)
  history.current=history.current.filter(id=>id!==resource.id)
  setResources(next.resources)
  if(current?.id===resource.id){if(next.next)activate(next.next);else{props.actions.context(false);props.actions.preview(false)}}
  requestAnimationFrame(focusResourceTab)
 }
 return <div className="th-resource-tabs" data-testid="resource-tabs"><div role="tablist" aria-label={props.t('resourceTabs')} onKeyDown={navigateResourceTabs}>{visible.map(resource=><div className="th-resource-tab" key={resource.id} data-active={current?.id===resource.id||undefined}><button role="tab" data-resource-tab={resource.id} aria-selected={current?.id===resource.id} tabIndex={current?.id===resource.id?0:-1} title={resource.description} onClick={()=>activate(resource)}><Icon name={resource.icon} size={15}/><span>{resource.label}</span>{resource.target.kind==='artifact'&&<small>v{resource.version}</small>}</button><button className="th-resource-tab-close" aria-label={props.t('closeResource')+' · '+resource.label} title={props.t('closeResource')} onClick={()=>close(resource)}><Icon name="close" size={13}/></button></div>)}</div><button className="th-resource-add" aria-label={props.t('files')} title={props.t('files')} onClick={()=>props.actions.workPanel('files',taskId)}><Icon name="folder" size={16}/></button>{view.contextOpen&&view.workPanel==='job'&&<><button className="th-resource-add" data-testid="job-panel-expand" aria-label={props.t(view.readerExpanded?'restoreReader':'expandReader')} title={props.t(view.readerExpanded?'restoreReader':'expandReader')} aria-pressed={view.readerExpanded} onClick={()=>props.actions.readerExpanded(!view.readerExpanded)}><Icon name={view.readerExpanded?'panel':'expand'} size={16}/></button><button className="th-resource-add" data-testid="job-panel-close" aria-label={props.t('close')} onClick={()=>props.actions.context(false)}><Icon name="close" size={16}/></button></>}</div>
}

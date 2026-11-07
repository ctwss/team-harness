import {useEffect,useRef,useState} from 'react'
import type {ConversationContent} from '../../../../../packages/demo/conversation/presentation'
import type {LocalProject,ProjectDeliveryCommand} from '../../../../../packages/demo/conversation/project-delivery'
import {timelineTimeLabel} from '../../../../../packages/demo/conversation/timeline-time'
import {observeDetailsMenu} from '../../../../../packages/demo/browser/details-menu'
import {text as t} from '../../../../../packages/demo/i18n'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {Icon} from '../../ui/Icon'
import {WebPublishPanel} from './WebPublishPanel'
import {WebPublishSuccess} from './WebPublishSuccess'
import css from './ProjectDeliveryCard.module.css'

type Item=Extract<ConversationContent,{kind:'artifact'}>
type Project=NonNullable<Item['projectDelivery']>
function ProjectCardActions({project,artifactId,active,onShow,onDashboard}:{project:Project;artifactId:string;active:boolean;onShow:(dialog:'publish'|'rollback')=>void;onDashboard:()=>void}){
 const menu=useRef<HTMLDetailsElement>(null)
 useEffect(()=>{if(menu.current)return observeDetailsMenu(menu.current)},[project.canManage,project.publishedId,artifactId])
 if(!project.canManage)return null
 if(project.publishedId!==artifactId)return <button type="button" className="th-mobile-project-action" data-project-delivery-action={active?'publish':'rollback'} onClick={()=>onShow(active?'publish':'rollback')}>{t(active?'mobileProjectPublish':'mobileProjectRollback')}</button>
 return <div className="th-web-project-published-actions"><button type="button" className="th-mobile-project-action" data-project-dashboard onClick={onDashboard}>{t('webProjectDashboard')}</button><details ref={menu} className="th-web-project-menu"><summary aria-label={t('webProjectMore')}><Icon name="more" size={16}/></summary><div role="menu"><button type="button" role="menuitem" disabled title={t('webProjectVisitUnavailable')}>{t('webProjectVisit')}</button>{active&&<button type="button" role="menuitem" data-project-publish-settings onClick={event=>{event.currentTarget.closest('details')!.open=false;onShow('publish')}}>{t('webProjectPublishSettings')}</button>}<button type="button" role="menuitem" disabled={active} data-project-delivery-action="rollback" onClick={event=>{event.currentTarget.closest('details')!.open=false;onShow('rollback')}}>{t('mobileProjectRollback')}</button></div></details></div>
}
export function ProjectDeliveryCard({item,onOpen,onAction,onExplain}:{item:Item;onOpen:(active:boolean,view?:'preview'|'dashboard')=>void;onAction:(artifactId:string,command:ProjectDeliveryCommand)=>Promise<boolean|undefined>;onExplain:(prompt:string)=>void}){
 const project=item.projectDelivery!,active=project.activeId===item.artifact.id
 const [dialog,setDialog]=useState<'publish'|'rollback'|'success'>(),[visibility,setVisibility]=useState<'private'|'team'|'link'|'public'>(project.visibility??'private'),[busy,setBusy]=useState(false),[publishing,setPublishing]=useState(false),[publishCancelled,setPublishCancelled]=useState(false),[wasPublished,setWasPublished]=useState(false),[projectPicker,setProjectPicker]=useState(false),[projectPending,setProjectPending]=useState<LocalProject>(),[projectDone,setProjectDone]=useState(''),[projectBusy,setProjectBusy]=useState(false),[failedThumbnail,setFailedThumbnail]=useState<string>(),pending=useRef(false),cancelled=useRef(false),card=useRef<HTMLElement>(null)
 useEffect(()=>{if(dialog!=='success')return;const frame=requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-web-publish-success-close]')?.focus());return()=>cancelAnimationFrame(frame)},[dialog])
 async function submit(){
  if(!dialog||dialog==='success'||pending.current)return
  pending.current=true;setBusy(true)
  if(dialog==='publish'){cancelled.current=false;setPublishing(true);setPublishCancelled(false);await new Promise(resolve=>setTimeout(resolve,650));if(cancelled.current){pending.current=false;setBusy(false);setPublishing(false);return}}
  try{const command:ProjectDeliveryCommand=dialog==='publish'?{kind:'publish',expectedActiveArtifactId:project.activeId,visibility}:{kind:'rollback',expectedActiveArtifactId:project.activeId};if(await onAction(item.artifact.id,command)){if(command.kind==='publish'&&project.platform!=='mobile'){setWasPublished(!!project.publishedId);setDialog('success')}else setDialog(undefined);if(command.kind==='rollback')onOpen(false,'preview')}}finally{pending.current=false;setBusy(false);setPublishing(false)}
 }
 function cancelPublish(){if(!publishing)return;cancelled.current=true;setPublishCancelled(true)}
 async function addProject(choice:LocalProject){if(projectBusy)return;setProjectBusy(true);try{if(await onAction(item.artifact.id,{kind:'add-to-project',expectedActiveArtifactId:project.activeId,projectId:choice.id,projectName:choice.name})){setProjectDone(choice.name);setProjectPicker(false);setProjectPending(undefined);requestAnimationFrame(()=>card.current?.querySelector<HTMLElement>('[data-project-dashboard]')?.focus({preventScroll:true}))}}finally{setProjectBusy(false)}}
 function chooseProject(choice:LocalProject){if(choice.websiteFamilyId&&choice.websiteFamilyId!==project.familyId){setProjectPending(choice);setProjectPicker(false)}else void addProject(choice)}
 function newProject(){const number=(project.projects?.length??0)+1;chooseProject({id:'project-new-'+number,name:t('webProjectNewName').replace('{number}',String(number))})}
 async function changeProject(command:ProjectDeliveryCommand){
  if(pending.current)return false
  pending.current=true;setBusy(true)
  try{return await onAction(item.artifact.id,command)}finally{pending.current=false;setBusy(false)}
 }
 function show(value:'publish'|'rollback'){setVisibility(project.visibility??'private');setDialog(value)}
 function closeSuccess(){setDialog(undefined);requestAnimationFrame(()=>card.current?.querySelector<HTMLElement>('[data-project-dashboard]')?.focus({preventScroll:true}))}
 function closeDialog(){if(busy)return;if(dialog==='success'||project.publishedId===item.artifact.id&&!mobile)closeSuccess();else setDialog(undefined)}
 const mobile=project.platform==='mobile',game=project.platform==='game'
 const title=dialog==='success'?t('webPublishSuccessTitle'):dialog==='rollback'?t('mobileProjectRollbackTitle'):t(mobile?'mobileProjectPublishTitle':game?'gameProjectPublishTitle':'webProjectPublishTitle')
 const thumbnail=item.artifact.projectThumbnail
 const preview=<button type="button" className="th-web-project-preview" data-preview-open={item.artifact.id} disabled={project.readOnly} aria-label={t('open')+' '+item.artifact.title} onClick={()=>onOpen(true,'preview')}>{thumbnail&&thumbnail!==failedThumbnail?<img src={thumbnail} alt="" onError={()=>setFailedThumbnail(thumbnail)}/>:<><Icon name={game?'build':'browser'} size={28}/><span>{t('projectPreviewUnavailable')}</span></>}</button>
 return <>
 {mobile?<section className={'th-mobile-project-card '+css.projectCard} data-testid="task-result" data-task-result data-mobile-project={item.artifact.id}>
  <button type="button" className="th-mobile-project-open" data-preview-open={item.artifact.id} disabled={project.readOnly} onClick={()=>onOpen(true,'preview')} aria-label={t('open')+' '+item.artifact.title}>
   <span className={'th-mobile-project-icon'+(item.artifact.development?.expenseRelease?' '+css.expenseIcon:'')} aria-hidden="true"><Icon name={item.artifact.development?.expenseRelease?'listChecks':'build'} size={20}/></span><span className="th-mobile-project-info"><strong>{item.artifact.title}</strong><small>{item.artifact.created>0?timelineTimeLabel(item.artifact.created):'v'+item.artifact.version}</small></span>
  </button>
  {project.canManage&&<><button type="button" className="th-mobile-project-action" data-mobile-project-action={active?'publish':'rollback'} onClick={()=>show(active?'publish':'rollback')}>{t(active?'mobileProjectPublish':'mobileProjectRollback')}</button><button type="button" className="th-mobile-project-action" data-project-add onClick={()=>setProjectPicker(true)}>{t('webProjectAdd')}</button></>}
 </section>:<section ref={card} className="th-web-project-card" data-testid="task-result" data-task-result data-project-card={item.artifact.id} data-project-platform={project.platform}>
  {game&&preview}<div className="th-web-project-header"><button type="button" className="th-web-project-info" disabled={project.readOnly} onClick={()=>onOpen(true,'preview')} aria-label={t('open')+' '+item.artifact.title}><span className="th-web-project-icon"><Icon name={game?'build':'browser'} size={16}/></span><span><strong>{item.artifact.title}</strong><small>{project.publishedId===item.artifact.id?t('projectPublished'):t('projectUnpublished')} · {item.artifact.created>0?timelineTimeLabel(item.artifact.created):'v'+item.artifact.version}{game?' · '+t('projectGame'):''}{project.projectName?' · '+t('webProjectLinked').replace('{project}',project.projectName):''}{projectDone?' · '+t('webProjectAddSuccess').replace('{project}',projectDone):''}</small></span></button><ProjectCardActions project={project} artifactId={item.artifact.id} active={active} onShow={show} onDashboard={()=>onOpen(true,'dashboard')}/>{project.canManage&&<button type="button" className="th-mobile-project-action" data-project-add onClick={()=>setProjectPicker(true)}>{t('webProjectAdd')}</button>}</div>{!game&&preview}
 </section>}
 <Modal open={!!dialog} title={title} onClose={closeDialog} closeLabel={t('close')} backdropBlur={false} className={'th-mobile-project-dialog'+(mobile?' '+css.projectDialog:'')}>
   {dialog==='success'?<WebPublishSuccess visibility={visibility} update={wasPublished} onManage={()=>setDialog('publish')} onClose={closeSuccess}/>:dialog==='publish'&&!mobile?<WebPublishPanel project={project} visibility={visibility} busy={busy} publishing={publishing} publishCancelled={publishCancelled} onCancelPublish={cancelPublish} onVisibility={setVisibility} onAuto={enabled=>void changeProject({kind:'set-auto-publish',expectedActiveArtifactId:project.activeId,enabled})} onInvite={(kind,email)=>changeProject({kind,expectedActiveArtifactId:project.activeId,email})} onPublish={()=>void submit()} onClose={closeDialog} onExplain={prompt=>{setDialog(undefined);onExplain(prompt)}}/>:<>
    {dialog==='publish'?<><p>{t(project.publishedId?'mobileProjectPublished':'mobileProjectNotPublished')}{project.publishedId===project.activeId?' · v'+item.artifact.version:''}</p><fieldset><legend>{t('mobileProjectScope')}</legend>{(['private','link','public'] as const).map(value=><label key={value}><input type="radio" name={'mobile-project-visibility-'+item.artifact.id} value={value} checked={visibility===value} onChange={()=>setVisibility(value)}/>{t(value==='private'?'mobileProjectPrivate':value==='link'?'mobileProjectLink':'mobileProjectPublic')}</label>)}</fieldset></>:<p>{t('mobileProjectRollbackHint')} · v{item.artifact.version}</p>}
    <small>{t(mobile?'mobileProjectMock':'webProjectMock')}</small><footer><button type="button" disabled={busy} onClick={()=>setDialog(undefined)}>{t('close')}</button><button type="button" className="th-mobile-project-confirm" data-mobile-project-confirm disabled={busy} onClick={()=>void submit()}>{t(dialog==='rollback'?'mobileProjectConfirmRollback':'mobileProjectConfirmPublish')}</button></footer>
   </>}
  </Modal>
 <Modal open={projectPicker} title={t('webProjectAddTitle')} onClose={()=>{if(!projectBusy)setProjectPicker(false)}} closeLabel={t('close')} className="th-mobile-project-dialog"><div className="th-project-pick" data-project-picker>{project.projects.map(choice=><button type="button" key={choice.id} data-project-option={choice.id} disabled={projectBusy} onClick={()=>chooseProject(choice)}><span>{choice.name}</span>{choice.websiteFamilyId&&choice.websiteFamilyId!==project.familyId&&<small>{t('webProjectReplaceTitle')}</small>}</button>)}<button type="button" data-project-new disabled={projectBusy} onClick={newProject}>{t('webProjectAddNew')}</button></div><footer><button type="button" disabled={projectBusy} onClick={()=>setProjectPicker(false)}>{t('close')}</button></footer></Modal>
 <Modal open={!!projectPending} title={t('webProjectReplaceTitle')} onClose={()=>{if(!projectBusy)setProjectPending(undefined)}} closeLabel={t('close')} className="th-mobile-project-dialog"><p data-project-replace-body>{t('webProjectReplaceBody').replace('{project}',projectPending?.name??'').replace('{newSite}',item.artifact.title)}</p><footer><button type="button" disabled={projectBusy} onClick={()=>setProjectPending(undefined)}>{t('close')}</button><button type="button" data-project-replace-confirm disabled={projectBusy} onClick={()=>projectPending&&void addProject(projectPending)}>{t('webProjectReplaceConfirm')}</button></footer></Modal>
 </>
}

import {useRef,useState} from 'react'
import {canClaimProjectIntegration,projectIntegrationDescription,projectIntegrationState,projectIntegrationTitle,type ProjectIntegrationEvent} from '../../../../../packages/demo/conversation/project-integration'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function ProjectIntegration({event,onAction,onInspect,onOpen}:{event:ProjectIntegrationEvent;onAction?:WorkCardHandler;onInspect?:()=>void;onOpen?:()=>void}){
 const [busy,setBusy]=useState(false),pending=useRef(false),state=projectIntegrationState(event)
 async function claim(){if(!onAction||pending.current||!canClaimProjectIntegration(event))return;pending.current=true;setBusy(true);try{onInspect?.();await onAction(event.id,{kind:'project-integration',childId:event.id,command:{kind:'simulate-claim'}})}finally{pending.current=false;setBusy(false)}}
 return <section className="th-project-integration" data-project-integration={event.id} data-project-integration-state={state}><div className="th-project-integration-icon"><Icon name="cable" size={19}/></div><div className="th-project-integration-copy"><strong>{projectIntegrationTitle(event)}</strong><small className={state==='error'?'th-project-integration-error':undefined}>{projectIntegrationDescription(event)} · 本地模拟</small></div>
  {state==='pending'?<span className="th-project-integration-loading" role="status" aria-label={t('running')}/>:event.provider==='shopify'&&canClaimProjectIntegration(event)&&onAction?<button type="button" data-project-integration-claim disabled={busy} onClick={()=>void claim()}>模拟认领</button>:(state!=='available'||!event.readOnly)&&onOpen?<button type="button" data-project-integration-view onClick={()=>{onInspect?.();onOpen()}}>查看</button>:null}

 </section>
}

import {useRef,useState} from 'react'
import {canClaimProjectIntegration,projectIntegrationDescription,projectIntegrationState,projectIntegrationTitle,type ProjectIntegrationEvent} from '../../../../../packages/demo/conversation/project-integration'
import {timelineTimeLabel} from '../../../../../packages/demo/conversation/timeline-time'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {Icon} from '../../ui/Icon'

export function ProjectIntegrationDetail({event,onAction}:{event:ProjectIntegrationEvent;onAction?:WorkCardHandler}){
 const [busy,setBusy]=useState(false),pending=useRef(false),state=projectIntegrationState(event)
 async function claim(){if(!onAction||pending.current||!canClaimProjectIntegration(event))return;pending.current=true;setBusy(true);try{await onAction(event.id,{kind:'project-integration',childId:event.id,command:{kind:'simulate-claim'}})}finally{pending.current=false;setBusy(false)}}
 return <section className="th-project-integration-workspace" data-testid="tool-detail" data-tool-id={event.id}><header><span><Icon name="cable" size={20}/></span><div><h2>{event.provider==='shopify'?'Shopify 项目集成':'Stripe 沙盒集成'}</h2><p>项目设置 · 本地模拟</p></div></header><div className="th-project-integration-detail" data-testid="project-integration-detail" data-project-integration-state={state}><h3>{projectIntegrationTitle(event)}</h3><p>{projectIntegrationDescription(event)}</p>{event.claimedAt!==undefined&&<p>记录时间：{timelineTimeLabel(event.claimedAt)}</p>}{event.expiresAt!==undefined&&<p>到期时间：{timelineTimeLabel(event.expiresAt)}</p>}<small>本地模拟记录；不会连接商店、支付账户或打开认领链接。</small>{canClaimProjectIntegration(event)&&onAction&&<button type="button" data-project-detail-claim disabled={busy} onClick={()=>void claim()}>模拟认领</button>}</div></section>
}

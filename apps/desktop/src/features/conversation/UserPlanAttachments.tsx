import {attachmentReady,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {timelineFullTime} from '../../../../../packages/demo/conversation/timeline-time'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/user-plan-attachment.css'
export function UserPlanAttachments({files,created,onPreview}:{files:ChatAttachment[];created:number;onPreview:(file:ChatAttachment,trigger:HTMLElement)=>void}){
 const plans=files.filter(file=>file.userPlan&&attachmentReady(file))
 return plans.length?<div className="th-user-plans" data-user-plan-list>{plans.map(file=>{const time=file.userPlan?.createdAt??created;return <button type="button" key={file.id} data-user-plan={file.id} onClick={event=>onPreview(file,event.currentTarget)}><span className="th-user-plan-icon"><Icon name="listChecks" size={16}/></span><span className="th-user-plan-copy"><strong>{file.name}</strong><small>{time>0?t('userPlanCreated').replace('{time}',timelineFullTime(time)):t('userPlanType')}</small></span></button>})}</div>:null
}

import {useEffect,useRef,useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {canManageSchedule,type ScheduleCommand,type ScheduleOutput} from '../../../../../packages/demo/conversation/scheduled-task'
import {observeDetailsMenu} from '../../../../../packages/demo/browser/details-menu'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function ScheduledTask({eventId,output,compact=false,onOpen,onAction}:{eventId:string;output:ScheduleOutput;compact?:boolean;onOpen?:()=>void;onAction?:WorkCardHandler}){
 const [dialog,setDialog]=useState<'edit'|'delete'|null>(null),[busy,setBusy]=useState(false)
 const [draft,setDraft]=useState({name:output.name,detail:output.detail,repeat:output.snapshot?.repeat??'',timezone:output.snapshot?.timezone??''})
 const menu=useRef<HTMLDetailsElement>(null),available=canManageSchedule(output)&&!!onAction,snapshot=output.snapshot
 useEffect(()=>menu.current?observeDetailsMenu(menu.current):undefined,[available])
 function edit(){setDraft({name:output.name,detail:output.detail,repeat:snapshot?.repeat??'',timezone:snapshot?.timezone??''});setDialog('edit')}
 async function perform(command:ScheduleCommand){if(!available||busy)return;setBusy(true);try{if(await onAction!(eventId,{kind:'schedule',childId:eventId,command}))setDialog(null)}finally{setBusy(false)}}
 const open=canManageSchedule(output)?onOpen:undefined
 return <><section className="th-schedule-card" data-testid="scheduled-task" data-schedule-id={eventId} data-schedule-status={snapshot?.status??'unavailable'}>
  <header><button type="button" className="th-schedule-title" disabled={!open} onClick={open} aria-label={t('scheduleOpen')+' · '+output.name}><Icon name="tasks" size={16}/><strong>{output.name}</strong>{snapshot?.status==='paused'&&<small>{t('schedulePaused')}</small>}{snapshot?.status==='deleted'&&<small>{t('scheduleDeleted')}</small>}</button>
   {available&&<details ref={menu} className="th-schedule-menu"><summary aria-label={t('scheduleActions')}>···</summary><div role="menu"><button type="button" role="menuitem" data-schedule-pause onClick={()=>{menu.current!.open=false;void perform({kind:snapshot!.status==='active'?'pause':'resume'})}}>{t(snapshot?.status==='active'?'schedulePause':'scheduleResume')}</button><button type="button" role="menuitem" data-schedule-test disabled={busy} onClick={()=>{menu.current!.open=false;void perform({kind:'test-run'})}}>{t('scheduleTestRun')}</button><button type="button" role="menuitem" data-schedule-edit onClick={()=>{menu.current!.open=false;edit()}}>{t('scheduleEdit')}</button><button type="button" role="menuitem" data-schedule-delete onClick={()=>{menu.current!.open=false;setDialog('delete')}}>{t('scheduleDelete')}</button><span>{t('scheduleUnavailable')}</span></div></details>}</header>
  {!compact&&<><p>{output.detail}</p>{snapshot&&<dl><div><dt>{t('scheduleRepeat')}</dt><dd>{snapshot.repeat||t('scheduleUnknown')}</dd></div><div><dt>{t('scheduleNext')}</dt><dd>{snapshot.nextRun||t('scheduleUnknown')}{snapshot.nextRun&&snapshot.timezone?' ('+snapshot.timezone+')':''}</dd></div></dl>}{available&&<div className="th-schedule-auto"><label data-schedule-auto-label><span>{t('scheduleAuto')}</span><input data-schedule-auto type="checkbox" checked={snapshot!.autoApprove} disabled={busy} onChange={event=>void perform({kind:'auto-approve',enabled:event.target.checked})}/></label><small>{t('scheduleAutoHint')}</small></div>}</>}
  {snapshot?.testRunRequested&&<small className="th-schedule-mock" role="status" data-schedule-test-status>{t('scheduleTestRequested')}</small>}<small className="th-schedule-mock">{t('scheduleMock')}</small>
 </section>
 <Modal open={dialog!==null} title={t(dialog==='edit'?'scheduleEdit':'scheduleDeleteConfirm')} onClose={()=>setDialog(null)} headless backdropBlur={false} className="th-schedule-dialog"><h2>{t(dialog==='edit'?'scheduleEdit':'scheduleDeleteConfirm')}</h2><p>{t('scheduleMock')}</p>
  {dialog==='edit'&&<div className="th-schedule-fields">{(['name','detail','repeat','timezone'] as const).map(key=><label key={key} data-schedule-field-row>{t(key==='name'?'scheduleName':key==='detail'?'scheduleDetail':key==='repeat'?'scheduleRepeat':'scheduleTimezone')}<input data-schedule-field={key} maxLength={key==='detail'?4000:key==='timezone'?200:500} value={draft[key]} onChange={event=>setDraft({...draft,[key]:event.target.value})}/></label>)}</div>}
  <div className="th-schedule-dialog-actions"><button type="button" onClick={()=>setDialog(null)}>{t('scheduleCancel')}</button>{dialog==='edit'?<button type="button" data-schedule-save disabled={busy||!draft.name.trim()} onClick={()=>void perform({kind:'edit',...draft})}>{t('scheduleSave')}</button>:<button type="button" data-schedule-confirm-delete disabled={busy} onClick={()=>void perform({kind:'delete'})}>{t('scheduleDelete')}</button>}</div>
 </Modal></>
}

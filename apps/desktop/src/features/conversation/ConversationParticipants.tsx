import {useState} from 'react'
import {Button,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Snapshot,Task} from '../../../../../packages/demo/model'
import {conversationMembers,conversationInfo,delegationStatus} from '../../../../../packages/demo/collaboration'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {Select} from '../../ui/Select'
import css from './Collaboration.module.css'

export function ConversationParticipants({data,scope,task,onMention,onCoordinator}:{data:Snapshot;scope:string;task?:Task;onMention:(name:string)=>void;onCoordinator:(id:string)=>void}){
 const [open,setOpen]=useState(false)
 const members=conversationMembers(data,scope),info=conversationInfo(data,scope)
 return <><Button className={css.trigger} aria-label={t('participants')} title={t('participants')} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><Icon name="team" size={16}/><span>{members.length}</span></Button>
 <Modal open={open} onClose={()=>setOpen(false)} title={t('participants')} closeLabel={t('close')} className={css.dialog}>
  <section className={css.coordinator}><span>{t('assistantCoordinator')}</span><Select label={t('coordination')} value={info?.coordinatorId??task?.botId??''} options={data.bots.map(bot=>({id:bot.id,label:bot.name+' · '+bot.role,disabled:!bot.enabled}))} onChange={onCoordinator}/></section>
  <section className={css.members}><h3>{t('conversationMembers')}</h3>{members.map(member=><div key={member.kind+':'+member.id} className={css.member}><span className={css.avatar}>{member.name[0]}</span><div><strong>{member.name}</strong><small>{member.kind==='bot'?data.bots.find(bot=>bot.id===member.id)?.role:t(member.id==='member'?'localMember':'humanParticipant')}{member.id===info?.coordinatorId?' · '+t('coordination'):''}</small></div>{member.id!=='member'&&<Button aria-label={t('mentionMember')+' '+member.name} onClick={()=>{setOpen(false);onMention(member.name)}}>@</Button>}</div>)}</section>
  <section className={css.members}><h3>{t('currentCollaboration')}</h3>{task?.delegations?.length?<><p>{t('collaborationDemo')}</p>{task.delegations.map(item=><div key={item.botId} className={css.assignment}><strong>{data.bots.find(bot=>bot.id===item.botId)?.name??item.botId}</strong><span>{t(delegationStatus(task))}</span><p>{item.assignment}</p></div>)}</>:<p>{t('collaborationEmpty')}</p>}</section>
 </Modal></>
}

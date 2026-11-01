import {text} from '../i18n'
import type {ConversationTimeline} from './presentation'

const hour=60*60*1000
const clock=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
const date=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'})
const full=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})

export function timelineClock(timestamp:number):string{return clock.format(timestamp)}
export function timelineFullTime(timestamp:number):string{return full.format(timestamp)}

/** A divider belongs to the recorded turn, never to a viewport or loaded page. */
export function timelineTimeDividers(timeline:ConversationTimeline,now=Date.now()):Record<string,number> {
 const dividers:Record<string,number>=Object.create(null)
 let previous:ConversationTimeline[number]|undefined
 for(const item of timeline){
  // Seed and older demo records use zero as an unknown timestamp. Do not
  // present that placeholder as a real 1970 date or infer a gap from it.
  const recorded=Number.isFinite(item.created)&&item.created>0
  if(recorded&&!previous){const source=item.kind==='turn'?item.turn.task.recordedPromptAt:undefined;const first=source??item.created;if(now-first>=hour)dividers[item.id]=first}
  else if(recorded&&previous){
   const continued=previous.kind==='turn'&&['queued','running'].includes(previous.turn.task.status)
   const times=previous.kind==='turn'?[previous.created,previous.turn.task.started,...(previous.turn.task.events??[]).map(event=>event.at),...(previous.turn.task.attemptHistory??[]).flatMap(attempt=>(attempt.events??[]).map(event=>event.at))]:[previous.created]
   const last=times.reduce((value,time)=>Number.isFinite(time)&&time>0?Math.max(value,time):value,-Infinity)
   if(!continued&&Number.isFinite(last)&&item.created-last>=hour)dividers[item.id]=item.created
  }
  previous=item
 }
 return dividers
}

/** Calendar days follow the viewer's local timezone, including daylight saving changes. */
export function timelineTimeLabel(timestamp:number,now=Date.now()):string {
 const target=new Date(timestamp),current=new Date(now)
 const day=(value:Date)=>Date.UTC(value.getFullYear(),value.getMonth(),value.getDate())
 const difference=Math.round((day(current)-day(target))/86400000)
 return (difference===0?text('chatToday'):difference===1?text('chatYesterday'):date.format(target))+' '+clock.format(target)
}

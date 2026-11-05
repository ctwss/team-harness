export interface CalendarRepeat {frequency:'daily'|'weekly'|'monthly'|'yearly';interval:number;weekdays:number[];endType:'never'|'on'|'after';endDate?:string;endCount?:number;monthDay?:number}
export interface CalendarFields {title:string;startDate:string;startTime:string;endDate:string;endTime:string;timeZone:string;allDay:boolean;repeat?:CalendarRepeat;attendees:string;location:string;description:string;meetingLink?:string}
export interface CalendarCard {id:string;status:'editing'|'cancelled'|'confirmed'|'failed';fields:CalendarFields;original?:CalendarFields;error?:string}
export interface CalendarCardEvent {id:string;type:'calendar-cards';provider:'google-calendar'|'outlook-calendar';operation:'create'|'update'|'delete';accountName?:string;cards:CalendarCard[]}
export type CalendarCommand={kind:'edit';patch:Partial<CalendarFields>}|{kind:'decide';decision:'cancel'|'confirm'}
export interface CalendarSearchItem {id:string;title:string;start?:string;end?:string;location?:string;calendar?:string}
export interface CalendarSearchEvent {id:string;type:'calendar-search';provider:'google-calendar'|'outlook-calendar';state:'reading'|'searching'|'done'|'failed';query?:string;items:CalendarSearchItem[];error?:string}
const eventFields=new Set(['id','type','provider','operation','accountName','cards']),cardFields=new Set(['id','status','fields','original','error']),fieldNames=new Set(['title','startDate','startTime','endDate','endTime','timeZone','allDay','repeat','attendees','location','description','meetingLink']),repeatNames=new Set(['frequency','interval','weekdays','endType','endDate','endCount','monthDay'])
export function defaultCalendarRepeat(startDate:string):CalendarRepeat {
 const date=new Date(startDate+'T00:00:00Z')
 return {frequency:'weekly',interval:1,weekdays:[Number.isFinite(date.valueOf())?date.getUTCDay():1],endType:'never',endCount:1}
}
/** Copy the only mutable field as well; values may be reactive proxies. */
export function copyCalendarRepeat(value:CalendarRepeat):CalendarRepeat {
 return {...value,weekdays:[...value.weekdays]}
}
/** The source resets weekdays when leaving weekly and restores a default on return. */
export function calendarRepeatFrequency(value:CalendarRepeat,frequency:CalendarRepeat['frequency'],startDate:string):CalendarRepeat {
 return {...value,frequency,weekdays:frequency==='weekly'?(value.weekdays.length?value.weekdays:defaultCalendarRepeat(startDate).weekdays):[]}
}
function validDate(value:unknown){if(value==='')return true;if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const date=new Date(value+'T00:00:00Z');return Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===value}
function validTime(value:unknown){return value===''||typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value)}
export function validCalendarRepeat(value:CalendarRepeat):boolean {
 return !!value&&typeof value==='object'&&!Object.keys(value).some(key=>!repeatNames.has(key))&&['daily','weekly','monthly','yearly'].includes(value.frequency)&&Number.isInteger(value.interval)&&value.interval>=1&&value.interval<=30&&Array.isArray(value.weekdays)&&value.weekdays.every(day=>Number.isInteger(day)&&day>=0&&day<=6)&&new Set(value.weekdays).size===value.weekdays.length&&['never','on','after'].includes(value.endType)&&(value.endType!=='on'||!!value.endDate&&validDate(value.endDate))&&(value.endType!=='after'||typeof value.endCount==='number'&&Number.isInteger(value.endCount)&&value.endCount>=1&&value.endCount<=20)&&(value.endDate===undefined||validDate(value.endDate))&&(value.endCount===undefined||Number.isInteger(value.endCount)&&value.endCount>=1&&value.endCount<=20)&&(value.monthDay===undefined||Number.isInteger(value.monthDay)&&value.monthDay>=1&&value.monthDay<=31)
}
export function validCalendarFields(value:CalendarFields):boolean {
 const bounded=(item:unknown,max:number)=>typeof item==='string'&&item.length<=max
 return !!value&&typeof value==='object'&&!Object.keys(value).some(key=>!fieldNames.has(key))&&bounded(value.title,500)&&validDate(value.startDate)&&validDate(value.endDate)&&validTime(value.startTime)&&validTime(value.endTime)&&bounded(value.timeZone,200)&&typeof value.allDay==='boolean'&&(value.repeat===undefined||validCalendarRepeat(value.repeat))&&(value.meetingLink===undefined||bounded(value.meetingLink,500))&&bounded(value.attendees,2000)&&bounded(value.location,1000)&&bounded(value.description,32000)
}
export function validCalendarCardEvent(event:CalendarCardEvent):boolean {
 const bounded=(item:unknown,max:number)=>typeof item==='string'&&item.length<=max
 if(!event||typeof event!=='object'||Object.keys(event).some(key=>!eventFields.has(key))||!['google-calendar','outlook-calendar'].includes(event.provider)||!['create','update','delete'].includes(event.operation)||event.accountName!==undefined&&!bounded(event.accountName,200)||!Array.isArray(event.cards)||event.cards.length>20)return false
 const ids=new Set<string>()
 return event.cards.every(card=>{
  if(!card||typeof card!=='object'||Object.keys(card).some(key=>!cardFields.has(key))||!bounded(card.id,200)||!card.id||ids.has(card.id)||!['editing','cancelled','confirmed','failed'].includes(card.status)||!validCalendarFields(card.fields)||card.original!==undefined&&(!validCalendarFields(card.original)||event.operation!=='update')||card.error!==undefined&&(!bounded(card.error,2000)||card.status!=='failed'))return false
  ids.add(card.id);return true
 })
}
export function applyCalendarCommand(event:CalendarCardEvent,cardId:string,command:CalendarCommand):void {
 const card=event.cards.find(item=>item.id===cardId)
 if(!card||card.status!=='editing'||!command||typeof command!=='object')throw new Error('模拟日程操作已结束')
 const next={...card,fields:{...card.fields}}
 if(command.kind==='edit'){
  if(event.operation==='delete'||!command.patch||typeof command.patch!=='object'||Object.keys(command.patch).some(key=>!fieldNames.has(key)))throw new Error('无效的模拟日程')
  Object.assign(next.fields,command.patch)
 }else if(command.kind==='decide'){
  if(!['cancel','confirm'].includes(command.decision))throw new Error('无效的模拟操作')
  next.status=command.decision==='cancel'?'cancelled':'confirmed'
 }else throw new Error('无效的模拟操作')
 const fields=next.fields
 if(!validCalendarCardEvent({...event,cards:event.cards.map(item=>item.id===cardId?next:item)})||!fields.allDay&&fields.startDate&&fields.endDate&&fields.startTime&&fields.endTime&&(fields.endDate+' '+fields.endTime<=fields.startDate+' '+fields.startTime))throw new Error('请检查日程时间和重复规则')
 Object.assign(card,next)
}

const searchFields=new Set(['id','type','provider','state','query','items','error']),searchItemFields=new Set(['id','title','start','end','location','calendar'])
export function validCalendarSearchItem(value:unknown):boolean {
 const bounded=(item:unknown,max:number)=>typeof item==='string'&&item.length>0&&item.length<=max
 return !!value&&typeof value==='object'&&!Object.keys(value).some(key=>!searchItemFields.has(key))&&bounded((value as CalendarSearchItem).id,200)&&bounded((value as CalendarSearchItem).title,500)&&((value as CalendarSearchItem).start===undefined||bounded((value as CalendarSearchItem).start,64))&&((value as CalendarSearchItem).end===undefined||bounded((value as CalendarSearchItem).end,64))&&((value as CalendarSearchItem).location===undefined||bounded((value as CalendarSearchItem).location,1000))&&((value as CalendarSearchItem).calendar===undefined||bounded((value as CalendarSearchItem).calendar,200))
}
export function validCalendarSearchEvent(event:unknown):boolean {
 const value=event as CalendarSearchEvent
 const bounded=(item:unknown,max:number)=>typeof item==='string'&&item.length>0&&item.length<=max
 if(!value||typeof value!=='object'||Object.keys(value).some(key=>!searchFields.has(key))||!['google-calendar','outlook-calendar'].includes(value.provider)||!['reading','searching','done','failed'].includes(value.state)||value.query!==undefined&&!bounded(value.query,500)||!Array.isArray(value.items)||value.items.length>20)return false
 if(value.state!=='done'&&value.items.length)return false
 if(value.state==='failed'&&!bounded(value.error,2000))return false
 if(value.error!==undefined&&!bounded(value.error,2000))return false
 const ids=new Set<string>()
 return value.items.every(item=>{if(!validCalendarSearchItem(item)||ids.has(item.id))return false;ids.add(item.id);return true})
}

/** Local option sources for the card pickers; none of them contact a calendar service. */
export const calendarZones=['UTC','Asia/Shanghai','Asia/Tokyo','Asia/Singapore','Asia/Kolkata','Asia/Dubai','Europe/London','Europe/Berlin','Europe/Moscow','America/New_York','America/Chicago','America/Denver','America/Los_Angeles','America/Sao_Paulo','Australia/Sydney','Pacific/Auckland'] as const
/** Places offered by the location field; the demo never resolves a real address. */
export const calendarPlaces=['A 座 12 层 · 晨星会议室（6 人）','A 座 3 层 · 开放讨论区','B 座 8 层 · 云杉会议室（12 人）','B 座 2 层 · 客户洽谈区','线上会议（本地模拟）'] as const
const weekdayCodes=['SU','MO','TU','WE','TH','FR','SA']
/** Half-hour slots keep the demo list short enough to scroll in one gesture. */
export function calendarTimeOptions(stepMinutes=30):string[] {
 const step=Number.isInteger(stepMinutes)&&stepMinutes>0&&stepMinutes<=60?stepMinutes:30,slots:string[]=[]
 for(let minutes=0;minutes<24*60;minutes+=step){const hour=String(Math.floor(minutes/60)).padStart(2,'0'),minute=String(minutes%60).padStart(2,'0');slots.push(hour+':'+minute)}
 return slots
}
export function calendarZoneOptions(query?:string):string[] {
 const needle=(query??'').trim().toLowerCase()
 return calendarZones.filter(zone=>!needle||zone.toLowerCase().includes(needle)).map(zone=>String(zone))
}
export function calendarLocationSuggestions(query:string,extra:readonly string[]=[]):string[] {
 const pool=[...new Set([...extra,...calendarPlaces].map(item=>item.trim()).filter(item=>item.length>0))]
 const needle=query.trim().toLowerCase()
 const matched=needle?pool.filter(item=>item.toLowerCase().includes(needle)):pool
 // Opening the field always offers the local places, even when the recorded
 // value is not one of them; typing still narrows the list.
 return (matched.length?matched:pool).slice(0,6)
}
/** RFC 5545 text the app shows to the user; the demo never sends it to a provider. */
export function calendarRepeatRRule(repeat:CalendarRepeat):string {
 const parts=['FREQ='+repeat.frequency.toUpperCase(),'INTERVAL='+repeat.interval]
 if(repeat.frequency==='weekly'&&repeat.weekdays.length)parts.push('BYDAY='+repeat.weekdays.map(day=>weekdayCodes[day]).join(','))
 if(repeat.frequency==='monthly'&&repeat.monthDay)parts.push('BYMONTHDAY='+repeat.monthDay)
 if(repeat.endType==='on'&&repeat.endDate)parts.push('UNTIL='+repeat.endDate.replace(/-/g,'')+'T235959Z')
 if(repeat.endType==='after'&&repeat.endCount)parts.push('COUNT='+repeat.endCount)
 return parts.join(';')
}
/** Deterministic local placeholder for the simulated meeting link; no meeting service is contacted. */
export function calendarMeetingLink(cardId:string):string{
 return 'https://meet.example.invalid/'+String(cardId??'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,120)
}
/** A card only advertises fields whose value differs from the recorded original. */
export function calendarChangedFields(original:CalendarFields|undefined,fields:CalendarFields):(keyof CalendarFields)[] {
 if(!original)return []
 return (Object.keys(fields) as (keyof CalendarFields)[]).filter(key=>{
  const before=original[key],after=fields[key]
  if(key==='repeat')return JSON.stringify(before??null)!==JSON.stringify(after??null)
  return (before??'')!==(after??'')
 })
}

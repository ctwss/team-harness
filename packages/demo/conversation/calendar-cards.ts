export interface CalendarRepeat {frequency:'daily'|'weekly'|'monthly'|'yearly';interval:number;weekdays:number[];endType:'never'|'on'|'after';endDate?:string;endCount?:number}
export interface CalendarFields {title:string;startDate:string;startTime:string;endDate:string;endTime:string;timeZone:string;allDay:boolean;repeat?:CalendarRepeat;attendees:string;location:string;description:string}
export interface CalendarCard {id:string;status:'editing'|'cancelled'|'confirmed'|'failed';fields:CalendarFields;original?:CalendarFields;error?:string}
export interface CalendarCardEvent {id:string;type:'calendar-cards';provider:'google-calendar'|'outlook-calendar';operation:'create'|'update'|'delete';accountName?:string;cards:CalendarCard[]}
export type CalendarCommand={kind:'edit';patch:Partial<CalendarFields>}|{kind:'decide';decision:'cancel'|'confirm'}
const eventFields=new Set(['id','type','provider','operation','accountName','cards']),cardFields=new Set(['id','status','fields','original','error']),fieldNames=new Set(['title','startDate','startTime','endDate','endTime','timeZone','allDay','repeat','attendees','location','description']),repeatNames=new Set(['frequency','interval','weekdays','endType','endDate','endCount'])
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
 return !!value&&typeof value==='object'&&!Object.keys(value).some(key=>!repeatNames.has(key))&&['daily','weekly','monthly','yearly'].includes(value.frequency)&&Number.isInteger(value.interval)&&value.interval>=1&&value.interval<=30&&Array.isArray(value.weekdays)&&value.weekdays.every(day=>Number.isInteger(day)&&day>=0&&day<=6)&&new Set(value.weekdays).size===value.weekdays.length&&['never','on','after'].includes(value.endType)&&(value.endType!=='on'||!!value.endDate&&validDate(value.endDate))&&(value.endType!=='after'||typeof value.endCount==='number'&&Number.isInteger(value.endCount)&&value.endCount>=1&&value.endCount<=20)&&(value.endDate===undefined||validDate(value.endDate))&&(value.endCount===undefined||Number.isInteger(value.endCount)&&value.endCount>=1&&value.endCount<=20)
}
export function validCalendarFields(value:CalendarFields):boolean {
 const bounded=(item:unknown,max:number)=>typeof item==='string'&&item.length<=max
 return !!value&&typeof value==='object'&&!Object.keys(value).some(key=>!fieldNames.has(key))&&bounded(value.title,500)&&validDate(value.startDate)&&validDate(value.endDate)&&validTime(value.startTime)&&validTime(value.endTime)&&bounded(value.timeZone,200)&&typeof value.allDay==='boolean'&&(value.repeat===undefined||validCalendarRepeat(value.repeat))&&bounded(value.attendees,2000)&&bounded(value.location,1000)&&bounded(value.description,32000)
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

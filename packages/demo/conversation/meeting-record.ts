import type {ContentStream} from './content-stream'

/** An explicit local recording snapshot; no microphone or transcription is started. */
export interface MeetingRecordEvent {
 id:string;type:'meeting-record';sessionId:string;status:'idle'|'recording'|'paused'|'minutes'|'deleted'
 durationSeconds:number;maxDurationSeconds?:number;transcript?:string;soundDetected?:boolean;desktopRequired?:boolean;visualizerHeights?:number[]
}
export type MeetingRecordCommand={kind:'start'|'resume'|'finish'|'discard'}
export function validMeetingRecord(event:MeetingRecordEvent):boolean {
 const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 const duration=(value:unknown)=>Number.isSafeInteger(value)&&Number(value)>=0&&Number(value)<=604800
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','sessionId','status','durationSeconds','maxDurationSeconds','transcript','soundDetected','desktopRequired','visualizerHeights'].includes(key))&&named(event.id,200)&&event.type==='meeting-record'&&named(event.sessionId,200)&&['idle','recording','paused','minutes','deleted'].includes(event.status)&&duration(event.durationSeconds)&&(event.maxDurationSeconds===undefined||duration(event.maxDurationSeconds))&&(event.transcript===undefined||typeof event.transcript==='string'&&event.transcript.length<=32000)&&(event.soundDetected===undefined||typeof event.soundDetected==='boolean')&&(event.desktopRequired===undefined||typeof event.desktopRequired==='boolean')&&(event.visualizerHeights===undefined||Array.isArray(event.visualizerHeights)&&event.visualizerHeights.length<=1000&&event.visualizerHeights.every(height=>typeof height==='number'&&Number.isFinite(height)&&height>=0&&height<=23))
}
export function meetingRecord(stream?:ContentStream):MeetingRecordEvent|undefined {const event=stream?.items.find(item=>item.type==='meeting-record');return event?.type==='meeting-record'&&event.status!=='deleted'?event:undefined}
export function meetingDuration(seconds:number):string {const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60),rest=seconds%60;return hours?hours+':'+String(minutes).padStart(2,'0')+':'+String(rest).padStart(2,'0'):minutes+':'+String(rest).padStart(2,'0')}
export function applyMeetingRecordCommand(event:MeetingRecordEvent,command:MeetingRecordCommand):void {
 if(!command||typeof command!=='object'||Object.keys(command).some(key=>key!=='kind'))throw new Error('无效的模拟会议操作')
 if(command.kind==='start'&&event.status==='idle'&&!event.desktopRequired||command.kind==='resume'&&event.status==='paused'&&!event.desktopRequired)event.status='recording'
 else if(command.kind==='finish'&&(event.status==='recording'||event.status==='paused'))event.status='minutes'
 else if(command.kind==='discard'&&event.status==='idle')event.status='deleted'
 else throw new Error('模拟会议状态不可操作')
}

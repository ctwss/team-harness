export interface StreamClock {
 now:()=>number
 request:(callback:(time:number)=>void)=>number
 cancel:(id:number)=>void
}
export interface TextStreamValue {text:string;settled:boolean}

/** Transport owns the target text; this controller only owns its display progress. */
export function createTextStream(clock:StreamClock,publish:(value:TextStreamValue)=>void){
 let key:string|undefined,target='',displayed='',receiving=false,frame:number|undefined,last=0,position=0,disposed=false,reduced=false
 const stop=()=>{if(frame!==undefined)clock.cancel(frame);frame=undefined}
 const emit=()=>publish({text:displayed,settled:!receiving&&displayed===target})
 const tick=(time:number)=>{
  frame=undefined
  if(disposed)return
  const dt=Math.min(.05,Math.max(1/120,(time-last)/1000));last=time
  const backlog=target.length-position
  position=Math.min(target.length,position+Math.max(30,backlog/(receiving?.14:.08))*dt)
  let end=Math.floor(position)
  // Never publish half of an astral character, including emoji.
  if(target.length-end<=1)end=target.length
  if(end>0&&target.charCodeAt(end-1)>=0xd800&&target.charCodeAt(end-1)<=0xdbff&&(end<target.length||receiving))end--
  const next=target.slice(0,end)
  if(next!==displayed){displayed=next;emit()}
  // A transport chunk may end between the two UTF-16 units of an emoji.
  const pendingSurrogate=receiving&&end===target.length-1&&target.charCodeAt(end)>=0xd800&&target.charCodeAt(end)<=0xdbff
  if(displayed!==target&&!pendingSurrogate)frame=clock.request(tick)
 }
 return {
  update(next:{key:string;text:string;receiving:boolean;reduced?:boolean}){
   if(disposed)return
   const changedKey=next.key!==key,wasReceiving=receiving
   key=next.key;receiving=next.receiving;reduced=next.reduced===true
   const rewritten=!next.text.startsWith(displayed)
   target=next.text
   if(changedKey||rewritten){stop();position=0;displayed=''}
   if(reduced||changedKey&&!receiving||rewritten&&!receiving){stop();displayed=target;position=target.length;emit();return}
   if(displayed===target){stop();emit();return}
   if(wasReceiving!==receiving||changedKey||rewritten)emit()
   if(frame===undefined){last=clock.now();frame=clock.request(tick)}
  },
  dispose(){disposed=true;stop()},
 }
}

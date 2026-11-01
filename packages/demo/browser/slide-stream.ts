import type {StructuredSlide,StructuredSlideElement} from '../conversation/structured-slide'

export interface SlideStreamView {slide:StructuredSlide;reduced:boolean;active?:{id:string;bounds:StructuredSlideElement['bounds']}}
export interface SlideStreamClock {now:()=>number;set:(callback:()=>void,delay:number)=>ReturnType<typeof setTimeout>;clear:(timer:ReturnType<typeof setTimeout>)=>void}

/** Only explicitly streaming structured pages reveal recorded elements over time. */
export function initialSlideStreamView(slide:StructuredSlide,streaming:boolean,reduced=false):SlideStreamView {
 return {slide:streaming&&!reduced?{...slide,page:{...slide.page,elements:[]}}:slide,reduced}
}

export function createSlideStream(onChange:(view:SlideStreamView)=>void,clock:SlideStreamClock={now:()=>Date.now(),set:(callback,delay)=>setTimeout(callback,delay),clear:timer=>clearTimeout(timer)}){
 let source:StructuredSlide|undefined,streaming=false,active=false,reduced=false,disposed=false,current:string|undefined,lastStarted=-Infinity
 let visible=new Set<string>(),queue:string[]=[],reveal:ReturnType<typeof setTimeout>|undefined,next:ReturnType<typeof setTimeout>|undefined,settle:ReturnType<typeof setTimeout>|undefined,deadline:ReturnType<typeof setTimeout>|undefined
 const clear=(timer:ReturnType<typeof setTimeout>|undefined)=>{if(timer!==undefined)clock.clear(timer)}
 const clearTimers=()=>{clear(reveal);clear(next);clear(settle);clear(deadline);reveal=next=settle=deadline=undefined}
 const elements=()=>source?.page.elements??[]
 const emit=()=>{
  if(!source||disposed)return
  const item=current?elements().find(element=>element.elementId===current):undefined
  onChange({slide:active?{...source,page:{...source.page,elements:elements().filter(element=>visible.has(element.elementId))}}:source,reduced,...(item?{active:{id:item.elementId,bounds:item.bounds}}:{})})
 }
 const finish=()=>{clearTimers();queue=[];current=undefined;active=false;visible=new Set(elements().map(item=>item.elementId));emit()}
 const schedule=()=>{
  if(next!==undefined||!queue.length||disposed)return
  const delay=Math.max(0,lastStarted+450-clock.now())
  next=clock.set(()=>{next=undefined;start()},delay)
 }
 const start=()=>{
  if(disposed||!active||!queue.length)return
  clear(settle);settle=undefined
  const id=queue.shift()!;current=id;lastStarted=clock.now();emit()
  clear(reveal);reveal=clock.set(()=>{reveal=undefined;if(elements().some(item=>item.elementId===id)){visible.add(id);emit()}},240)
  if(queue.length)schedule()
  else settle=clock.set(()=>{settle=undefined;if(queue.length){schedule();return}current=undefined;if(!streaming){finish();return}emit()},1140)
 }
 return {
  update(slide:StructuredSlide|undefined,isStreaming:boolean){
   if(disposed)return
   if(!slide){source=undefined;streaming=false;active=false;current=undefined;queue=[];visible.clear();clearTimers();return}
   const wasStreaming=streaming;source=slide;streaming=isStreaming
   if(isStreaming&&!wasStreaming){clear(deadline);deadline=undefined}
   if(isStreaming&&!active&&!wasStreaming){active=true;current=undefined;visible.clear();queue=[];lastStarted=-Infinity}
   if(!active){emit();return}
   const ids=new Set(elements().map(item=>item.elementId));visible=new Set([...visible].filter(id=>ids.has(id)));queue=queue.filter(id=>ids.has(id));if(current&&!ids.has(current)){current=undefined;clear(reveal);clear(settle);reveal=settle=undefined}
   if(reduced){clearTimers();current=undefined;queue=[];visible=new Set(ids);if(!isStreaming)active=false;emit();return}
   const known=new Set([...visible,...queue,...(current?[current]:[])])
   for(const item of elements())if(!known.has(item.elementId)){queue.push(item.elementId);known.add(item.elementId)}
   if(queue.length){clear(settle);settle=undefined;schedule()}
   if(!isStreaming&&wasStreaming){clear(deadline);deadline=clock.set(finish,3000)}
   if(!isStreaming&&!queue.length&&!current){finish();return}
   emit()
  },
  setReduced(value:boolean){
   if(disposed||reduced===value)return
   reduced=value
   if(value&&active){clearTimers();queue=[];current=undefined;visible=new Set(elements().map(item=>item.elementId));if(!streaming)active=false}
   emit()
  },
  dispose(){disposed=true;clearTimers();queue=[];visible.clear();source=undefined;current=undefined},
 }
}

import {marketingModeRemaining} from '../conversation/marketing-mode'

/** The local countdown pauses when the composer contains or receives a draft. */
export function marketingCountdown(createdAt:number,onTick:(remaining:number)=>void,onElapsed:()=>void,onDraft:()=>void):()=>void {
 let timer:ReturnType<typeof setInterval>|undefined
 const draftPresent=()=>{const editor=document.querySelector<HTMLElement>('[data-primary-editor=true]');return !!(editor?.dataset.editorSource||editor?.textContent?.trim())}
 const stop=()=>{if(timer!==undefined)clearInterval(timer);timer=undefined;document.removeEventListener('input',onInput)}
 const onInput=(event:Event)=>{if(event.target instanceof Element&&event.target.closest('[data-primary-editor=true]')&&draftPresent()){onTick(0);stop();onDraft()}}
 const remaining=marketingModeRemaining(createdAt,Date.now())
 if(!remaining){onTick(0);return stop}
 if(draftPresent()){onTick(0);queueMicrotask(onDraft);return stop}
 onTick(remaining)
 document.addEventListener('input',onInput)
 timer=setInterval(()=>{const value=marketingModeRemaining(createdAt,Date.now());onTick(value);if(!value){stop();onElapsed()}},250)
 return stop
}

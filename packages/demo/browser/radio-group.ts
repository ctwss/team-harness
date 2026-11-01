/** Follow native radio-group keyboard behavior for the file access popover. */
export function navigateRadioGroup(event:{key:string;currentTarget:EventTarget|null;preventDefault:()=>void}){
 if(!['ArrowDown','ArrowRight','ArrowUp','ArrowLeft','Home','End'].includes(event.key)||!(event.currentTarget instanceof HTMLElement))return
 const radios=Array.from(event.currentTarget.querySelectorAll('[role=radio]:not(:disabled):not([aria-disabled=true])')) as HTMLButtonElement[]
 if(!radios.length)return
 const current=radios.indexOf(document.activeElement as HTMLButtonElement),next=event.key==='Home'?0:event.key==='End'?radios.length-1:(Math.max(0,current)+(event.key==='ArrowDown'||event.key==='ArrowRight'?1:-1)+radios.length)%radios.length
 event.preventDefault();radios[next].focus({preventScroll:true});radios[next].click()
}

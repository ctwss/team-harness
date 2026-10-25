import type {SettingsLocation} from '../settings'

/** Animate hierarchy changes only; replacing a category must not imply a parent/child relation. */
export function animateSettingsPage(element:HTMLElement,previous:SettingsLocation|undefined,next:SettingsLocation):()=>void {
 if(!previous||previous.root!==next.root||previous.depth===next.depth||matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{}
 const direction=(next.depth>previous.depth?1:-1)*(getComputedStyle(element).direction==='rtl'?-1:1)
 const animation=element.animate([
  {opacity:0,transform:`translateX(${direction*8}px)`,filter:'blur(3px)'},
  {opacity:1,transform:'translateX(0)',filter:'blur(0)'},
 ],{duration:250,easing:'cubic-bezier(.22,1,.36,1)'})
 return ()=>animation.cancel()
}
export function revealSetting(viewport:HTMLElement,target:string,focus=false):()=>void {
 const element=viewport.querySelector<HTMLElement>(`[data-setting-target="${CSS.escape(target)}"]`)
 if(!element)return ()=>{}
 const port=viewport.getBoundingClientRect(),rect=element.getBoundingClientRect()
 viewport.scrollTop+=rect.top-port.top-16
 element.dataset.settingsHit='true'
 const tabIndex=element.getAttribute('tabindex')
 if(focus){if(!element.matches('button,input,textarea,select,a[href]'))element.tabIndex=-1;element.focus({preventScroll:true})}
 const timer=window.setTimeout(()=>delete element.dataset.settingsHit,1800)
 return ()=>{clearTimeout(timer);delete element.dataset.settingsHit;if(tabIndex===null)element.removeAttribute('tabindex');else element.setAttribute('tabindex',tabIndex)}
}

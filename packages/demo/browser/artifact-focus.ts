import type {DevelopmentAnchor} from '../development'
/** The caller owns disposal when the view or requested source changes. */
export function revealArtifactElement(root:HTMLElement,anchor:DevelopmentAnchor):()=>void{
 let target:HTMLElement|null=null,timer:ReturnType<typeof setTimeout>|undefined
 const frame=requestAnimationFrame(()=>{
  target=root.querySelector('[data-element="'+anchor.element+'"]') as HTMLElement|null
  if(!target)return
  target.scrollIntoView({block:'center',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'})
  target.setAttribute('data-reference-highlight','true')
  timer=setTimeout(()=>target?.removeAttribute('data-reference-highlight'),1800)
 })
 return ()=>{cancelAnimationFrame(frame);clearTimeout(timer);target?.removeAttribute('data-reference-highlight')}
}

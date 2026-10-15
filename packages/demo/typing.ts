import light from './visual/animations/typing_loading_light.json'
import dark from './visual/animations/typing_loading_dark.json'

interface Animation {
 play():void
 pause():void
 goToAndStop(frame:number,isFrame:boolean):void
 destroy():void
}
interface Player {
 loadAnimation(options:{container:HTMLElement;renderer:'svg';loop:boolean;autoplay:boolean;animationData:object}):Animation
}
// Web-only visual adapter. Every observer/player belongs to its mounted host.
export function mountTyping(host:HTMLElement,isDark:boolean):()=>void {
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
 const player=(globalThis as typeof globalThis & {lottie:Player}).lottie
 const animationData=structuredClone(isDark?dark:light)
 if(!animationData||typeof animationData!=='object')throw new Error('Invalid local typing animation')
 const animation=player.loadAnimation({container:host,renderer:'svg',loop:true,autoplay:false,animationData})
 let visible=true
 const update=()=>{
  host.dataset.motion=motion.matches?'reduced':'full'
  if(motion.matches)animation.goToAndStop(0,true)
  else if(visible&&!document.hidden)animation.play()
  else animation.pause()
 }
 const observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??false;update()})
 observer.observe(host)
 motion.addEventListener('change',update)
 document.addEventListener('visibilitychange',update)
 update()
 return()=>{observer.disconnect();motion.removeEventListener('change',update);document.removeEventListener('visibilitychange',update);animation.destroy()}
}

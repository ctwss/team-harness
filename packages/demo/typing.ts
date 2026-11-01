import light from './visual/animations/typing_loading_light.json'
import dark from './visual/animations/typing_loading_dark.json'
import imageLight from './visual/animations/image_generation_light.json'
import imageDark from './visual/animations/image_generation_dark.json'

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
function mountAnimation(host:HTMLElement,data:object):()=>void {
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
 const player=(globalThis as typeof globalThis & {lottie:Player}).lottie
 const animationData=structuredClone(data)
 if(!animationData||typeof animationData!=='object')throw new Error('Invalid local typing animation')
 const animation=player.loadAnimation({container:host,renderer:'svg',loop:true,autoplay:false,animationData})
 let visible=true
 const update=()=>{
  host.dataset.motion=motion.matches?'reduced':'full'
  host.dataset.playback=motion.matches?'reduced':visible&&!document.hidden?'playing':'paused'
  if(motion.matches)animation.goToAndStop(0,true)
  else if(visible&&!document.hidden)animation.play()
  else animation.pause()
 }
 const observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??false;update()})
 observer.observe(host)
 motion.addEventListener('change',update)
 document.addEventListener('visibilitychange',update)
 update()
 return()=>{observer.disconnect();motion.removeEventListener('change',update);document.removeEventListener('visibilitychange',update);animation.destroy();delete host.dataset.playback}
}

export function mountTyping(host:HTMLElement,isDark:boolean):()=>void{return mountAnimation(host,isDark?dark:light)}
/** Follow the shared Web theme; no image generator is invoked. */
export function mountImageGeneration(host:HTMLElement):()=>void {
 let theme=document.documentElement.dataset.theme==='dark'?'dark':'light'
 host.dataset.animationTheme=theme
 let release=mountAnimation(host,theme==='dark'?imageDark:imageLight)
 const observer=new MutationObserver(()=>{const next=document.documentElement.dataset.theme==='dark'?'dark':'light';if(next===theme)return;theme=next;release();host.dataset.animationTheme=theme;release=mountAnimation(host,theme==='dark'?imageDark:imageLight)})
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
 return()=>{observer.disconnect();release();delete host.dataset.animationTheme}
}

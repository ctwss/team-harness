/** Web-only illustration adapter. Shared geometry; no business state or subscriptions. */
export type ArtKind='build'|'create'|'folder'
type ArtFrame={offset?:number;easing?:string;transform?:string;borderRadius?:string;opacity?:number}
type Track={name:string;frames:ArtFrame[]}
const hold=(from:ArtFrame,to:ArtFrame,end:number,start=0):ArtFrame[]=>[
 {...from,offset:0,easing:start?'linear':'ease-out'},...(start?[{...from,offset:start,easing:'ease-out'}]:[]),{...to,offset:end,easing:'linear'},{...to,offset:1},
]
const tracks:Record<ArtKind,Track[]>={
 build:[{name:'build-border',frames:hold({borderRadius:'4px'},{borderRadius:'32px'},.1393)},
 ...['build-center','build-inner-circle'].map(name=>({name,frames:hold({transform:'scale(1)'},{transform:'scale(.9)'},.1393)})),
 ...['build-diagonal-a','build-diagonal-b'].map(name=>({name,frames:hold({transform:'scale(1)'},{transform:'scale(.928)'},.19,.0507)}))],
 create:[['a','translate(-5.589px,11.716px) rotate(-9deg)',.0772,.1712],['b','translate(-4.786px,9.705px) rotate(-7.5deg)',.116,.21],['c','translate(-3.581px,8.182px) rotate(-5.5deg)',.0388,.1328],['d','translate(-3.142px,5.015px) rotate(-3.5deg)',0,.094]].map(([name,transform,start,end])=>({name:'paper-'+name,frames:hold({transform:'translate(0px,0px) rotate(0deg)'},{transform:String(transform)},Number(end),Number(start))})),
 folder:[{name:'folder-sheet-a',frames:hold({opacity:0,transform:'translateY(18px)'},{opacity:.4,transform:'translateY(0px)'},.11)},
 {name:'folder-sheet-b',frames:hold({opacity:0,transform:'translateY(20px)'},{opacity:.6,transform:'translateY(0px)'},.15,.04)},
 {name:'folder-edge',frames:hold({opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'translateY(0px)'},.19,.08)},
 {name:'folder-front',frames:hold({transform:'translateY(-7px) scaleY(1.095)'},{transform:'translateY(0px) scaleY(1)'},.11)}],
}
export function artMarkup(kind:ArtKind,dark:boolean,base:string){
 const theme=dark?'Dark':'Light'
 const node=(style:string,body:string,name='')=>`<div ${name?'data-card-motion="'+name+'"':''} style="position:absolute;${style}">${body}</div>`
 const img=(name:string,style='')=>`<img alt="" draggable="false" src="${base}/art/${name+theme}.svg" style="position:absolute;${style}"/>`
 if(kind==='folder')return node('left:0;top:7.5px;width:80px;height:65px',img('folderBack','left:6px;top:2px;width:68px;height:48px')+node('left:16px;top:12px;width:49px;height:34px;border-radius:1px;background:var(--surface);opacity:0','', 'folder-sheet-a')+node('left:13px;top:16px;width:54px;height:35px;border-radius:1px;background:var(--surface);opacity:0','','folder-sheet-b')+node('left:10px;top:22px;width:60px;height:6px;opacity:0',img('folderEdge','inset:0;width:60px;height:6px'),'folder-edge')+node('left:1px;top:27px;width:78px;height:42px',img('folderFront','inset:0;width:78px;height:42px'),'folder-front'))
 if(kind==='create')return node('left:27px;top:27px;width:135px;height:107px',[
 ['a',31,-9,157,110,143,83,11.71],['b',45,-21,163,128,143,83,20.89],['c',19,8,170,90,167,83,2.68],['d',2,12,178,135,161,108,-10.22],
 ].map(([name,x,y,w,h,pw,ph,rotation])=>node(`left:${x}px;top:${y}px;width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center`, `<div style="width:${pw}px;height:${ph}px;transform:rotate(${rotation}deg);border-radius:4px;border:1.2px ${name==='c'?'dashed':'solid'} var(--line-strong);${name==='b'?'background-image:var(--paper)':''}"></div>`,'paper-'+name)).join(''))
 const center=(name:string,asset:string)=>node('left:26px;top:26px;width:99px;height:97px',img(asset,'inset:0;width:99px;height:97px'),name)
 const diagonal=(suffix:string,rotation:number)=>node('inset:0;display:flex;align-items:center;justify-content:center',img('buildDiagonal'+suffix,`position:relative;width:1.2px;height:200px;transform:rotate(${rotation}deg)`),'build-diagonal-'+suffix.toLowerCase())
 return node('left:26px;top:19px;width:150px;height:150px',node('inset:0;overflow:hidden;border-radius:4px',node('inset:0;border-radius:inherit;border:1.2px solid var(--line-strong)','')+center('build-center','buildCenter')+node('left:1px;top:1px;width:149px;height:149px',diagonal('A',-45)+img('buildVertical','left:25px;top:0;width:101.2px;height:149px')+img('buildHorizontal','left:24px;top:24px;width:101.2px;height:149px;transform:rotate(90deg)')+diagonal('B',45))+img('buildCircle','left:1px;top:1px;width:149px;height:149px')+center('build-inner-circle','buildInnerCircle')+[[49,24],[24,74],[124,49]].map(([x,y])=>img('buildDot',`left:${x}px;top:${y}px;width:3px;height:3px`)).join(''),'build-border'))
}
export function bindHomeArt(host:HTMLElement,kind:ArtKind,dark:boolean,base:string){
 host.innerHTML=artMarkup(kind,dark,base)
 const trigger=host.closest('button,uni-button,[role=button]')??host
 const media=window.matchMedia('(prefers-reduced-motion: reduce)')
 let animations:Animation[]=[],frame=0,progress=0,toward=0,last=0,disposed=false,visible=true,hovered=false,focused=trigger.contains(document.activeElement)
 const end=Math.max(...tracks[kind].map(t=>Number(t.frames[t.frames.length-2].offset)))*2000
 const cancel=()=>{cancelAnimationFrame(frame);frame=0}
 const tick=(now:number)=>{const delta=Math.max(0,now-last);last=now;progress=toward>progress?Math.min(toward,progress+delta):Math.max(toward,progress-delta);animations.forEach(a=>{a.currentTime=progress});host.setAttribute('data-progress',String(progress));if(progress!==toward)frame=requestAnimationFrame(tick);else{frame=0;host.setAttribute('data-motion','settled')}}
 const resume=()=>{cancel();if(disposed||document.hidden||!visible){host.setAttribute('data-motion',progress===toward?'settled':'suspended');return}if(!animations.length||progress===toward)return;host.setAttribute('data-motion','playing');last=performance.now();frame=requestAnimationFrame(tick)}
 const play=(forward:boolean)=>{toward=forward?end:0;resume()}
 const intent=()=>play(hovered||focused)
 const enter=(event:Event)=>{if('pointerType' in event&&event.pointerType==='touch')return;hovered=true;intent()},leave=()=>{hovered=false;intent()}
 const focus=()=>{focused=true;intent()},blur=()=>{focused=false;intent()}
 const setup=()=>{cancel();animations.forEach(a=>a.cancel());animations=[];host.setAttribute('data-motion','settled');if(media.matches){host.setAttribute('data-progress','0');return}animations=tracks[kind].flatMap(track=>{const layer=host.querySelector('[data-card-motion="'+track.name+'"]');if(!(layer instanceof HTMLElement))return[];const animation=layer.animate(track.frames,{duration:2000,fill:'both'});animation.pause();animation.currentTime=progress;return[animation]});host.setAttribute('data-progress',String(progress));intent()}
 const observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??false;resume()});observer.observe(host)
 setup();trigger.addEventListener('pointerenter',enter);trigger.addEventListener('pointerleave',leave);trigger.addEventListener('focus',focus);trigger.addEventListener('blur',blur);document.addEventListener('visibilitychange',resume);media.addEventListener('change',setup)
 return()=>{disposed=true;observer.disconnect();cancel();animations.forEach(a=>a.cancel());trigger.removeEventListener('pointerenter',enter);trigger.removeEventListener('pointerleave',leave);trigger.removeEventListener('focus',focus);trigger.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',resume);media.removeEventListener('change',setup);host.replaceChildren()}
}

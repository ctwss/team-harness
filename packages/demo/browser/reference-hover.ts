import {anchorFloating} from './floating'
import {validLocalImageData} from '../local-image'
import {compactQuoteContext} from '../conversation/quote-preview'
import {iconPaths,isIconName} from '../icons'

const skillOwnerIcons:Record<string,string>={
 official:'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4',
 user:'M20 21a8 8 0 0 0-16 0 M12 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 team:iconPaths.team,project:iconPaths.folder,device:iconPaths.cloud,
}
function hoverIcon(path:string,size:number){
 const ns='http://www.w3.org/2000/svg',icon=document.createElementNS(ns,'svg'),shape=document.createElementNS(ns,'path')
 icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('width',String(size));icon.setAttribute('height',String(size));icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','2');icon.setAttribute('stroke-linecap','round');icon.setAttribute('stroke-linejoin','round');icon.setAttribute('aria-hidden','true');shape.setAttribute('d',path);icon.append(shape);return icon
}

/** Pointer-only supplement to the separately accessible reference summary control. */
export function observeReferenceHover(root:HTMLElement){
 let anchor:HTMLElement|undefined,panel:HTMLElement|undefined,release:(()=>void)|undefined,timer:ReturnType<typeof setTimeout>|undefined,imageTimer:ReturnType<typeof setTimeout>|undefined
 function cancelClose(){if(timer)clearTimeout(timer);timer=undefined}
 function close(){cancelClose();if(imageTimer)clearTimeout(imageTimer);imageTimer=undefined;release?.();release=undefined;panel?.remove();panel=undefined;anchor=undefined}
 function scheduleClose(){cancelClose();timer=setTimeout(close,120)}
 function over(event:PointerEvent){
  if(event.pointerType==='touch'||!(event.target instanceof Element))return
  const row=event.target.closest<HTMLElement>('[data-reference-hover-anchor]')
  if(!row||!root.contains(row)||row.closest('[data-expanded=true]')||row.matches('details[open]'))return
  if(row===anchor){cancelClose();return}
  close();anchor=row
  panel=document.createElement('div');panel.className='th-reference-hover';panel.dataset.testid='reference-hover';panel.setAttribute('aria-hidden','true')
  const source=row.querySelector<HTMLElement>('[data-reference-open]'),title=document.createElement('strong'),summary=document.createElement('p')
  title.dataset.referenceHoverTitle=''
  if(source)title.dataset.referenceHoverOpen=''
  title.textContent=row.dataset.hoverTitle??''
  if(row.dataset.hoverKind==='quote'){
   const quote=document.createElement('span');quote.dataset.referenceQuote='';quote.textContent=row.dataset.hoverSummary??''
   summary.append(document.createTextNode(compactQuoteContext(row.dataset.hoverPrefix,'prefix')),quote,document.createTextNode(compactQuoteContext(row.dataset.hoverSuffix,'suffix')))
  }else summary.textContent=row.dataset.hoverSummary??''
  const open=()=>{close();source?.focus({preventScroll:true});source?.click()},cover=row.dataset.hoverImage
  if(validLocalImageData(cover)){
   const image=document.createElement('img'),targetPanel=panel,annotation=row.dataset.hoverKind==='annotation'
   targetPanel.dataset.referenceKind=annotation?'annotation':'game';image.alt='';image.addEventListener('click',open)
   image.addEventListener('error',()=>{if(!targetPanel.isConnected)return;image.remove();delete targetPanel.dataset.referenceKind;targetPanel.style.display='';targetPanel.style.alignItems='';targetPanel.style.justifyContent='';targetPanel.append(title,summary)},{once:true})
   if(annotation){
    const [x,y,width,height,imageWidth,imageHeight]=(row.dataset.hoverBounds??'').split(',').map(Number)
    if([x,y,width,height,imageWidth,imageHeight].every(Number.isFinite)&&width>0&&height>0&&imageWidth>0&&imageHeight>0){
     const fit=Math.min(216/imageWidth,216/imageHeight)
     targetPanel.style.display='flex';targetPanel.style.alignItems='center';targetPanel.style.justifyContent='center'
     image.style.width=`${imageWidth*fit}px`;image.style.height=`${imageHeight*fit}px`
     image.style.transformOrigin=`${(x+width/2)/imageWidth*100}% ${(y+height/2)/imageHeight*100}%`
     image.addEventListener('load',()=>{imageTimer=setTimeout(()=>{if(image.isConnected)image.style.transform=`scale(${Math.min(32,imageWidth/width,imageHeight/height)})`},matchMedia('(prefers-reduced-motion: reduce)').matches?0:300)},{once:true})
    }
   }
   image.src=cover;targetPanel.append(image)
  }else if(row.dataset.hoverKind==='skill'){
   panel.dataset.referenceKind='skill'
   const iconName=isIconName(row.dataset.hoverSkillIcon)?row.dataset.hoverSkillIcon:'sparkles',skillIcon=hoverIcon(iconPaths[iconName],20),copy=document.createElement('div')
   skillIcon.dataset.referenceSkillIcon=iconName;copy.append(title)
   if(row.dataset.hoverSummary)copy.append(summary)
   panel.append(skillIcon,copy)
   const kind=row.dataset.hoverOwnerKind,owner=row.dataset.hoverOwner
   if(kind&&owner&&Object.prototype.hasOwnProperty.call(skillOwnerIcons,kind)){
    const badge=document.createElement('span');badge.dataset.referenceSkillOwner=kind;badge.append(hoverIcon(skillOwnerIcons[kind],14),document.createTextNode(owner));panel.append(badge)
   }
  }else panel.append(title,summary)
  if(source)title.addEventListener('click',open)
  panel.addEventListener('pointerover',cancelClose)
  panel.addEventListener('pointerout',event=>{if(!(event.relatedTarget instanceof Node&&panel?.contains(event.relatedTarget))&&!(event.relatedTarget instanceof Node&&anchor?.contains(event.relatedTarget)))scheduleClose()})
  const style=getComputedStyle(row)
  for(const name of ['--surface','--surface2','--line','--text','--secondary','--focus','--menu-shadow','--th-font'])panel.style.setProperty(name,style.getPropertyValue(name))
  document.body.append(panel);release=anchorFloating(row,panel,'top',row.dataset.hoverKind==='annotation'?216:160)
 }
 function out(event:PointerEvent){if(anchor&&event.target instanceof Node&&anchor.contains(event.target)&&!(event.relatedTarget instanceof Node&&anchor.contains(event.relatedTarget))&&!(event.relatedTarget instanceof Node&&panel?.contains(event.relatedTarget)))scheduleClose()}
 function focus(event:FocusEvent){if(anchor&&event.target instanceof Node&&!anchor.contains(event.target)&&!panel?.contains(event.target))close()}
 function pointerDown(event:PointerEvent){if(!(event.target instanceof Node&&panel?.contains(event.target)))close()}
 function key(event:KeyboardEvent){if(event.key==='Escape')close()}
 const changed=new MutationObserver(()=>{if(anchor&&(!anchor.isConnected||anchor.closest('[data-expanded=true]')||anchor.matches('details[open]')))close()})
 changed.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['data-expanded','open']})
 root.addEventListener('pointerover',over);root.addEventListener('pointerout',out)
 document.addEventListener('pointerdown',pointerDown);document.addEventListener('focusin',focus);document.addEventListener('keydown',key)
 return()=>{root.removeEventListener('pointerover',over);root.removeEventListener('pointerout',out);document.removeEventListener('pointerdown',pointerDown);document.removeEventListener('focusin',focus);document.removeEventListener('keydown',key);changed.disconnect();close()}
}

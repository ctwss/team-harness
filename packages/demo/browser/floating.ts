import {autoUpdate,computePosition,flip,offset,shift,size,type Placement,type ReferenceElement} from '@floating-ui/dom'

export function floatingPadding(){
 const chrome=Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--th-chrome-height'))||0
 return {top:chrome+8,right:12,bottom:12,left:12}
}

export function floatingMiddleware(active:()=>boolean=()=>true,maxHeight=Infinity){
 const padding=floatingPadding()
 return [offset(6),flip({padding}),shift({padding}),size({padding,apply({availableHeight,availableWidth,elements}){
  if(!active())return
  elements.floating.style.maxHeight=Math.max(0,Math.min(availableHeight,maxHeight))+'px'
  elements.floating.style.maxWidth=Math.max(0,availableWidth)+'px'
 }})]
}

export function clearFloating(panel:HTMLElement){
 for(const name of ['position','visibility','left','top','bottom','max-height','max-width'])panel.style.removeProperty(name)
 delete panel.dataset.placement
}

/** Open-only observation; callers dispose on close, breakpoint changes and unmount. */
export function anchorFloating(reference:ReferenceElement,panel:HTMLElement,placement:Placement='bottom-start',maxHeight=Infinity){
 let alive=true,revision=0
 panel.style.position='fixed';panel.style.visibility='hidden'
 const update=()=>{
  const request=++revision
  void computePosition(reference,panel,{placement,strategy:'fixed',middleware:floatingMiddleware(()=>alive,maxHeight)}).then(result=>{
   if(!alive||request!==revision)return
   Object.assign(panel.style,{left:result.x+'px',top:result.y+'px',bottom:'auto',visibility:'visible'})
   panel.dataset.placement=result.placement
  })
 }
 const dispose=autoUpdate(reference,panel,update)
 return(reset=true)=>{alive=false;revision++;dispose();if(reset)clearFloating(panel)}
}

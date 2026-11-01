import {text} from '../i18n'
import {canvasUpscaleOptions,type CanvasUpscaleResolution} from './image-canvas-upscale'

export interface CanvasToolImage {
 id:string
 width:number
 height:number
 left:number
 top:number
 screenWidth:number
 screenHeight:number
}
export type CanvasImageProcessing='upscale'|'background'|'text'

/** Selection actions share canvas ownership; simulated processing never creates image bytes. */
export function mountCanvasImageTools(stage:HTMLElement,actions:{preview:(trigger:HTMLElement)=>void;download:()=>void;copy:()=>void;remove:()=>void;editText:()=>boolean;announce:(message:string)=>void;processing?:(scope:string,id:string,kind?:CanvasImageProcessing)=>void}){
 const doc=stage.ownerDocument,root=doc.createElement('div'),main=doc.createElement('div'),upscalePanel=doc.createElement('div'),moreMenu=doc.createElement('div'),message=doc.createElement('div')
 root.className='th-canvas-image-tools';root.dataset.canvasImageTools='';root.hidden=true;root.setAttribute('role','group');root.setAttribute('aria-label',text('imageCanvasImageActions'))
 main.className='th-canvas-image-tools-main';upscalePanel.className='th-canvas-upscale-panel';upscalePanel.hidden=true;moreMenu.className='th-canvas-image-more';moreMenu.dataset.canvasImageMoreMenu='';moreMenu.setAttribute('role','menu');moreMenu.hidden=true;message.className='th-canvas-image-tools-message';message.setAttribute('role','status');message.hidden=true
 const button=(label:string,action:()=>void)=>{const node=doc.createElement('button');node.type='button';node.textContent=label;node.setAttribute('aria-label',label);node.onclick=action;return node}
 let scope='',image:CanvasToolImage|undefined,allowed=false,mode:'main'|'upscale'='main',busy=false,timer:number|undefined,disposed=false
 let running:{scope:string;id:string}|undefined
 const finishProcessing=()=>{if(running){actions.processing?.(running.scope,running.id);running=undefined}}
 const place=()=>{if(!image||root.hidden)return;const center=image.left+image.screenWidth/2,below=image.top+image.screenHeight+10,above=image.top-root.offsetHeight-10;root.style.left=Math.max(4,Math.min(stage.clientWidth-root.offsetWidth-4,center-root.offsetWidth/2))+'px';root.style.top=Math.max(4,Math.min(stage.clientHeight-root.offsetHeight-4,below+root.offsetHeight<=stage.clientHeight?below:above))+'px'}
 const closeMore=()=>{moreMenu.hidden=true;more.setAttribute('aria-expanded','false')}
 const refresh=()=>{
  const blocked=!allowed||busy||!image,tooLarge=!!image&&Math.max(image.width,image.height)>4096
  upscale.disabled=blocked||tooLarge;removeBg.disabled=blocked||tooLarge;editText.disabled=blocked
  upscale.title=removeBg.title=tooLarge?text('imageCanvasImageTooLarge'):!allowed?text('imageCanvasGenerateReadOnly'):''
  select.disabled=confirm.disabled=blocked;back.disabled=busy
 }
 const showResult=(kind:'upscale'|'background'|'text')=>{
  if(!image||!allowed||busy)return
  const target=image.id,taskScope=scope
  busy=true;running={scope:taskScope,id:target};actions.processing?.(taskScope,target,kind);message.hidden=false;message.textContent=text('imageCanvasImageProcessing');refresh();place()
  timer=doc.defaultView?.setTimeout(()=>{
   timer=undefined;busy=false;finishProcessing()
   if(disposed||scope!==taskScope)return
   const result=kind==='text'?text('imageCanvasImageTextMock'):text('imageCanvasImageProcessMock')
   actions.announce(result)
   if(image?.id===target){message.hidden=false;message.textContent=result}
   refresh();place()
  },450)
 }
 const upscale=button(text('imageCanvasUpscale'),()=>{if(!image)return;mode='upscale';message.hidden=true;main.hidden=true;upscalePanel.hidden=false;closeMore();updateOptions();place();select.focus({preventScroll:true})})
 const removeBg=button(text('imageCanvasRemoveBackground'),()=>showResult('background')),editText=button(text('imageCanvasEditText'),()=>{if(!actions.editText())showResult('text')})
 const download=button(text('imageCanvasDownload'),()=>actions.download()),more=button(text('imageCanvasMore'),()=>{moreMenu.hidden=!moreMenu.hidden;more.setAttribute('aria-expanded',String(!moreMenu.hidden));if(!moreMenu.hidden){const stageRect=stage.getBoundingClientRect(),rootRect=root.getBoundingClientRect();const above=rootRect.bottom+moreMenu.offsetHeight>stageRect.bottom;moreMenu.style.top=above?'auto':'100%';moreMenu.style.bottom=above?'100%':'auto';preview.focus({preventScroll:true})}})
 upscale.dataset.canvasUpscale='';removeBg.dataset.canvasRemoveBackground='';editText.dataset.canvasEditText='';download.dataset.canvasImageDownload='';more.dataset.canvasImageMore='';more.setAttribute('aria-haspopup','menu');more.setAttribute('aria-expanded','false')
 const preview=button(text('imageCanvasOpen'),()=>{closeMore();actions.preview(more)}),copy=button(text('imageCanvasCopy'),()=>{closeMore();actions.copy()}),remove=button(text('imageCanvasDelete'),()=>{closeMore();actions.remove()})
 for(const item of [preview,copy,remove])item.setAttribute('role','menuitem');preview.dataset.canvasImagePreview='';copy.dataset.canvasImageCopy='';remove.dataset.canvasImageDelete='';moreMenu.append(preview,copy,remove);main.append(upscale,removeBg,editText,download,more)
 const back=button(text('back'),()=>{mode='main';upscalePanel.hidden=true;main.hidden=false;message.hidden=true;place();upscale.focus({preventScroll:true})}),heading=doc.createElement('span'),select=doc.createElement('select'),confirm=button(text('imageCanvasUpscaleConfirm'),()=>showResult('upscale'))
 back.dataset.canvasUpscaleBack='';heading.textContent=text('imageCanvasUpscale');select.dataset.canvasUpscaleResolution='';select.setAttribute('aria-label',text('imageCanvasUpscaleResolution'));confirm.dataset.canvasUpscaleConfirm='';upscalePanel.append(back,heading,select,confirm)
 function updateOptions(){
  if(!image)return
  const options=canvasUpscaleOptions(image.width,image.height),current=Number(select.value) as CanvasUpscaleResolution
  select.replaceChildren()
  for(const item of options){const option=doc.createElement('option');option.value=String(item.value);option.textContent=`${item.label} (${item.width} × ${item.height})`;option.disabled=item.disabled;select.append(option)}
  const chosen=options.find(item=>item.value===current&&!item.disabled)??options.find(item=>!item.disabled)
  select.value=chosen?String(chosen.value):'';confirm.disabled=!allowed||busy||!chosen
 }
 root.append(main,upscalePanel,moreMenu,message);stage.append(root)
 root.addEventListener('pointerdown',event=>event.stopPropagation());root.addEventListener('click',event=>event.stopPropagation())
 const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.contains(event.target))closeMore()};doc.addEventListener('pointerdown',outside,true)
 root.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(!moreMenu.hidden){closeMore();more.focus({preventScroll:true})}else if(mode==='upscale'&&!busy)back.click();else stage.focus({preventScroll:true})}else event.stopPropagation()})
 return {
  update(nextScope:string,nextImage:CanvasToolImage|undefined,visible:boolean,canProcess:boolean){
   if(nextScope!==scope){if(timer!==undefined)doc.defaultView?.clearTimeout(timer);timer=undefined;busy=false;finishProcessing();scope=nextScope;image=undefined}
   const changed=image?.id!==nextImage?.id,dimensions=image?.width!==nextImage?.width||image?.height!==nextImage?.height
   image=nextImage;allowed=canProcess
   if(changed){mode='main';main.hidden=false;upscalePanel.hidden=true;message.hidden=true;select.value='';closeMore()}
   root.hidden=!visible||!image
   if(root.hidden||!image)return
   if(mode==='upscale'&&dimensions)updateOptions()
   refresh()
   place()
  },
  dispose(){disposed=true;if(timer!==undefined)doc.defaultView?.clearTimeout(timer);finishProcessing();doc.removeEventListener('pointerdown',outside,true);root.remove()},
 }
}

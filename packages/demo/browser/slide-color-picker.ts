import {text} from '../i18n'

const colors=['#00000000','#333333','#ff0000','#ff9900','#ffff00','#00b050','#0070c0','#7030a0','#ffffff']
const validColor=(value:string)=>/^#(?:[a-f\d]{3}|[a-f\d]{6}|[a-f\d]{8})$/i.test(value)

/** Locally scoped color picker; selecting a value commits one undoable edit. */
export function createSlideColorPicker(doc:Document,current:string,onChange:(color:string)=>void,label=text('slidesTextColor')){
 const trigger=doc.createElement('button'),swatch=doc.createElement('span'),view=doc.defaultView
 trigger.type='button';trigger.dataset.slideTextControl='color';trigger.setAttribute('aria-label',label);trigger.setAttribute('aria-expanded','false');trigger.className='th-slide-color-trigger';swatch.style.backgroundColor=validColor(current)?current:'#000000';trigger.append(swatch)
 let panel:HTMLDivElement|undefined
 const close=(restore=false)=>{
  if(!panel)return
  doc.removeEventListener('pointerdown',outside,true);doc.removeEventListener('keydown',key,true);view?.removeEventListener('scroll',scrolled,true);view?.removeEventListener('resize',scrolled);panel.remove();panel=undefined;trigger.setAttribute('aria-expanded','false');if(restore&&trigger.isConnected)trigger.focus({preventScroll:true})
 }
 const outside=(event:PointerEvent)=>{if(!panel?.contains(event.target as Node)&&!trigger.contains(event.target as Node))close()}
 const scrolled=()=>close()
 const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true)}}
 const choose=(value:string)=>{close(true);onChange(value)}
 trigger.onclick=()=>{
  if(panel){close(true);return}
  const popover=doc.createElement('div'),title=doc.createElement('p'),palette=doc.createElement('div'),form=doc.createElement('form'),input=doc.createElement('input'),submit=doc.createElement('button')
  panel=popover;popover.className='th-slide-color-picker';popover.dataset.slideColorPicker='';popover.setAttribute('role','dialog');popover.setAttribute('aria-label',label);title.textContent=text('slidesCommonColors');palette.className='th-slide-color-swatches'
  colors.forEach(value=>{const choice=doc.createElement('button');choice.type='button';choice.dataset.slideColor=value;choice.setAttribute('aria-label',value==='#00000000'?text('slidesColorTransparent'):value);choice.style.backgroundColor=value;choice.setAttribute('aria-pressed',String(value.toLowerCase()===current.toLowerCase()));choice.onclick=()=>choose(value);palette.append(choice)})
  form.dataset.slideColorForm='';input.type='text';input.value=validColor(current)?current:'#000000';input.maxLength=9;input.dataset.slideColorHex='';input.setAttribute('aria-label',text('slidesColorHex'));submit.type='submit';submit.textContent=text('save');form.append(input,submit)
  form.onsubmit=event=>{event.preventDefault();const value=input.value.trim();if(validColor(value)){input.setCustomValidity('');choose(value)}else{input.setCustomValidity(text('slidesColorInvalid'));input.reportValidity()}}
  input.oninput=()=>input.setCustomValidity('');popover.append(title,palette,form);doc.body.append(popover);trigger.setAttribute('aria-expanded','true')
  const rect=trigger.getBoundingClientRect(),width=popover.offsetWidth,height=popover.offsetHeight,viewportWidth=view?.innerWidth??doc.documentElement.clientWidth,viewportHeight=view?.innerHeight??doc.documentElement.clientHeight
  popover.style.left=Math.max(8,Math.min(rect.left,viewportWidth-width-8))+'px';popover.style.top=Math.max(8,Math.min(rect.bottom+8,viewportHeight-height-8))+'px'
  doc.addEventListener('pointerdown',outside,true);doc.addEventListener('keydown',key,true);view?.addEventListener('scroll',scrolled,true);view?.addEventListener('resize',scrolled);input.focus({preventScroll:true})
 }
 return {element:trigger,dispose:()=>close()}
}

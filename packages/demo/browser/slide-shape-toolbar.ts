import type {StructuredSlide,StructuredSlideElement} from '../conversation/structured-slide'
import {text} from '../i18n'
import {createSlideColorPicker} from './slide-color-picker'

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const resolveColor=(value:unknown,theme:StructuredSlide['theme'])=>typeof value==='string'?(value.startsWith('$')?theme.colors[value.slice(1)]??'#000000':value):'#000000'

/** Local shape and icon controls for the selected structured element. */
export function appendSlideShapeToolbar(toolbar:HTMLElement,element:StructuredSlideElement,theme:StructuredSlide['theme'],change:(next:StructuredSlideElement)=>void,resize:(bounds:[number,number,number,number])=>void){
 if(element.elementType!=='shape'&&element.elementType!=='icon')return ()=>{}
 const doc=toolbar.ownerDocument,fill=record(element.fill)?element.fill:undefined,border=record(element.border)?element.border:undefined,disposers:(()=>void)[]=[]
 const picker=(id:string,label:string,color:string,onChange:(value:string)=>void)=>{const item=createSlideColorPicker(doc,color,onChange,label);delete item.element.dataset.slideTextControl;item.element.dataset.slidePaintControl=id;toolbar.append(item.element);disposers.push(item.dispose)}
 picker('fill',text(element.elementType==='shape'?'slidesShapeFill':'slidesIconFill'),resolveColor(fill?.color??'$primary',theme),color=>change({...element,fill:{type:'solid',color}}))
 if(element.elementType==='shape'){
  const style=doc.createElement('select'),styles:[string,string][]=[['none',text('slidesBorderNone')],['solid',text('slidesBorderSolid')],['dash',text('slidesBorderDash')],['dot',text('slidesBorderDot')]],current=styles.some(([value])=>value===border?.style)?String(border?.style):border?'solid':'none'
  style.dataset.slidePaintControl='border-style';style.setAttribute('aria-label',text('slidesShapeBorder'));styles.forEach(([value,label])=>{const option=doc.createElement('option');option.value=value;option.textContent=label;style.append(option)});style.value=current
  style.onchange=()=>change({...element,border:{...(border??{}),style:style.value,...(border?.width===undefined?{width:2}:{}),...(border?.color===undefined?{color:'$text'}:{})}});toolbar.append(style)
  if(current!=='none'){
   const width=doc.createElement('input'),value=typeof border?.width==='number'&&Number.isFinite(border.width)?border.width:2
   width.type='number';width.min='0';width.max='50';width.step='1';width.value=String(value);width.dataset.slidePaintControl='border-width';width.setAttribute('aria-label',text('slidesShapeBorderWidth'));width.onchange=()=>{const next=Number(width.value);if(Number.isFinite(next)&&next>=0&&next<=50)change({...element,border:{...(border??{}),width:next}});else width.value=String(value)};toolbar.append(width)
   picker('border-color',text('slidesShapeBorderColor'),resolveColor(border?.color??'$text',theme),color=>change({...element,border:{...(border??{}),color}}))
  }
 }else{
  const input=doc.createElement('input'),[x,y,width,height]=element.bounds,value=Math.round(Math.max(width,height))
  input.type='number';input.min='12';input.max='720';input.step='4';input.value=String(value);input.dataset.slidePaintControl='icon-size';input.setAttribute('aria-label',text('slidesIconSize'))
  input.onchange=()=>{const size=Number(input.value);if(!Number.isFinite(size)||size<12||size>720){input.value=String(value);return}const scale=Math.max(width,height)>0?size/Math.max(width,height):1;resize([x,y,Math.max(width,height)>0?Math.round(width*scale*100)/100:size,Math.max(width,height)>0?Math.round(height*scale*100)/100:size])};toolbar.append(input)
 }
 return ()=>disposers.forEach(dispose=>dispose())
}

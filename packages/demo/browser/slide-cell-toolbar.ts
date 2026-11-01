import type {StructuredSlide,StructuredSlideElement} from '../conversation/structured-slide'
import {text} from '../i18n'
import {createSlideColorPicker} from './slide-color-picker'

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const resolve=(value:unknown,theme:StructuredSlide['theme'])=>typeof value==='string'?(value.startsWith('$')?theme.colors[value.slice(1)]??'#000000':value):'#000000'

/** Controls apply to one recorded table cell; rich inline overrides remain intact. */
export function appendSlideCellToolbar(toolbar:HTMLElement,element:StructuredSlideElement,cell:Record<string,unknown>,theme:StructuredSlide['theme'],change:(next:Record<string,unknown>)=>void){
 const doc=toolbar.ownerDocument,style=record(element.style)?element.style:{},content=record(cell.content)?cell.content:{text:''},edges=record(cell.borders)?cell.borders:{},candidate=cell.border??edges.top??edges.right??edges.bottom??edges.left,border=record(candidate)?candidate:{},disposers:(()=>void)[]=[]
 const patchContent=(values:Record<string,unknown>)=>change({...cell,content:{...content,...values}})
 const picker=(id:string,label:string,value:unknown,onChange:(color:string)=>void)=>{const item=createSlideColorPicker(doc,resolve(value,theme),onChange,label);delete item.element.dataset.slideTextControl;item.element.dataset.slideCellControl=id;toolbar.append(item.element);disposers.push(item.dispose)}
 const select=(id:string,label:string,options:[string,string][],current:string,onChange:(value:string)=>void)=>{const control=doc.createElement('select');control.dataset.slideCellControl=id;control.setAttribute('aria-label',label);options.forEach(([value,label])=>{const option=doc.createElement('option');option.value=value;option.textContent=label;control.append(option)});control.value=current;control.onchange=()=>onChange(control.value);toolbar.append(control)}
 let scope='none';if(record(cell.border))scope='all';else if(Object.keys(edges).length===1)scope=Object.keys(edges)[0]
 const scopes:[string,string][]=[['none',text('slidesBorderNone')],['all',text('slidesTableAll')],['top',text('slidesTextTop')],['right',text('slidesTextRight')],['bottom',text('slidesTextBottom')],['left',text('slidesTextLeft')]]
 const applyBorder=(target:string,patch:Record<string,unknown>={})=>{const next={...cell},value={color:typeof border.color==='string'?border.color:'#333333',style:typeof border.style==='string'?border.style:'solid',width:typeof border.width==='number'?border.width:1,...patch};if(target==='none'){delete next.border;delete next.borders}else if(target==='all'){next.border=value;delete next.borders}else next.borders={...edges,[target]:value};change(next)}
 select('border-scope',text('slidesCellBorderScope'),scopes,scope,value=>applyBorder(value))
 const styles:[string,string][]=[['none',text('slidesBorderNone')],['solid',text('slidesBorderSolid')],['dash',text('slidesBorderDash')],['dot',text('slidesBorderDot')]],currentStyle=styles.some(([value])=>value===border.style)?String(border.style):'solid'
 select('border-style',text('slidesCellBorderStyle'),styles,currentStyle,value=>applyBorder(scope==='none'?'all':scope,{style:value}))
 const number=(id:string,label:string,value:number,min:number,max:number,onChange:(value:number)=>void)=>{const input=doc.createElement('input');input.type='number';input.min=String(min);input.max=String(max);input.step='1';input.value=String(value);input.dataset.slideCellControl=id;input.setAttribute('aria-label',label);input.onchange=()=>{const next=Number(input.value);if(Number.isFinite(next)&&next>=min&&next<=max)onChange(next);else input.value=String(value)};toolbar.append(input)}
 number('border-width',text('slidesCellBorderWidth'),typeof border.width==='number'?border.width:1,0,50,value=>applyBorder(scope==='none'?'all':scope,{width:value}))
 picker('border-color',text('slidesCellBorderColor'),border.color??'#333333',color=>applyBorder(scope==='none'?'all':scope,{color}))
 picker('fill',text('slidesCellFill'),record(cell.fill)?cell.fill.color:record(style.fill)?style.fill.color:'#ffffff',color=>change({...cell,fill:{type:'solid',color}}))
 const family=typeof content.fontFamily==='string'?content.fontFamily:typeof style.fontFamily==='string'?style.fontFamily:'',font=doc.createElement('input');font.type='text';font.maxLength=100;font.value=family;font.dataset.slideCellControl='font-family';font.setAttribute('aria-label',text('slidesCellFont'));font.onchange=()=>{const value=font.value.trim();if(value&&/^[\p{L}\p{N}_\s,\-]{1,100}$/u.test(value))patchContent({fontFamily:value});else font.value=family};toolbar.append(font)
 number('font-size',text('slidesCellSize'),typeof content.fontSize==='number'?content.fontSize:typeof style.fontSize==='number'?style.fontSize:16,6,120,value=>patchContent({fontSize:value}))
 picker('text-color',text('slidesCellColor'),content.color??style.bodyColor??'#333333',color=>patchContent({color}))
 const rich=typeof content.text==='string'&&/<[^>]+>/.test(content.text)
 const mark=(id:string,label:string,key:string,on:unknown,off:unknown,glyph:string)=>{const control=doc.createElement('button'),active=content[key]===on;control.type='button';control.dataset.slideCellControl=id;control.textContent=glyph;control.setAttribute('aria-label',label);control.setAttribute('aria-pressed',String(active));control.disabled=rich;control.dataset.unavailable=String(rich);if(rich)control.title=text('slidesTableRichUnsupported');control.onclick=()=>patchContent({[key]:active?off:on});toolbar.append(control)}
 mark('bold',text('slidesTextBold'),'bold',true,false,'B');mark('italic',text('slidesTextItalic'),'fontStyle','italic','normal','I');mark('underline',text('slidesTextUnderline'),'underline',true,false,'U');mark('strike',text('slidesTextStrike'),'strike',true,false,'S')
 const align=Array.isArray(content.align)?content.align:[]
 select('align',text('slidesCellAlign'),[['left',text('slidesTextLeft')],['center',text('slidesTextCenter')],['right',text('slidesTextRight')],['justify',text('slidesTextJustify')]],String(align[0]??style.align??'center'),value=>patchContent({align:[value,align[1]??null]}))
 select('vertical',text('slidesCellVertical'),[['top',text('slidesTextTop')],['middle',text('slidesTextMiddle')],['bottom',text('slidesTextBottom')]],String(align[1]??style.anchor??'middle'),value=>patchContent({align:[align[0]??null,value]}))
 return ()=>disposers.forEach(dispose=>dispose())
}

import type {StructuredSlide,StructuredSlideElement} from '../conversation/structured-slide'
import {text} from '../i18n'
import {createSlideColorPicker} from './slide-color-picker'

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value)) as T
const resolve=(value:unknown,theme:StructuredSlide['theme'])=>typeof value==='string'?(value.startsWith('$')?theme.colors[value.slice(1)]??'#000000':value):'#000000'

/** Table-level styles; explicit rich-text overrides remain untouched. */
export function appendSlideTableToolbar(toolbar:HTMLElement,element:StructuredSlideElement,theme:StructuredSlide['theme'],change:(next:StructuredSlideElement)=>void){
 if(element.elementType!=='table'||!Array.isArray(element.rows))return ()=>{}
 const doc=toolbar.ownerDocument,style=record(element.style)?element.style:{},candidate=style.border??style.bodyBorder??style.bodyBorderV??style.borderTop??style.borderRight??style.borderBottom??style.borderLeft??element.border,border=record(candidate)?candidate:{},disposers:(()=>void)[]=[]
 const patch=(values:Record<string,unknown>)=>change({...element,style:{...style,...values}})
 const picker=(id:string,label:string,value:unknown,onChange:(color:string)=>void)=>{const item=createSlideColorPicker(doc,resolve(value,theme),onChange,label);delete item.element.dataset.slideTextControl;item.element.dataset.slideTableControl=id;toolbar.append(item.element);disposers.push(item.dispose)}
 const borderKeys=['border','bodyBorder','bodyBorderV','borderTop','borderRight','borderBottom','borderLeft','headerBorder']
 const applyBorder=(scope:string,patchValue:Record<string,unknown>={})=>{
  const next=clone(element),nextStyle=record(next.style)?next.style:{},current={color:typeof border.color==='string'?border.color:'#333333',style:typeof border.style==='string'?border.style:'solid',width:typeof border.width==='number'?border.width:1,...patchValue}
  borderKeys.forEach(key=>delete nextStyle[key]);delete next.border
  next.rows=(next.rows as unknown[][]).map(row=>row.map(cell=>{if(!record(cell))return cell;const copy={...cell};delete copy.border;delete copy.borders;return copy}))
  if(scope==='all'){nextStyle.border=current;nextStyle.bodyBorder=current}else if(scope==='outside')nextStyle.border=current
  else if(scope==='horizontal'){nextStyle.bodyBorder=current;nextStyle.bodyBorderV={...current,width:0}}
  else if(scope==='vertical')nextStyle.bodyBorderV=current
  else {const key={top:'borderTop',right:'borderRight',bottom:'borderBottom',left:'borderLeft'}[scope];if(key)nextStyle[key]=current}
  next.style=nextStyle;change(next)
 }
 const select=(id:string,label:string,options:[string,string][],current:string,onChange:(value:string)=>void)=>{const control=doc.createElement('select');control.dataset.slideTableControl=id;control.setAttribute('aria-label',label);options.forEach(([value,label])=>{const option=doc.createElement('option');option.value=value;option.textContent=label;control.append(option)});control.value=current;control.onchange=()=>onChange(control.value);toolbar.append(control)}
 const scopes:[string,string][]=[['all',text('slidesTableAll')],['outside',text('slidesTableOutside')],['horizontal',text('slidesTableHorizontal')],['vertical',text('slidesTableVertical')],['top',text('slidesTextTop')],['right',text('slidesTextRight')],['bottom',text('slidesTextBottom')],['left',text('slidesTextLeft')]]
 let scope='all';if(style.border&&!style.bodyBorder)scope='outside';else if(style.bodyBorder&&!style.border)scope='horizontal';else if(style.bodyBorderV&&!style.bodyBorder&&!style.border)scope='vertical';else if(style.borderTop)scope='top';else if(style.borderRight)scope='right';else if(style.borderBottom)scope='bottom';else if(style.borderLeft)scope='left'
 select('border-scope',text('slidesTableBorderScope'),scopes,scope,value=>applyBorder(value))
 const borderStyles:[string,string][]=[['none',text('slidesBorderNone')],['solid',text('slidesBorderSolid')],['dash',text('slidesBorderDash')],['dot',text('slidesBorderDot')]],currentStyle=borderStyles.some(([value])=>value===border.style)?String(border.style):'solid'
 select('border-style',text('slidesTableBorderStyle'),borderStyles,currentStyle,value=>applyBorder(scope,{style:value}))
 const number=(id:string,label:string,value:number,min:number,max:number,onChange:(value:number)=>void)=>{const input=doc.createElement('input');input.type='number';input.min=String(min);input.max=String(max);input.step='1';input.value=String(value);input.dataset.slideTableControl=id;input.setAttribute('aria-label',label);input.onchange=()=>{const next=Number(input.value);if(Number.isFinite(next)&&next>=min&&next<=max)onChange(next);else input.value=String(value)};toolbar.append(input)}
 number('border-width',text('slidesTableBorderWidth'),typeof border.width==='number'?border.width:1,0,50,value=>applyBorder(scope,{width:value}))
 picker('border-color',text('slidesTableBorderColor'),border.color??'#333333',color=>applyBorder(scope,{color}))
 picker('fill',text('slidesTableFill'),record(style.fill)?style.fill.color:'#ffffff',color=>patch({fill:{type:'solid',color}}))
 const font=doc.createElement('input'),fontValue=typeof style.fontFamily==='string'?style.fontFamily:'';font.type='text';font.maxLength=100;font.value=fontValue;font.dataset.slideTableControl='font-family';font.setAttribute('aria-label',text('slidesTableFontFamily'));font.onchange=()=>{const value=font.value.trim();if(value&&/^[\p{L}\p{N}_\s,\-]{1,100}$/u.test(value))patch({fontFamily:value});else font.value=fontValue};toolbar.append(font)
 number('font-size',text('slidesTableFontSize'),typeof style.fontSize==='number'?style.fontSize:16,6,120,value=>patch({fontSize:value}))
 picker('text-color',text('slidesTableTextColor'),style.bodyColor??'#333333',color=>patch({bodyColor:color}))
 const rows=element.rows as unknown[][],cells=rows.flat().filter(record),rich=cells.some(cell=>record(cell.content)&&typeof cell.content.text==='string'&&/<[^>]+>/.test(cell.content.text))
 const mark=(id:string,label:string,key:string,activeValue:unknown,inactiveValue:unknown,glyph:string)=>{const control=doc.createElement('button'),active=cells.length>0&&cells.every(cell=>record(cell.content)&&cell.content[key]===activeValue);control.type='button';control.dataset.slideTableControl=id;control.textContent=glyph;control.setAttribute('aria-label',label);control.setAttribute('aria-pressed',String(active));control.disabled=rich;control.dataset.unavailable=String(rich);if(rich)control.title=text('slidesTableRichUnsupported');control.onclick=()=>{const next=clone(element);next.rows=(next.rows as unknown[][]).map(row=>row.map(cell=>{if(!record(cell))return cell;const content=record(cell.content)?cell.content:{text:''};return {...cell,content:{...content,[key]:active?inactiveValue:activeValue}}}));change(next)};toolbar.append(control)}
 mark('bold',text('slidesTextBold'),'bold',true,false,'B');mark('italic',text('slidesTextItalic'),'fontStyle','italic','normal','I');mark('underline',text('slidesTextUnderline'),'underline',true,false,'U');mark('strike',text('slidesTextStrike'),'strike',true,false,'S')
 select('align',text('slidesTableDefaultAlign'),[['left',text('slidesTextLeft')],['center',text('slidesTextCenter')],['right',text('slidesTextRight')],['justify',text('slidesTextJustify')]],typeof style.align==='string'?style.align:'center',value=>patch({align:value}))
 select('vertical',text('slidesTableDefaultVertical'),[['top',text('slidesTextTop')],['middle',text('slidesTextMiddle')],['bottom',text('slidesTextBottom')]],typeof style.anchor==='string'?style.anchor:'middle',value=>patch({anchor:value}))
 const spacing=typeof style.lineHeight==='number'?String(style.lineHeight):'1',spacings=['1','1.1','1.15','1.2','1.5','2'],options=spacings.includes(spacing)?spacings:[spacing,...spacings]
 select('spacing',text('slidesTableDefaultSpacing'),options.map(item=>[item,item]),spacing,value=>patch({lineHeight:Number(value)}))
 return ()=>disposers.forEach(dispose=>dispose())
}

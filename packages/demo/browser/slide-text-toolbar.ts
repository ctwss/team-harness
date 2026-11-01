import type {StructuredSlide,StructuredSlideElement} from '../conversation/structured-slide'
import {text} from '../i18n'
import {createSlideColorPicker} from './slide-color-picker'

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)

/** Controls for the recorded text element, with no remote font or style service. */
export function appendSlideTextToolbar(toolbar:HTMLElement,element:StructuredSlideElement,theme:StructuredSlide['theme'],change:(next:Record<string,unknown>)=>void){
 if(element.elementType!=='text'||!record(element.content))return ()=>{}
 const doc=toolbar.ownerDocument,content=element.content
 const patch=(values:Record<string,unknown>)=>change({...content,...values})
 const size=doc.createElement('input'),value=typeof content.fontSize==='number'&&Number.isFinite(content.fontSize)?content.fontSize:16
 size.type='number';size.min='6';size.max='120';size.step='1';size.value=String(value);size.dataset.slideTextControl='size';size.setAttribute('aria-label',text('slidesTextSize'))
 size.onchange=()=>{const number=Number(size.value);if(Number.isFinite(number)&&number>=6&&number<=120)patch({fontSize:number});else size.value=String(value)};toolbar.append(size)
 const step=(amount:number,label:string,id:string)=>{const button=doc.createElement('button');button.type='button';button.dataset.slideTextControl=id;button.textContent=amount>0?'A+':'A−';button.setAttribute('aria-label',label);button.disabled=amount>0?value>=120:value<=6;button.dataset.unavailable=String(button.disabled);button.onclick=()=>patch({fontSize:Math.max(6,Math.min(120,value+amount))});toolbar.append(button)}
 step(1,text('slidesTextLarger'),'larger');step(-1,text('slidesTextSmaller'),'smaller')
 const raw=typeof content.color==='string'?(content.color.startsWith('$')?theme.colors[content.color.slice(1)]:content.color):undefined
 const color=createSlideColorPicker(doc,typeof raw==='string'?raw:'#000000',value=>patch({color:value}));toolbar.append(color.element)
 const mark=(id:string,label:string,glyph:string,active:boolean,values:()=>Record<string,unknown>)=>{const button=doc.createElement('button');button.type='button';button.dataset.slideTextControl=id;button.textContent=glyph;button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(active));button.onclick=()=>patch(values());toolbar.append(button)}
 mark('bold',text('slidesTextBold'),'B',content.bold===true,()=>({bold:content.bold!==true}))
 mark('italic',text('slidesTextItalic'),'I',content.fontStyle==='italic',()=>({fontStyle:content.fontStyle==='italic'?'normal':'italic'}))
 mark('underline',text('slidesTextUnderline'),'U',content.underline===true,()=>({underline:content.underline!==true}))
 mark('strike',text('slidesTextStrike'),'S',content.strike===true,()=>({strike:content.strike!==true}))
 const select=(id:string,label:string,options:[string,string][],current:string,onChange:(value:string)=>void)=>{const control=doc.createElement('select');control.dataset.slideTextControl=id;control.setAttribute('aria-label',label);options.forEach(([value,label])=>{const option=doc.createElement('option');option.value=value;option.textContent=label;control.append(option)});control.value=current;control.onchange=()=>onChange(control.value);toolbar.append(control)}
 const align=Array.isArray(content.align)?content.align:[],horizontal=['left','center','right','justify'].includes(String(align[0]))?String(align[0]):'left',vertical=['top','middle','bottom'].includes(String(align[1]))?String(align[1]):'top'
 select('align',text('slidesTextHorizontal'),[['left',text('slidesTextLeft')],['center',text('slidesTextCenter')],['right',text('slidesTextRight')],['justify',text('slidesTextJustify')]],horizontal,next=>patch({align:[next,align[1]??null]}))
 select('vertical',text('slidesTextVertical'),[['top',text('slidesTextTop')],['middle',text('slidesTextMiddle')],['bottom',text('slidesTextBottom')]],vertical,next=>patch({align:[align[0]??null,next]}))
 const spacing=typeof content.lineHeight==='number'?String(content.lineHeight):'1',spacings=['1','1.1','1.15','1.2','1.5','2'],options=spacings.includes(spacing)?spacings:[spacing,...spacings]
 select('spacing',text('slidesTextSpacing'),options.map(item=>[item,item]),spacing,next=>patch({lineHeight:Number(next)}))
 return color.dispose
}

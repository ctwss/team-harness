import {validLocalImageData} from '../local-image'
import katex from 'katex'
import {icons as lucideIcons,type IconNode} from 'lucide'
import {faCar,faCircle,faPlane,faTrain,type IconDefinition} from '@fortawesome/free-solid-svg-icons'
import {faGoogle} from '@fortawesome/free-brands-svg-icons'
import type {StructuredSlide,StructuredSlideElement} from './structured-slide'
import {structuredChartSvg} from './structured-chart'
import {slideTableLayout,type SlideTableCell} from './slide-table-layout'

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const finite=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value)&&Math.abs(value)<=100000
const escape=(value:unknown)=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')
const richTags=new Set(['p','span','strong','b','em','i','u','s','del','ul','ol','li','br','sub','sup','code','pre','blockquote'])
function decodeEntities(value:string):string {
 const named:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0'}
 return value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(whole,body:string)=>{
  if(body[0]!=='#')return named[body.toLowerCase()]??whole
  const point=body[1]?.toLowerCase()==='x'?Number.parseInt(body.slice(2),16):Number.parseInt(body.slice(1),10)
  return Number.isSafeInteger(point)&&point>0&&point<=0x10ffff&&!(point>=0xd800&&point<=0xdfff)?String.fromCodePoint(point):'\ufffd'
 })
}
function richTextNode(value:string):string {
 const decoded=decodeEntities(value);let result='',last=0
 for(const match of decoded.matchAll(/\\\(([\s\S]*?)\\\)/g)){
  result+=escape(decoded.slice(last,match.index)).replace(/\n/g,'<br>');last=match.index!+match[0].length
  if(match[1].length>1000){result+=escape(match[0]);continue}
  try{result+=katex.renderToString(match[1],{output:'mathml',throwOnError:false,trust:false,strict:'ignore',maxExpand:200,maxSize:50})}
  catch{result+=escape(match[0])}
 }
 return result+escape(decoded.slice(last)).replace(/\n/g,'<br>')
}
function richStyle(raw:string,theme:StructuredSlide['theme']):string {
 const declarations:string[]=[]
 for(const item of decodeEntities(raw).split(';')){
  const colon=item.indexOf(':');if(colon<0)continue
  const property=item.slice(0,colon).trim().toLowerCase(),value=item.slice(colon+1).trim()
  if(property==='color'||property==='background-color'){
   const safe=color(value,theme,'');if(safe)declarations.push(property+':'+safe)
  }else if(property==='font-family'){
   if(/^[\p{L}\p{N}_\s,\-]{1,100}$/u.test(value))declarations.push(property+':'+value)
  }else if(property==='font-size'||property==='line-height'||property==='margin-top'||property==='margin-bottom'){
   const parsed=/^(-?(?:\d+(?:\.\d+)?|\.\d+))(px|pt|em|%)?$/.exec(value);if(!parsed)continue
   const n=Number(parsed[1]);if(!Number.isFinite(n))continue
   const allowed=property.startsWith('margin-')?Math.abs(n)<=1000:property==='line-height'&&!parsed[2]?n>=.1&&n<=10:n>0&&n<=1000
   if(allowed)declarations.push(property+':'+n+(parsed[2]??''))
  }else if(property==='font-weight'&&/^(?:normal|bold|[1-9]00)$/.test(value)||property==='font-style'&&/^(?:normal|italic|oblique)$/.test(value)||property==='text-align'&&/^(?:left|center|right|justify)$/.test(value)||property==='list-style-type'&&/^(?:none|disc|circle|square|decimal|lower-roman|upper-roman|lower-alpha|upper-alpha)$/.test(value)||property==='vertical-align'&&/^(?:baseline|sub|super|middle)$/.test(value)||property==='text-decoration'&&/^(?:none|underline|line-through|underline line-through|line-through underline)$/.test(value))declarations.push(property+':'+value)
 }
 return declarations.join(';')
}
function richText(value:string,theme:StructuredSlide['theme']):string {
 const stack:string[]=[];let out='',last=0
 for(const match of value.matchAll(/<!--[\s\S]*?-->|<\/?[a-zA-Z][a-zA-Z0-9-]*(?:"[^"]*"|'[^']*'|[^'">])*?>/g)){
  out+=richTextNode(value.slice(last,match.index));last=match.index!+match[0].length
  const tag=match[0].match(/^<(\/?)([a-z]+)([\s\S]*?)\s*\/?\s*>$/i),name=tag?.[2]?.toLowerCase()
  if(!tag||!name||!richTags.has(name))continue
  if(name==='br'){if(!tag[1])out+='<br>';continue}
  if(tag[1]){if(stack.at(-1)===name){stack.pop();out+='</'+name+'>'}continue}
  let attrs='',style='',dir='',lang=''
  for(const attr of tag[3].matchAll(/([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g)){
   const key=attr[1].toLowerCase(),value=attr[2]??attr[3]??attr[4]??''
   if(key==='style')style=richStyle(value,theme)
   else if(key==='dir'&&/^(?:ltr|rtl|auto)$/.test(value))dir=value
   else if(key==='lang'&&/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(value))lang=value
  }
  if(style)attrs+=' style="'+escape(style)+'"'
  if(dir)attrs+=' dir="'+dir+'"'
  if(lang)attrs+=' lang="'+lang+'"'
  stack.push(name);out+='<'+name+attrs+'>'
 }
 out+=richTextNode(value.slice(last))
 return out+stack.reverse().map(tag=>'</'+tag+'>').join('')
}
function color(value:unknown,theme:StructuredSlide['theme'],fallback='transparent'):string {
 if(typeof value!=='string')return fallback
 const resolved=value.startsWith('$')?theme.colors[value.slice(1)]:value
 return typeof resolved==='string'&&(/^(?:#[0-9a-f]{3,8}|[a-z]{1,24}|rgba?\([\d.,%\s]+\))$/i.test(resolved))?resolved:fallback
}
function fill(value:unknown,theme:StructuredSlide['theme']):string {
 if(!record(value))return 'transparent'
 if(value.type==='solid')return color(value.color,theme)
 if(value.type==='gradient'&&Array.isArray(value.stops)){
  const stops=value.stops.filter(record).map(stop=>color(stop.color,theme)+' '+(Number(stop.position)*100).toFixed(1)+'%')
  return 'linear-gradient('+((finite(value.angle)?value.angle:0)+90)+'deg,'+stops.join(',')+')'
 }
 if(value.type==='image'&&validLocalImageData(value.src))return 'url(&quot;'+escape(value.src)+'&quot;) center / cover no-repeat'
 return 'transparent'
}
function border(value:unknown,theme:StructuredSlide['theme']):string {
 if(!record(value)||value.style==='none')return 'none'
 const style=value.style==='dash'?'dashed':value.style==='dot'?'dotted':'solid',width=finite(value.width)?Math.max(0,Math.min(value.width,100)):1
 return width+'px '+style+' '+color(value.color,theme,'transparent')
}
function textAttributes(content:Record<string,unknown>,theme:StructuredSlide['theme']):string {
 const direction=content.direction??theme.direction,language=content.language??theme.language
 return (typeof direction==='string'&&/^(?:ltr|rtl)$/.test(direction)?' dir="'+direction+'"':'')+(typeof language==='string'&&/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(language)?' lang="'+language+'"':'')
}
function textStyle(content:Record<string,unknown>,theme:StructuredSlide['theme']):string {
 const name=typeof content.style==='string'?content.style.replace(/^\$/,''):undefined,style=name&&record(theme.textStyles[name])?theme.textStyles[name]:undefined
 const fontSize=finite(content.fontSize)?content.fontSize:finite(style?.fontSize)?style.fontSize:18
 const family=typeof content.fontFamily==='string'?content.fontFamily:style?.fontFamily
 const font=typeof family==='string'&&/^[\p{L}\p{N}_\s,\-]{1,100}$/u.test(family)?family:'MiSans, Arial, sans-serif'
 const direction=content.direction??theme.direction,align=Array.isArray(content.align)?content.align:[],horizontal=['left','center','right','justify'].includes(String(align[0]))?align[0]:direction==='rtl'?'right':'left',vertical=align[1]==='middle'?'center':align[1]==='bottom'?'flex-end':'flex-start'
 const lineHeight=finite(content.lineHeight)?Math.max(.1,Math.min(content.lineHeight,10)):content.textDirection==='vertical'?1.5:1
 const shadow=record(content.shadow)?content.shadow:undefined,offset=shadow&&Array.isArray(shadow.offset)?shadow.offset:[],dx=finite(offset[0])?offset[0]:0,dy=finite(offset[1])?offset[1]:0,blur=shadow&&finite(shadow.blur)?Math.max(0,shadow.blur):0
 const shadowStyle=shadow?';text-shadow:'+color(shadow.color,theme,'transparent')+' '+dx+'px '+dy+'px '+blur+'px':''
 return 'display:flex;flex-direction:column;justify-content:'+vertical+';height:100%;box-sizing:border-box;overflow:visible;white-space:'+(content.wrap===false?'nowrap':'normal')+';overflow-wrap:anywhere;text-align:'+horizontal+';color:'+color(content.color??theme.colors.text,theme,'#000000')+';background:'+color(content.backgroundColor,theme)+';font-family:'+font+';font-size:'+Math.max(1,Math.min(fontSize,1000))+'px;line-height:'+lineHeight+';margin-top:'+(5*(lineHeight-1))+'px;font-weight:'+(content.bold?'700':'400')+';font-style:'+(['italic','oblique'].includes(String(content.fontStyle))?content.fontStyle:'normal')+';text-decoration:'+(content.underline?'underline ':'')+(content.strike?'line-through':'')+';writing-mode:'+(content.textDirection==='vertical'?'vertical-rl':'horizontal-tb')+shadowStyle
}
function tableBorder(value:unknown,theme:StructuredSlide['theme']):string {
 if(!record(value)||value.style==='none'||!finite(value.width)||value.width<=0)return 'none'
 return border(value,theme)
}
function tableCellBorders(item:SlideTableCell,style:Record<string,unknown>,outer:unknown,columns:number,rows:number,theme:StructuredSlide['theme']):string {
 const {cell,row,column,rowSpan,colSpan}=item
 const all=(value:unknown)=>[value,value,value,value]
 let sides:unknown[]
 if(cell.border)sides=all(cell.border)
 else if(row===0&&style.headerBorder)sides=all(style.headerBorder)
 else if(style.bodyBorder||style.bodyBorderV){const horizontal=style.bodyBorder,vertical=style.bodyBorderV??horizontal;sides=[horizontal,vertical,horizontal,vertical]}
 else sides=[undefined,undefined,undefined,undefined]
 if(!cell.border){
  const frame=style.border??outer
  if(frame){if(row===0)sides[0]=frame;if(column+colSpan>=columns)sides[1]=frame;if(row+rowSpan>=rows)sides[2]=frame;if(column===0)sides[3]=frame}
  if(row===0&&style.borderTop)sides[0]=style.borderTop
  if(column+colSpan>=columns&&style.borderRight)sides[1]=style.borderRight
  if(row+rowSpan>=rows&&style.borderBottom)sides[2]=style.borderBottom
  if(column===0&&style.borderLeft)sides[3]=style.borderLeft
 }
 if(record(cell.borders))for(const [index,key] of ['top','right','bottom','left'].entries())if(cell.borders[key])sides[index]=cell.borders[key]
 return ['border-top','border-inline-end','border-bottom','border-inline-start'].map((name,index)=>name+':'+tableBorder(sides[index],theme)).join(';')
}
function table(element:StructuredSlideElement,theme:StructuredSlide['theme']):string {
 const style=record(element.style)?element.style:{},{rows:layout,columnCount,widths,heights}=slideTableLayout(element)
 const columns='<colgroup>'+widths.map(width=>'<col style="width:'+(Number(width)*element.bounds[2])+'px">').join('')+'</colgroup>'
 const direction=style.direction??theme.direction,language=style.language??theme.language
 const attributes=(typeof direction==='string'&&/^(?:ltr|rtl)$/.test(direction)?' dir="'+direction+'"':'')+(typeof language==='string'&&/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(language)?' lang="'+language+'"':'')
 return '<table'+attributes+' style="width:100%;height:100%;border-collapse:collapse;table-layout:fixed">'+columns+layout.map((cells,row)=>{
  const height=heights[row],rowStyle=finite(height)?' style="height:'+(height<=1?height*100+'%':height+'px')+'"':''
  return '<tr'+rowStyle+'>'+cells.map(item=>{
   const {cell,rowSpan,colSpan}=item,content=record(cell.content)?cell.content:{text:''},name=typeof content.style==='string'?content.style.replace(/^\$/,''):undefined,textTheme=name&&record(theme.textStyles[name])?theme.textStyles[name]:undefined
   const requested=Array.isArray(content.align)?content.align:[],align=[requested[0]??style.align??(direction==='rtl'?'right':'center'),requested[1]??style.anchor??'middle']
   const resolved={...content,align,color:content.color??style.bodyColor??'#333333',fontFamily:content.fontFamily??textTheme?.fontFamily??style.fontFamily,fontSize:content.fontSize??textTheme?.fontSize??style.fontSize??16,lineHeight:content.lineHeight??style.lineHeight,direction:content.direction??direction,language:content.language??language}
   const bodyFills=Array.isArray(style.bodyFill)?style.bodyFill:[],bodyColor=row>0&&bodyFills.length?bodyFills[(row-1)%bodyFills.length]:undefined
   const background=cell.fill?fill(cell.fill,theme):row===0&&style.headerFill?color(style.headerFill,theme):bodyColor?color(bodyColor,theme):fill(style.fill,theme)
   const span=(key:string,value:number)=>value>1?' '+key+'="'+value+'"':''
   return '<td data-cell-id="'+item.row+'_'+item.column+'"'+span('rowspan',rowSpan)+span('colspan',colSpan)+' style="padding:2px;background:'+background+';'+tableCellBorders(item,style,element.border,columnCount,layout.length,theme)+';overflow:hidden"><div'+textAttributes(resolved,theme)+' style="'+textStyle(resolved,theme)+'">'+richText(String(content.text??''),theme)+'</div></td>'
  }).join('')+'</tr>'
 }).join('')+'</table>'
}
const slideIcons:Readonly<Record<string,IconNode>>=lucideIcons
let fontAwesomeIcons:Map<string,IconDefinition>|undefined
function resolveFontAwesome(name:string):IconDefinition|undefined {
 if(!fontAwesomeIcons){
  fontAwesomeIcons=new Map()
  // Only the glyphs the demo can reference are bundled; an unknown name still falls back to initials.
  for(const definition of [faCar,faCircle,faPlane,faTrain,faGoogle]){
   const [,,aliases]=definition.icon
   for(const alias of [definition.iconName,...aliases])fontAwesomeIcons.set(definition.prefix+':'+alias,definition)
  }
 }
 return fontAwesomeIcons.get(name.includes(':')?name:'fab:'+name.trim().toLowerCase())
}
/** Resolve the same local Lucide/Font Awesome name families, then use the source's initials fallback. */
function icon(element:StructuredSlideElement,theme:StructuredSlide['theme']):string {
 const name=typeof element.iconName==='string'?element.iconName:'fas:circle',fillValue=record(element.fill)&&element.fill.type==='solid'?element.fill.color:'$primary',paint=color(fillValue,theme,'#000000')
 const shadow=record(element.shadow)?element.shadow:undefined,offset=shadow&&Array.isArray(shadow.offset)?shadow.offset:[],dx=finite(offset[0])?offset[0]:0,dy=finite(offset[1])?offset[1]:0,blur=shadow&&finite(shadow.blur)?Math.max(0,shadow.blur/2):0
 const filter=shadow?'filter:drop-shadow('+dx+'px '+dy+'px '+blur+'px '+color(shadow.color,theme,'transparent')+');':''
 const wrapper='width:100%;height:100%;box-sizing:border-box;'+filter
 const lucideName=name.includes(':')?'':name.split('-').map(part=>part?part[0].toUpperCase()+part.slice(1):'').join('')
 const node=Object.hasOwn(slideIcons,lucideName)?slideIcons[lucideName]:undefined
 if(node){
  const children=node.map(([tag,attrs])=>'<'+tag+Object.entries(attrs).filter(([,value])=>value!==undefined).map(([key,value])=>' '+key+'="'+escape(value)+'"').join('')+'/>').join('')
  return '<div title="'+escape(name)+'" style="'+wrapper+'display:flex;align-items:center;justify-content:center"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="'+escape(paint)+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;width:100%;height:100%" xmlns="http://www.w3.org/2000/svg">'+children+'</svg></div>'
 }
 const definition=resolveFontAwesome(name)
 if(definition){
  const [width,height,,,data]=definition.icon,paths=Array.isArray(data)?data:[data]
  return '<div title="'+escape(name)+'" style="'+wrapper+'"><svg aria-hidden="true" viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="none" style="display:block;width:100%;height:100%;overflow:visible" xmlns="http://www.w3.org/2000/svg"><g>'+paths.map(path=>'<path d="'+escape(path)+'" fill="'+escape(paint)+'"/>').join('')+'</g></svg></div>'
 }
 const width=element.bounds[2],height=element.bounds[3],short=(name.split(':').at(-1)??name).split('-').map(word=>word[0]??'').join('').slice(0,3).toUpperCase(),radius=Math.min(12,Math.min(width,height)/4),font=Math.max(8,.22*Math.min(width,height))
 return '<div title="'+escape(name)+'" style="'+wrapper+'display:flex;align-items:center;justify-content:center;overflow:hidden;border:2px solid '+paint+';border-radius:'+radius+'px;color:'+paint+'"><span style="font-size:'+font+'px;font-weight:700;letter-spacing:0">'+escape(short)+'</span></div>'
}
/** The stored crop is fractional relative to the source image, not pixels. */
function image(element:StructuredSlideElement,theme:StructuredSlide['theme']):string {
 if(!validLocalImageData(element.src))return '<div class="unsupported">图片原件不可用</div>'
 const crop=element.crop
 if(crop!==undefined&&(!record(crop)||['left','top','right','bottom'].some(key=>crop[key]!==undefined&&!finite(crop[key]))))return '<div class="unsupported">图片裁剪数据无效</div>'
 const values=record(crop)?crop:{},left=finite(values.left)?values.left:0,top=finite(values.top)?values.top:0
 const right=finite(values.right)?values.right:0,bottom=finite(values.bottom)?values.bottom:0
 const normalizedRight=1-left-right<.05?.95-left:right,normalizedBottom=1-top-bottom<.05?.95-top:bottom
 const [,,width,height]=element.bounds,innerWidth=width/Math.max(.05,1-left-normalizedRight),innerHeight=height/Math.max(.05,1-top-normalizedBottom),x=-left*innerWidth,y=-top*innerHeight
 const mode=record(element.fit)&&['contain','cover','fill'].includes(String(element.fit.mode))?String(element.fit.mode):undefined
 const src=escape(element.src),frameBorder=border(element.border,theme)
 if(element.shapeName==='ellipse'){
  const clip='slide-image-'+Array.from(element.elementId).map(char=>char.codePointAt(0)!.toString(16)).join('-')
  const shape='<ellipse cx="'+width/2+'" cy="'+height/2+'" rx="'+width/2+'" ry="'+height/2+'"/>'
  const stroke=record(element.border)&&element.border.style!=='none'?(finite(element.border.width)?element.border.width:1):0
  const line=stroke>0?'<ellipse cx="'+width/2+'" cy="'+height/2+'" rx="'+width/2+'" ry="'+height/2+'" fill="none" stroke="'+escape(color(element.border&&record(element.border)?element.border.color:undefined,theme,'transparent'))+'" stroke-width="'+stroke+'" vector-effect="non-scaling-stroke"'+(record(element.border)&&element.border.style==='dash'?' stroke-dasharray="5,5"':record(element.border)&&element.border.style==='dot'?' stroke-dasharray="2,2"':'')+'/>' : ''
  const fit=mode==='cover'?'xMidYMid slice':mode==='contain'?'xMidYMid meet':'none'
  return '<svg viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="none" style="display:block;width:100%;height:100%;overflow:visible" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="'+clip+'" clipPathUnits="userSpaceOnUse">'+shape+'</clipPath></defs><image href="'+src+'" x="'+x+'" y="'+y+'" width="'+innerWidth+'" height="'+innerHeight+'" preserveAspectRatio="'+fit+'" clip-path="url(#'+clip+')"/>'+line+'</svg>'
 }
 if(left||top||normalizedRight||normalizedBottom)return '<div style="position:relative;width:100%;height:100%;box-sizing:border-box;overflow:hidden;border:'+frameBorder+'"><img alt="" draggable="false" src="'+src+'" style="display:block;position:absolute;max-width:none;left:'+x+'px;top:'+y+'px;width:'+innerWidth+'px;height:'+innerHeight+'px;object-fit:'+(mode??'cover')+'"></div>'
 return '<img alt="" draggable="false" src="'+src+'" style="display:block;width:100%;height:100%;object-fit:'+(mode??'cover')+';border:'+frameBorder+';box-sizing:border-box">'
}
/** Preset geometry uses the recorded bounds and Office-style adjustment units. */
function shape(element:StructuredSlideElement,theme:StructuredSlide['theme']):string {
 const name=typeof element.shapeName==='string'?element.shapeName:'rect',width=element.bounds[2],height=element.bounds[3],short=Math.min(width,height),adjustments=Array.isArray(element.adjustments)?element.adjustments:[]
 const adjusted=(index:number,fallback:number,min:number,max:number)=>Math.min(max,Math.max(min,finite(adjustments[index])?adjustments[index]:fallback))
 const id='slide-shape-'+Array.from(element.elementId).map(char=>char.codePointAt(0)!.toString(16)).join('-')
 let geometry=''
 if(name==='rect')geometry='<rect width="'+width+'" height="'+height+'"/>'
 else if(name==='roundRect'){const radius=short*adjusted(0,16667,0,50000)/100000;geometry='<rect width="'+width+'" height="'+height+'" rx="'+radius+'" ry="'+radius+'"/>'}
 else if(name==='ellipse')geometry='<ellipse cx="'+width/2+'" cy="'+height/2+'" rx="'+width/2+'" ry="'+height/2+'"/>'
 else if(name==='diamond')geometry='<path d="M0 '+height/2+' L'+width/2+' 0 L'+width+' '+height/2+' L'+width/2+' '+height+' Z"/>'
 else if(name==='triangle'){const x=width*adjusted(0,50000,0,100000)/100000;geometry='<path d="M0 '+height+' L'+x+' 0 L'+width+' '+height+' Z"/>'}
 else if(name==='rtTriangle')geometry='<path d="M0 '+height+' L0 0 L'+width+' '+height+' Z"/>'
 else if(name==='parallelogram'){const x=short?short*adjusted(0,25000,0,100000*width/short)/100000:0;geometry='<path d="M0 '+height+' L'+x+' 0 L'+width+' 0 L'+(width-x)+' '+height+' Z"/>'}
 else if(name==='hexagon'){
  const x=short?short*adjusted(0,25000,0,50000*width/short)/100000:0,vertical=finite(adjustments[1])?adjustments[1]:115470,dy=height/2*vertical/100000*Math.sin(Math.PI/3),top=height/2-dy,bottom=height/2+dy
  geometry='<path d="M0 '+height/2+' L'+x+' '+top+' L'+(width-x)+' '+top+' L'+width+' '+height/2+' L'+(width-x)+' '+bottom+' L'+x+' '+bottom+' Z"/>'
 }else if(name==='rightArrow'||name==='leftArrow'){
  const a1=adjusted(0,50000,0,100000),a2=short?adjusted(1,50000,0,100000*width/short):0,head=short*a2/100000,half=height*a1/200000,top=height/2-half,bottom=height/2+half
  geometry=name==='rightArrow'?'<path d="M0 '+top+' L'+(width-head)+' '+top+' L'+(width-head)+' 0 L'+width+' '+height/2+' L'+(width-head)+' '+height+' L'+(width-head)+' '+bottom+' L0 '+bottom+' Z"/>':'<path d="M0 '+height/2+' L'+head+' 0 L'+head+' '+top+' L'+width+' '+top+' L'+width+' '+bottom+' L'+head+' '+bottom+' L'+head+' '+height+' Z"/>'
 }else if(name==='line'||name==='lineInv')geometry='<path d="M0 '+(name==='lineInv'?height:0)+' L'+width+' '+(name==='lineInv'?0:height)+'"/>'
 else return '<div class="unsupported">未支持的形状：'+escape(name)+'</div>'
 const isLine=name==='line'||name==='lineInv',defaultLine=name==='line',fillValue=record(element.fill)?element.fill:undefined
 let defs='',paint='none'
 if(!isLine&&fillValue?.type==='solid')paint=color(fillValue.color,theme)
 else if(!isLine&&fillValue?.type==='gradient'&&Array.isArray(fillValue.stops)){
  const angle=(finite(fillValue.angle)?fillValue.angle:0)*Math.PI/180,dx=50*Math.cos(angle),dy=50*Math.sin(angle)
  defs+='<linearGradient id="'+id+'-fill" x1="'+(50-dx)+'%" y1="'+(50-dy)+'%" x2="'+(50+dx)+'%" y2="'+(50+dy)+'%">'+fillValue.stops.filter(record).map(stop=>'<stop offset="'+(Number(stop.position)*100)+'%" stop-color="'+escape(color(stop.color,theme))+'"/>').join('')+'</linearGradient>'
  paint='url(#'+id+'-fill)'
 }else if(!isLine&&fillValue?.type==='image'&&validLocalImageData(fillValue.src)){
  const fit=record(fillValue.fit)?fillValue.fit.mode:undefined,mode=fit==='fill'?'none':fit==='contain'?'xMidYMid meet':'xMidYMid slice'
  defs+='<pattern id="'+id+'-fill" width="1" height="1" patternContentUnits="objectBoundingBox"><image href="'+escape(fillValue.src)+'" width="1" height="1" preserveAspectRatio="'+mode+'"/></pattern>'
  paint='url(#'+id+'-fill)'
 }
 const borderValue=record(element.border)&&element.border.style!=='none'?element.border:undefined,stroke=borderValue?color(borderValue.color,theme,'transparent'):defaultLine?'#333333':'none',strokeWidth=borderValue?(finite(borderValue.width)?Math.max(0,Math.min(borderValue.width,100)):1):defaultLine?2:0
 const arrows=Array.isArray(element.arrow)?element.arrow:[],size=1.8*Math.max(strokeWidth,2),marker=(position:'start'|'end')=>{
  const markerId=id+'-'+position
  defs+='<marker id="'+markerId+'" markerUnits="userSpaceOnUse" orient="'+(position==='start'?'auto-start-reverse':'auto')+'" markerWidth="'+3*size+'" markerHeight="'+3*size+'" refX="'+2*size+'" refY="'+1.5*size+'"><path d="M0 0 L10 5 L0 10 L0 8.5 L6.6 5 L0 1.5 Z" fill="'+escape(stroke)+'" transform="scale('+.3*size+')"/></marker>'
  return ' marker-'+position+'="url(#'+markerId+')"'
 }
 const markers=(arrows[0]==='arrow'?marker('start'):'')+(arrows[1]==='arrow'?marker('end'):'')
 const dash=borderValue?.style==='dash'?' stroke-dasharray="5,5"':borderValue?.style==='dot'?' stroke-dasharray="2,2"':''
 const open=geometry.replace('/>',' fill="'+escape(paint)+'" stroke="'+escape(stroke)+'" stroke-width="'+strokeWidth+'" vector-effect="non-scaling-stroke"'+dash+markers+'/>')
 const shadow=record(element.shadow)?element.shadow:undefined,offset=shadow&&Array.isArray(shadow.offset)?shadow.offset:[],dx=finite(offset[0])?offset[0]:0,dy=finite(offset[1])?offset[1]:0,blur=shadow&&finite(shadow.blur)?Math.max(0,shadow.blur/2):0,filter=shadow?'filter:drop-shadow('+dx+'px '+dy+'px '+blur+'px '+color(shadow.color,theme,'transparent')+');':''
 return '<svg title="'+escape(name)+'" viewBox="0 0 '+(defaultLine?Math.max(width,2):width)+' '+(defaultLine?Math.max(height,2):height)+'" preserveAspectRatio="none" style="display:block;width:100%;height:100%;overflow:visible;'+filter+'" xmlns="http://www.w3.org/2000/svg">'+(defs?'<defs>'+defs+'</defs>':'')+open+'</svg>'
}
function renderElement(element:StructuredSlideElement,theme:StructuredSlide['theme']):string {
 const [left,top,originalWidth,originalHeight]=element.bounds,isLine=element.elementType==='shape'&&element.shapeName==='line',width=isLine?Math.max(originalWidth,2):originalWidth,height=isLine?Math.max(originalHeight,2):originalHeight,rotation=finite(element.rotation)?element.rotation:0,opacity=finite(element.opacity)?element.opacity:1
 const flip=Array.isArray(element.flip)?element.flip:[],transform='rotate('+rotation+'deg) scaleX('+(flip[0]===true?-1:1)+') scaleY('+(flip[1]===true?-1:1)+')'
 const box='position:absolute;left:'+left+'px;top:'+top+'px;width:'+width+'px;height:'+height+'px;opacity:'+opacity+';transform:'+transform+';transform-origin:center;box-sizing:border-box;overflow:'+(element.elementType==='text'||element.elementType==='shape'||element.elementType==='image'&&element.shapeName==='ellipse'?'visible':'hidden')+';'
 let inner=''
 if(element.elementType==='text'&&record(element.content))inner='<div'+textAttributes(element.content,theme)+' style="'+textStyle(element.content,theme)+'">'+richText(String(element.content.text??''),theme)+'</div>'
 else if(element.elementType==='shape')inner=shape(element,theme)
 else if(element.elementType==='image')inner=image(element,theme)
 else if(element.elementType==='table')inner=table(element,theme)
 else if(element.elementType==='chart'){const chart=structuredChartSvg(element,(value,fallback)=>color(value,theme,fallback));inner='svg' in chart?chart.svg:'<div class="unsupported">'+escape(chart.error)+'</div>'}
 else if(element.elementType==='icon')inner=icon(element,theme)
 return '<div data-slide-element="'+escape(element.elementId)+'" data-element-type="'+element.elementType+'" style="'+box+'">'+inner+'</div>'
}

/** The returned document is still rendered only through the sandboxed slide iframe. */
export function structuredSlideHtml(value:StructuredSlide):string {
 const [width,height]=value.size,scale=Math.min(1280/width,720/height),left=(1280-width*scale)/2,top=(720-height*scale)/2
 return '<style>html,body{margin:0;width:1280px;height:720px;overflow:hidden;background:#fff}.slide{position:absolute;overflow:hidden;transform-origin:top left}.unsupported{display:flex;align-items:center;justify-content:center;width:100%;height:100%;box-sizing:border-box;border:1px dashed #aaa;color:#666;font:14px Arial,sans-serif}p{margin:0}</style><div class="slide" style="left:'+left+'px;top:'+top+'px;width:'+width+'px;height:'+height+'px;transform:scale('+scale+');background:'+fill(value.page.background,value.theme)+'">'+value.page.elements.map(element=>renderElement(element,value.theme)).join('')+'</div>'
}

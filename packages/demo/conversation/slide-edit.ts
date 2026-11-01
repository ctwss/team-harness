import {validSlidesOutput,type SlidesOutput} from './slides'
import {validStructuredSlide,type StructuredSlideElement} from './structured-slide'
import {canEditSlideChart} from './slide-chart-data'
import {canCropSlideImage} from './slide-crop-geometry'
import {cellFormattingPreservesContent,tableFormattingPreservesContent} from './slide-table-format'
import {slideTableTracks} from './slide-table-dimensions'

type Bounds=[number,number,number,number]
export type SlideEditCommand=
 |{kind:'bounds';pageId:string;elementId:string;before:Bounds;after:Bounds}
 |{kind:'text';pageId:string;elementId:string;before:string;after:string}
 |{kind:'text-style';pageId:string;elementId:string;before:Record<string,unknown>;after:Record<string,unknown>}
 |{kind:'paint';pageId:string;elementId:string;before:StructuredSlideElement;after:StructuredSlideElement}
 |{kind:'chart';pageId:string;elementId:string;before:StructuredSlideElement;after:StructuredSlideElement}
 |{kind:'image';operation:'crop'|'replace';pageId:string;elementId:string;before:StructuredSlideElement;after:StructuredSlideElement}
 |{kind:'table-style';pageId:string;elementId:string;before:StructuredSlideElement;after:StructuredSlideElement}
 |{kind:'table-dimensions';axis:'column'|'row';pageId:string;elementId:string;bounds:Bounds;before?:number[];after?:number[]}
 |{kind:'cell-style';pageId:string;elementId:string;row:number;column:number;before:Record<string,unknown>;after:Record<string,unknown>}
 |{kind:'cell';pageId:string;elementId:string;row:number;column:number;before:string;after:string}
 |{kind:'delete';pageId:string;elementId:string;before:StructuredSlideElement}
 |{kind:'reorder';pageId:string;elementId:string;before:string[];direction:'front'|'back'|'forward'|'backward'}
 |{kind:'insert';pageId:string;elementId:string;before:string[];index:number;element:StructuredSlideElement}
 |{kind:'order';pageId:string;elementId:string;before:string[];after:string[]}
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const bounds=(value:unknown):value is Bounds=>Array.isArray(value)&&value.length===4&&value.every(item=>typeof item==='number'&&Number.isFinite(item)&&Math.abs(item)<=100000)&&value[2]>=0&&value[3]>=0

/** Apply a bounded edit to one recorded local page, rejecting stale or different elements. */
export function applySlideEdit(output:SlidesOutput,command:SlideEditCommand):void{
 if(!validSlidesOutput(output)||output.mode!=='edit'||!record(command)||typeof command.pageId!=='string'||typeof command.elementId!=='string')throw new Error('幻灯片当前不可编辑')
 const page=output.pages.find(item=>item.id===command.pageId)
 if(!page?.structured||page.previewState!==undefined)throw new Error('幻灯片当前不可编辑')
 const slide=structuredClone(page.structured),items=slide.page.elements,index=items.findIndex(item=>item.elementId===command.elementId),element=items[index]
 if(command.kind==='insert'){
  if(element||!Number.isInteger(command.index)||command.index<0||command.index>items.length||!Array.isArray(command.before)||!same(items.map(item=>item.elementId),command.before)||!record(command.element)||command.element.elementId!==command.elementId)throw new Error('幻灯片元素已变化')
  items.splice(command.index,0,structuredClone(command.element))
  if(!validStructuredSlide(slide))throw new Error('无效的幻灯片操作')
  page.structured=slide;page.localEdited=true;return
 }
 if(!element)throw new Error('幻灯片元素已变化')
 if(command.kind==='bounds'){
  if(!bounds(command.before)||!bounds(command.after)||!same(element.bounds,command.before))throw new Error('幻灯片元素已变化')
  element.bounds=[...command.after]
 }else if(command.kind==='text'){
  if(element.elementType!=='text'||!record(element.content)||typeof command.before!=='string'||typeof command.after!=='string'||command.after.length>32000||element.content.text!==command.before)throw new Error('幻灯片文字已变化')
  element.content.text=command.after
 }else if(command.kind==='text-style'){
  const styleKeys=new Set(['fontSize','color','bold','fontStyle','underline','strike','align','lineHeight'])
  if(element.elementType!=='text'||!record(element.content)||!record(command.before)||!record(command.after)||!same(element.content,command.before)||[...new Set([...Object.keys(command.before),...Object.keys(command.after)])].some(key=>!styleKeys.has(key)&&!same(command.before[key],command.after[key])))throw new Error('幻灯片文字样式已变化')
  element.content=structuredClone(command.after)
 }else if(command.kind==='paint'){
  const styleKeys=new Set(element.elementType==='shape'?['fill','border']:element.elementType==='icon'?['fill']:[])
  if(!styleKeys.size||!record(command.before)||!record(command.after)||!same(element,command.before)||[...new Set([...Object.keys(command.before),...Object.keys(command.after)])].some(key=>!styleKeys.has(key)&&!same(command.before[key],command.after[key])))throw new Error('幻灯片元素样式已变化')
  items[index]=structuredClone(command.after)
 }else if(command.kind==='chart'){
  const chartKeys=new Set(['data','y','names','colors','seriesStyle','xAxis','yAxis','dataLabels','legend']),dataKeys=['data','y','names','colors','seriesStyle']
  if(element.elementType!=='chart'||!record(command.before)||!record(command.after)||!same(element,command.before)||[...new Set([...Object.keys(command.before),...Object.keys(command.after)])].some(key=>!chartKeys.has(key)&&!same(command.before[key],command.after[key]))||dataKeys.some(key=>!same(command.before[key],command.after[key]))&&!canEditSlideChart(command.after)||!same(command.before.names,command.after.names)&&command.after.names!==undefined&&(!Array.isArray(command.after.names)||command.after.names.length>16||!command.after.names.every(name=>typeof name==='string'&&name.length<=200)))throw new Error('幻灯片图表已变化')
  items[index]=structuredClone(command.after)
 }else if(command.kind==='image'){
  const imageKeys=new Set(command.operation==='crop'?['crop','bounds']:command.operation==='replace'?['src']:[])
  if(element.elementType!=='image'||!imageKeys.size||!record(command.before)||!record(command.after)||!same(element,command.before)||[...new Set([...Object.keys(command.before),...Object.keys(command.after)])].some(key=>!imageKeys.has(key)&&!same(command.before[key],command.after[key]))||command.operation==='crop'&&(!canCropSlideImage(element)||!canCropSlideImage(command.after)))throw new Error('幻灯片图片已变化')
  items[index]=structuredClone(command.after)
 }else if(command.kind==='table-style'){
  const styleKeys=new Set(['style','border','rows'])
  if(element.elementType!=='table'||!record(command.before)||!record(command.after)||!same(element,command.before)||[...new Set([...Object.keys(command.before),...Object.keys(command.after)])].some(key=>!styleKeys.has(key)&&!same(command.before[key],command.after[key]))||!tableFormattingPreservesContent(command.before.rows,command.after.rows))throw new Error('幻灯片表格样式已变化')
  items[index]=structuredClone(command.after)
 }else if(command.kind==='table-dimensions'){
  const key=command.axis==='column'?'columnWidths':command.axis==='row'?'rowHeights':undefined,tracks=key&&slideTableTracks(element,command.axis)
  if(element.elementType!=='table'||!key||!tracks||!bounds(command.bounds)||!same(element.bounds,command.bounds)||!same(element[key],command.before)||command.after!==undefined&&(!Array.isArray(command.after)||(command.axis==='column'?command.after.length!==tracks.length:command.after.length>100)||!command.after.every(value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=100000)))throw new Error('幻灯片表格尺寸已变化')
  if(command.after===undefined)delete element[key];else element[key]=[...command.after]
  if(!slideTableTracks(element,command.axis))throw new Error('幻灯片表格尺寸无效')
 }else if(command.kind==='cell-style'){
  if(element.elementType!=='table'||!Number.isInteger(command.row)||!Number.isInteger(command.column)||!Array.isArray(element.rows)||!Array.isArray(element.rows[command.row])||!record(element.rows[command.row][command.column])||!same(element.rows[command.row][command.column],command.before)||!cellFormattingPreservesContent(command.before,command.after))throw new Error('幻灯片单元格样式已变化')
  element.rows[command.row][command.column]=structuredClone(command.after)
 }else if(command.kind==='cell'){
  if(element.elementType!=='table'||!Number.isInteger(command.row)||!Number.isInteger(command.column)||!Array.isArray(element.rows)||!Array.isArray(element.rows[command.row])||!record(element.rows[command.row][command.column])||typeof command.before!=='string'||typeof command.after!=='string'||command.after.length>32000)throw new Error('幻灯片表格已变化')
  const cell=element.rows[command.row][command.column] as Record<string,unknown>,content=cell.content
  if(content!==undefined&&!record(content)||(record(content)?content.text??'':'')!==command.before)throw new Error('幻灯片表格已变化')
  cell.content={...(record(content)?content:{}),text:command.after}
 }else if(command.kind==='delete'){
  if(!same(element,command.before))throw new Error('幻灯片元素已变化')
  items.splice(index,1)
 }else if(command.kind==='reorder'){
  if(!Array.isArray(command.before)||!same(items.map(item=>item.elementId),command.before)||!['front','back','forward','backward'].includes(command.direction))throw new Error('幻灯片层级已变化')
  const destination=command.direction==='front'?items.length-1:command.direction==='back'?0:command.direction==='forward'?Math.min(items.length-1,index+1):Math.max(0,index-1)
  items.splice(index,1);items.splice(destination,0,element)
 }else if(command.kind==='order'){
  if(!Array.isArray(command.before)||!Array.isArray(command.after)||!same(items.map(item=>item.elementId),command.before)||command.after.length!==items.length||new Set(command.after).size!==items.length||command.after.some(id=>!items.some(item=>item.elementId===id)))throw new Error('幻灯片层级已变化')
  const arranged=command.after.map(id=>items.find(item=>item.elementId===id)!)
  items.splice(0,items.length,...arranged)
 }else throw new Error('无效的幻灯片操作')
 if(!validStructuredSlide(slide))throw new Error('无效的幻灯片操作')
 page.structured=slide;page.localEdited=true
}

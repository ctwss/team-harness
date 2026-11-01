import {validLocalImageData} from '../local-image'

/** Local, bounded projection of the recovered presentation/page schema. */
export interface StructuredSlide {
 size:[number,number]
 theme:{colors:Record<string,string>;textStyles:Record<string,{fontFamily?:string;fontSize?:number}>;direction?:'ltr'|'rtl';language?:string}
 page:{pageType:'cover'|'table_of_contents'|'chapter'|'content'|'final';background?:unknown;elements:StructuredSlideElement[]}
}
export interface StructuredSlideElement {
 elementId:string;elementType:'text'|'shape'|'image'|'icon'|'table'|'chart';bounds:[number,number,number,number];rotation?:number;opacity?:number
 [key:string]:unknown
}

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const finite=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value)&&Math.abs(value)<=100000
const boundedString=(value:unknown,max:number):value is string=>typeof value==='string'&&value.length<=max
function boundedTree(value:unknown,depth=0,budget={count:0}):boolean {
 if(++budget.count>6000||depth>12)return false
 if(value===null||value===undefined||typeof value==='boolean')return true
 if(typeof value==='number')return finite(value)
 if(typeof value==='string')return value.length<=200000
 if(Array.isArray(value))return value.length<=1000&&value.every(item=>boundedTree(item,depth+1,budget))
 return record(value)&&Object.keys(value).length<=100&&Object.values(value).every(item=>boundedTree(item,depth+1,budget))
}
function validFill(value:unknown):boolean {
 if(value===undefined)return true
 if(!record(value))return false
 if(value.type==='solid')return boundedString(value.color,100)
 if(value.type==='gradient')return (value.angle===undefined||finite(value.angle))&&Array.isArray(value.stops)&&value.stops.length>=2&&value.stops.length<=40&&value.stops.every(stop=>record(stop)&&finite(stop.position)&&stop.position>=0&&stop.position<=1&&boundedString(stop.color,100))
 return value.type==='image'&&validLocalImageData(value.src)&&(value.mask===undefined||validFill(value.mask))
}
export function validStructuredSlide(value:unknown):value is StructuredSlide {
 if(!record(value)||!boundedTree(value))return false
 try{if(JSON.stringify(value).length>400000)return false}catch{return false}
 const {size,theme,page}=value
 if(!Array.isArray(size)||size.length!==2||!size.every(item=>finite(item)&&item>0&&item<=10000)||!record(theme)||!record(theme.colors)||!record(theme.textStyles)||!Object.values(theme.colors).every(color=>boundedString(color,100))||!record(page)||!['cover','table_of_contents','chapter','content','final'].includes(String(page.pageType))||!validFill(page.background)||!Array.isArray(page.elements)||page.elements.length>200)return false
 const ids=new Set<string>()
 return page.elements.every(element=>{
  if(!record(element)||!boundedString(element.elementId,200)||!element.elementId||ids.has(element.elementId)||!['text','shape','image','icon','table','chart'].includes(String(element.elementType))||!Array.isArray(element.bounds)||element.bounds.length!==4||!element.bounds.every(finite)||element.bounds[2]<0||element.bounds[3]<0||element.rotation!==undefined&&!finite(element.rotation)||element.opacity!==undefined&&(!finite(element.opacity)||element.opacity<0||element.opacity>1))return false
  ids.add(element.elementId)
  if(element.elementType==='text')return record(element.content)&&boundedString(element.content.text,32000)
  if(element.elementType==='image')return validLocalImageData(element.src)
  if(element.elementType==='shape')return validFill(element.fill)
  if(element.elementType==='icon')return (element.iconName===undefined||boundedString(element.iconName,200))&&(element.fill===undefined||record(element.fill)&&element.fill.type==='solid'&&boundedString(element.fill.color,100))
  if(element.elementType==='table')return (element.columnWidths===undefined||Array.isArray(element.columnWidths)&&element.columnWidths.length<=100&&element.columnWidths.every(width=>finite(width)&&width>=0))&&(element.rowHeights===undefined||Array.isArray(element.rowHeights)&&element.rowHeights.length<=100&&element.rowHeights.every(height=>finite(height)&&height>=0))&&Array.isArray(element.rows)&&element.rows.length<=100&&element.rows.every(row=>Array.isArray(row)&&row.length<=100&&row.every(cell=>record(cell)&&(cell.content===undefined||record(cell.content)&&boundedString(cell.content.text,32000))&&validFill(cell.fill)))
  return true
 })
}

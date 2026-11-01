import type {StructuredSlideElement} from './structured-slide'
export interface SlideTableCell {cell:Record<string,unknown>;row:number;column:number;index:number;rowSpan:number;colSpan:number}
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const span=(value:unknown)=>Number.isInteger(value)&&Number(value)>1?Math.min(Number(value),100):1

/** One shared logical layout for rendered and interactive table cells. */
export function slideTableLayout(element:StructuredSlideElement){
 const source=Array.isArray(element.rows)?element.rows:[],occupied:number[]=[],rows:SlideTableCell[][]=[]
 for(const [rowIndex,row] of source.entries()){
  let column=0;const cells:SlideTableCell[]=[]
  for(const [index,raw] of (Array.isArray(row)?row:[]).entries()){
   if(!record(raw))continue
   while((occupied[column]??0)>0)column++
   const rowSpan=span(raw.rowSpan),colSpan=span(raw.colSpan);cells.push({cell:raw,row:rowIndex,column,index,rowSpan,colSpan})
   for(let offset=0;offset<colSpan;offset++)occupied[column+offset]=Math.max(occupied[column+offset]??0,rowSpan)
   column+=colSpan
  }
  for(let index=0;index<occupied.length;index++)occupied[index]=Math.max(0,occupied[index]-1)
  rows.push(cells)
 }
 const recorded=Array.isArray(element.columnWidths)?element.columnWidths:[],columnCount=recorded.length||Math.max(0,...rows.flat().map(item=>item.column+item.colSpan)),widths=recorded.length?recorded:Array.from({length:columnCount},()=>1/Math.max(columnCount,1)),recordedHeights=Array.isArray(element.rowHeights)?element.rowHeights:[],heights=rows.map((_,index)=>recordedHeights[index]??recordedHeights.at(-1)??1/Math.max(rows.length,1))
 return {rows,columnCount,widths,heights}
}

/** Convert logical cells to element coordinates for the local selection overlay. */
export function slideTableCellBoxes(element:StructuredSlideElement){
 const layout=slideTableLayout(element),[x,y,width,height]=element.bounds,widths=layout.widths.map(value=>Number(value)*width),heights=layout.heights.map(value=>Number(value)<=1?Number(value)*height:Number(value))
 if(widths.some(value=>!Number.isFinite(value)||value<0)||heights.some(value=>!Number.isFinite(value)||value<0))return []
 return layout.rows.flat().flatMap(item=>{
  const cellWidth=widths.slice(item.column,item.column+item.colSpan).reduce((sum,value)=>sum+value,0),cellHeight=heights.slice(item.row,item.row+item.rowSpan).reduce((sum,value)=>sum+value,0)
  if(cellWidth<=0||cellHeight<=0)return []
  return [{...item,bounds:[x+widths.slice(0,item.column).reduce((sum,value)=>sum+value,0),y+heights.slice(0,item.row).reduce((sum,value)=>sum+value,0),cellWidth,cellHeight] as [number,number,number,number]}]
 })
}

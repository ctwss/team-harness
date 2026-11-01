import type {StructuredSlideElement} from './structured-slide'

/** Resolve the source's table column and row lengths in slide coordinates. */
export function slideTableTracks(element:StructuredSlideElement,axis:'column'|'row'):number[]|undefined {
 if(element.elementType!=='table'||!Array.isArray(element.rows))return
 const rows=element.rows,size=axis==='column'?element.bounds[2]:element.bounds[3];if(!Number.isFinite(size)||size<=0)return
 if(axis==='column'){
  const widths=element.columnWidths
  if(Array.isArray(widths)&&widths.length>1&&widths.every(value=>typeof value==='number'&&Number.isFinite(value)&&value>=0))return widths.map(value=>value*size)
  if(widths!==undefined||!rows.length||!Array.isArray(rows[0])||!rows.every(row=>Array.isArray(row)&&row.length>1&&row.length===rows[0].length&&row.every(cell=>{if(!cell||typeof cell!=='object'||Array.isArray(cell))return false;const {rowSpan,colSpan}=cell as Record<string,unknown>;return (rowSpan===undefined||rowSpan===1)&&(colSpan===undefined||colSpan===1)})))return
  return Array.from({length:rows[0].length},()=>size/rows[0].length)
 }
 if(rows.length<2)return
 const heights=Array.isArray(element.rowHeights)?element.rowHeights:[],fallback=heights.at(-1)??1/rows.length
 if(typeof fallback!=='number'||!Number.isFinite(fallback)||fallback<0)return
 const tracks=rows.map((_,index)=>heights[index]??fallback)
 if(!tracks.every(value=>typeof value==='number'&&Number.isFinite(value)&&value>=0))return
 return tracks.map(value=>value<=1?value*size:value)
}

/** Adjacent tracks retain their combined size and each keeps at least 12 slide pixels. */
export function resizeSlideTableTracks(lengths:number[],index:number,delta:number):number[]|undefined {
 const first=lengths[index],second=lengths[index+1]
 if(!Number.isInteger(index)||!Number.isFinite(delta)||first===undefined||second===undefined||first+second<24)return
 const amount=Math.min(Math.max(delta,12-first),second-12),next=[...lengths]
 next[index]=first+amount;next[index+1]=second-amount;return next
}

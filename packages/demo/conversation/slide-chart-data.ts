import type {StructuredSlideElement} from './structured-slide'
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const scalar=(value:unknown)=>value===null||typeof value==='string'||typeof value==='number'&&Number.isFinite(value)

/** Only bounded recorded chart data can enter the local editing flow. */
export function canEditSlideChart(element:StructuredSlideElement):boolean {
 return element.elementType==='chart'&&['bar','line','area','scatter','pie'].includes(String(element.type))&&typeof element.x==='string'&&!!element.x&&element.x.length<=200&&Array.isArray(element.y)&&element.y.length>0&&element.y.length<=16&&element.y.every(key=>typeof key==='string'&&key.length>0&&key.length<=200)&&new Set([element.x,...element.y]).size===element.y.length+1&&Array.isArray(element.data)&&element.data.length<=256&&element.data.every(row=>record(row)&&Object.values(row).every(scalar))
}

export interface CanvasSettings {wheelZoom:boolean;rightDragPan:boolean}
export type CanvasInputDevice='guess'|'mouse'|'trackpad'
type StoragePort=Pick<Storage,'getItem'|'setItem'>
const key='team-harness.demo.canvas-settings.v1'
const defaults:CanvasSettings={wheelZoom:true,rightDragPan:true}

export function loadCanvasSettings(storage?:StoragePort):CanvasSettings{
 try{const value=storage?.getItem(key);if(!value)return {...defaults};const saved:unknown=JSON.parse(value);if(!saved||typeof saved!=='object')return {...defaults};const item=saved as Partial<CanvasSettings>;return {wheelZoom:typeof item.wheelZoom==='boolean'?item.wheelZoom:defaults.wheelZoom,rightDragPan:typeof item.rightDragPan==='boolean'?item.rightDragPan:defaults.rightDragPan}}catch{return {...defaults}}
}
export function saveCanvasSettings(storage:StoragePort|undefined,settings:CanvasSettings):boolean{try{if(!storage)return false;storage.setItem(key,JSON.stringify(settings));return true}catch{return false}}
export function canvasInputDevice(previous:CanvasInputDevice,dx:number,dy:number):CanvasInputDevice{if(previous==='guess'){if(dx!==0)return 'trackpad';if(dy!==0)return 'mouse'}else if(dx!==0&&dy!==0)return 'trackpad';return previous}
export function canvasWheelFactor(dx:number,dy:number,deltaMode:number):number{const trackpad=deltaMode===0&&(Math.abs(dx)>0&&Math.abs(dy)/Math.abs(dx)<4||Math.abs(dy)<50);return trackpad?Math.exp(Math.max(-2,Math.min(2,-dy*.01))):dy>0?1/1.2:1.2}

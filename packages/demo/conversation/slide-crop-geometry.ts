import type {StructuredSlideElement} from './structured-slide'
import {validLocalImageData} from '../local-image'
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)

export type CropBounds=[number,number,number,number]
export type CropHandle='nw'|'n'|'ne'|'e'|'se'|'s'|'sw'|'w'
export interface CropRect {x:number;y:number;width:number;height:number}
export interface CropInsets {left:number;top:number;right:number;bottom:number}
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(value,max))
const west=(h:CropHandle)=>h.includes('w'),east=(h:CropHandle)=>h.includes('e'),north=(h:CropHandle)=>h.includes('n'),south=(h:CropHandle)=>h.includes('s')

/** Mirrors the recovered crop conversion between frame bounds and absolute image rectangle. */
export function normalizeSlideCrop(value:Partial<CropInsets>):CropInsets {
 const left=value.left??0,top=value.top??0,right=value.right??0,bottom=value.bottom??0
 return {left,top,right:1-left-right<.05?.95-left:right,bottom:1-top-bottom<.05?.95-top:bottom}
}
export function slideCropImageRect(bounds:CropBounds,value:Partial<CropInsets>):CropRect {
 const [x,y,w,h]=bounds,crop=normalizeSlideCrop(value),width=w/Math.max(.05,1-crop.left-crop.right),height=h/Math.max(.05,1-crop.top-crop.bottom)
 return {x:x-crop.left*width,y:y-crop.top*height,width,height}
}
export function slideCropFromRects(bounds:CropBounds,image:CropRect):CropInsets {
 const [x,y,w,h]=bounds
 return normalizeSlideCrop({left:(x-image.x)/image.width,top:(y-image.y)/image.height,right:(image.x+image.width-x-w)/image.width,bottom:(image.y+image.height-y-h)/image.height})
}
export function resizeSlideCropFrame(bounds:CropBounds,image:CropRect,handle:CropHandle,dx:number,dy:number):CropBounds {
 const [x,y,w,h]=bounds,right=x+w,bottom=y+h
 const left=west(handle)?clamp(x+dx,image.x,right-1):x,top=north(handle)?clamp(y+dy,image.y,bottom-1):y
 const end=east(handle)?clamp(right+dx,x+1,image.x+image.width):right,lower=south(handle)?clamp(bottom+dy,y+1,image.y+image.height):bottom
 return [left,top,end-left,lower-top]
}
export function resizeSlideCropImage(frame:CropBounds,image:CropRect,handle:CropHandle,dx:number,dy:number):CropRect {
 const [x,y,w,h]=frame,right=image.x+image.width,bottom=image.y+image.height
 const left=west(handle)?Math.min(image.x+dx,Math.min(x,right-w)):image.x,top=north(handle)?Math.min(image.y+dy,Math.min(y,bottom-h)):image.y
 const end=east(handle)?Math.max(right+dx,x+w):right,lower=south(handle)?Math.max(bottom+dy,y+h):bottom,width=Math.max(w,end-left),height=Math.max(h,lower-top)
 return {x:clamp(left,x+w-width,x),y:clamp(top,y+h-height,y),width,height}
}

/** Crop only local, non-rotated images whose recorded frame lies inside the source image. */
export function canCropSlideImage(element:StructuredSlideElement):boolean {
 if(element.elementType!=='image'||!!element.rotation||!validLocalImageData(element.src)||element.bounds[2]<1||element.bounds[3]<1)return false
 const crop=element.crop;if(crop===undefined)return true
 if(!record(crop))return false
 const values=['left','top','right','bottom'].map(key=>crop[key]===undefined?0:crop[key])
 return values.every(value=>typeof value==='number'&&Number.isFinite(value)&&value>=-1e-8&&value<=.95+1e-8)&&(values[0] as number)+(values[2] as number)<=.95+1e-8&&(values[1] as number)+(values[3] as number)<=.95+1e-8
}

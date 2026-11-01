import {validLocalImageData} from '../local-image'
import {validStructuredSlide,type StructuredSlide} from './structured-slide'

/** Recorded slide data for a local preview; no remote renderer or HTML execution. */
export interface SlidePage {id:string;title:string;description?:string;content?:string;image?:string;html?:string;structured?:StructuredSlide;previewState?:'generating'|'unavailable';localEdited?:true}
export interface SlidesOutput {kind:'slides';mode:'outline'|'edit';title:string;pages:SlidePage[];currentId?:string}
export type SlideImageState={source:string;status:'loaded'|'error'}
export function slideHasContent(page?:SlidePage):boolean{return !!page&&(!!page.content||!!page.image||page.html!==undefined||page.structured!==undefined)}
export function validSlidesOutput(output:SlidesOutput):boolean {
 const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
 if(!output||typeof output!=='object'||Object.keys(output).some(key=>!['kind','mode','title','pages','currentId'].includes(key))||output.kind!=='slides'||!['outline','edit'].includes(output.mode)||!bounded(output.title,500)||!Array.isArray(output.pages)||output.pages.length>100)return false
 const ids=new Set<string>()
 if(!output.pages.every(page=>{
  if(!page||typeof page!=='object'||Object.keys(page).some(key=>!['id','title','description','content','image','html','structured','previewState','localEdited'].includes(key))||!bounded(page.id,200)||!page.id||ids.has(page.id)||!bounded(page.title,500)||page.description!==undefined&&!bounded(page.description,4000)||page.content!==undefined&&!bounded(page.content,32000)||page.html!==undefined&&!bounded(page.html,200000)||page.structured!==undefined&&!validStructuredSlide(page.structured)||page.image!==undefined&&!validLocalImageData(page.image)||page.previewState!==undefined&&!['generating','unavailable'].includes(page.previewState)||page.localEdited!==undefined&&(page.localEdited!==true||page.structured===undefined))return false
  ids.add(page.id);return true
 }))return false
 return output.currentId===undefined||output.mode==='edit'&&bounded(output.currentId,200)&&ids.has(output.currentId)
}

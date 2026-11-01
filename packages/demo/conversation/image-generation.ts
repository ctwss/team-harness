import {validateReadyAttachments,type ChatAttachment} from '../attachments'
import {text} from '../i18n'
import {validRecordedImageText,type RecordedImageText} from './image-text'

export interface RecordedImageCanvasShape {x:number;y:number;width:number;height:number}
export interface SimulatedImageReferenceUpload {id:string;file:ChatAttachment}
export interface SimulatedImageRequest {prompt:string;model:string;referenceIds:string[];referenceUploads?:SimulatedImageReferenceUpload[];simulated:true}
export interface ImageGenerationEvent {
 id:string;type:'image-generation';model?:string
 images:{id:string;status:'running'|'succeeded'|'failed'|'stopped';file?:ChatAttachment;canvasShape?:RecordedImageCanvasShape;canvasPhase?:'generating';request?:SimulatedImageRequest;ocr?:RecordedImageText}[]
}
export interface ImageGenerationCommand {id:string;prompt:string;model:string;referenceIds:string[];referenceUploads?:SimulatedImageReferenceUpload[];canvasShape:RecordedImageCanvasShape}
function validReferenceUploads(value:unknown,referenceIds:string[],event:ImageGenerationEvent):value is SimulatedImageReferenceUpload[]{
 if(!Array.isArray(value)||value.length>5)return false
 const ids=new Set<string>()
 for(const upload of value){
  if(!upload||typeof upload!=='object'||Object.keys(upload).some(key=>!['id','file'].includes(key))||typeof upload.id!=='string'||!upload.id||upload.id.length>200||ids.has(upload.id)||!referenceIds.includes(upload.id)||event.images.some(image=>image.id===upload.id)||!upload.file)return false
  try{validateReadyAttachments([upload.file])}catch{return false}
  if(!upload.file.type.startsWith('image/'))return false
  ids.add(upload.id)
 }
 return true
}
export function validCanvasShape(value:unknown):value is RecordedImageCanvasShape {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const shape=value as Record<string,unknown>,keys=Object.keys(shape)
 return keys.length===4&&keys.every(key=>['x','y','width','height'].includes(key))&&['x','y','width','height'].every(key=>typeof shape[key]==='number'&&Number.isFinite(shape[key])&&Math.abs(shape[key] as number)<=100000)&&Number(shape.width)>=1&&Number(shape.width)<=10000&&Number(shape.height)>=1&&Number(shape.height)<=10000
}
export function validImageGeneration(event:ImageGenerationEvent):boolean {
 if(event.model!==undefined&&(typeof event.model!=='string'||!event.model.trim()||event.model.length>200)||!Array.isArray(event.images)||event.images.length>100)return false
 const ids=new Set<string>(),files=new Set<string>()
 for(const image of event.images){
  if(!image||typeof image.id!=='string'||!image.id||image.id.length>200||ids.has(image.id)||!['running','succeeded','failed','stopped'].includes(image.status)||image.file!==undefined&&image.status!=='succeeded'||image.canvasShape!==undefined&&!validCanvasShape(image.canvasShape)||image.canvasPhase!==undefined&&(image.canvasPhase!=='generating'||image.status!=='running'||!image.canvasShape))return false
  if(image.ocr!==undefined&&(image.status!=='succeeded'||!image.file||!validRecordedImageText(image.ocr)))return false
  if(image.request!==undefined){const request=image.request;if(!request||typeof request!=='object'||Object.keys(request).some(key=>!['prompt','model','referenceIds','referenceUploads','simulated'].includes(key))||request.simulated!==true||image.status!=='failed'||!image.canvasShape||typeof request.prompt!=='string'||!request.prompt.trim()||request.prompt.length>2000||typeof request.model!=='string'||!request.model.trim()||request.model.length>200||!Array.isArray(request.referenceIds)||request.referenceIds.length>5||new Set(request.referenceIds).size!==request.referenceIds.length||request.referenceUploads!==undefined&&!validReferenceUploads(request.referenceUploads,request.referenceIds,event)||request.referenceIds.some(id=>typeof id!=='string'||id===image.id||!event.images.some(other=>other.id===id)&&!request.referenceUploads?.some(upload=>upload.id===id)))return false}
  ids.add(image.id)
  if(image.file){try{validateReadyAttachments([image.file])}catch{return false}if(!image.file.type.startsWith('image/')||files.has(image.file.id))return false;files.add(image.file.id)}
 }
 return true
}
/** Record an explicit local simulation without claiming an image or contacting a provider. */
export function applyImageGenerationCommand(event:ImageGenerationEvent,command:ImageGenerationCommand):void {
 if(!command||typeof command!=='object'||Object.keys(command).some(key=>!['id','prompt','model','referenceIds','referenceUploads','canvasShape'].includes(key))||event.images.length>=50||event.images.some(image=>image.id===command.id)||!Array.isArray(command.referenceIds)||command.referenceUploads!==undefined&&!validReferenceUploads(command.referenceUploads,command.referenceIds,event)||command.referenceIds.some(id=>!event.images.some(image=>image.id===id&&image.status==='succeeded'&&!!image.file)&&!command.referenceUploads?.some(upload=>upload.id===id))||!validCanvasShape(command.canvasShape))throw new Error('无效的本地图片生成请求')
 const next:ImageGenerationEvent={...event,images:[...event.images,{id:command.id,status:'failed',canvasShape:{...command.canvasShape},request:{prompt:command.prompt,model:command.model,referenceIds:[...command.referenceIds],...(command.referenceUploads?.length?{referenceUploads:structuredClone(command.referenceUploads)}:{}),simulated:true}}]}
 if(!validImageGeneration(next))throw new Error('无效的本地图片生成请求')
 event.images=next.images
}
export function imageGenerationCounts(event:ImageGenerationEvent){return {total:event.images.length,completed:event.images.filter(image=>image.status==='succeeded').length,running:event.images.filter(image=>image.status==='running').length,failed:event.images.filter(image=>image.status==='failed').length,stopped:event.images.filter(image=>image.status==='stopped').length}}

/** The conversation card shows recent results and one current generation; the workspace keeps every item. */
export function imageGenerationCard(event:ImageGenerationEvent){
 const counts=imageGenerationCounts(event),current=event.images.find(image=>image.status==='running')
 const finished=event.images.filter(image=>image.status==='succeeded')
 const visible=finished.slice(-(current?2:3))
 if(current)visible.push(current)
 if(!visible.length&&event.images.length)visible.push(event.images[event.images.length-1])
 return {counts,visible,hidden:current?0:Math.max(0,event.images.length-visible.length)}
}
export function generatedImageLabel(image:ImageGenerationEvent['images'][number]):string {
 return image.request?.simulated?text('imageCanvasSimulationResult'):image.status==='running'?text('imageGenerationPending'):image.status==='failed'?text('mediaGenerationFailed'):image.status==='stopped'?text('mediaGenerationStopped'):image.file?.name??text('imageGenerationMissing')
}
export function imageGenerationSummary(event:ImageGenerationEvent):string {
 const counts=imageGenerationCounts(event)
 return [text('imageGenerationProgress').replace('{completed}',String(counts.completed)).replace('{total}',String(counts.total)),...(counts.running?[text('imageGenerationPending')]:[]),...(counts.failed?[text('imageGenerationFailed').replace('{count}',String(counts.failed))]:[]),...(counts.stopped?[text('imageGenerationStopped').replace('{count}',String(counts.stopped))]:[])].join(' · ')
}

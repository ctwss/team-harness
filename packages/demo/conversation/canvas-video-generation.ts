import {validateReadyAttachments,type ChatAttachment} from '../attachments'
import {validCanvasShape,type ImageGenerationEvent,type RecordedImageCanvasShape} from './image-generation'
import type {MediaGenerationEvent} from './media-generation'

export interface CanvasVideoModel {id:string;label:string;resolutions:{value:string;label?:string;durations:number[]}[];aspectRatios:('16:9'|'9:16')[];maxReferences:number}
const range=(start:number,end:number)=>Array.from({length:end-start+1},(_,index)=>start+index)
/** Values and constraints are from the recovered input; they do not represent provider access. */
export const canvasVideoModels:CanvasVideoModel[]=[
 {id:'dreamina-seedance-2-0-260128',label:'Seedance 2.0',resolutions:[{value:'720p',durations:range(4,15)},{value:'1080p',durations:range(4,15)}],aspectRatios:['16:9','9:16'],maxReferences:9},
 {id:'seedance-2-5',label:'Seedance 2.5',resolutions:[{value:'720p',durations:range(4,30)}],aspectRatios:['16:9','9:16'],maxReferences:30},
 {id:'minimax-h3',label:'MiniMax H3',resolutions:[{value:'768p',label:'720p',durations:range(5,15)},{value:'1080p',durations:range(5,15)}],aspectRatios:['16:9','9:16'],maxReferences:9},
 {id:'veo-3.1-generate-preview',label:'Google Veo 3.1 Standard',resolutions:[{value:'720p',durations:[4,6,8]},{value:'1080p',durations:[8]}],aspectRatios:['16:9','9:16'],maxReferences:1},
]
export interface CanvasVideoRequest {prompt:string;model:string;resolution:string;aspectRatio:'16:9'|'9:16';durationSeconds:number;referenceIds:string[];referenceUploads?:{id:string;file:ChatAttachment}[];simulated:true}
export interface CanvasVideoCommand extends Omit<CanvasVideoRequest,'simulated'> {id:string;canvasShape:RecordedImageCanvasShape}
function validFields(value:CanvasVideoRequest):boolean {
 const model=canvasVideoModels.find(item=>item.id===value.model),resolution=model?.resolutions.find(item=>item.value===value.resolution)
 if(!model||!resolution||!model.aspectRatios.includes(value.aspectRatio)||!resolution.durations.includes(value.durationSeconds)||typeof value.prompt!=='string'||!value.prompt.trim()||value.prompt.length>2000||!Array.isArray(value.referenceIds)||value.referenceIds.length>model.maxReferences||new Set(value.referenceIds).size!==value.referenceIds.length||value.referenceIds.some(id=>typeof id!=='string'||!id||id.length>200))return false
 if(value.referenceUploads!==undefined){if(!Array.isArray(value.referenceUploads)||value.referenceUploads.length>model.maxReferences)return false;const seen=new Set<string>();for(const item of value.referenceUploads){if(!item||typeof item!=='object'||Object.keys(item).some(key=>!['id','file'].includes(key))||!value.referenceIds.includes(item.id)||seen.has(item.id)||!item.file)return false;try{validateReadyAttachments([item.file])}catch{return false}if(!item.file.type.startsWith('image/'))return false;seen.add(item.id)}}
 return true
}
export function validCanvasVideoRequest(value:CanvasVideoRequest):boolean{return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>['prompt','model','resolution','aspectRatio','durationSeconds','referenceIds','referenceUploads','simulated'].includes(key))&&value.simulated===true&&validFields(value)}
/** Produces a clearly failed local simulation; it never sends or fabricates a media file. */
export function createCanvasVideoSimulation(source:ImageGenerationEvent,command:CanvasVideoCommand):MediaGenerationEvent {
 if(!command||typeof command!=='object'||Object.keys(command).some(key=>!['id','prompt','model','resolution','aspectRatio','durationSeconds','referenceIds','referenceUploads','canvasShape'].includes(key))||typeof command.id!=='string'||!command.id.trim()||command.id.length>200||!Array.isArray(command.referenceIds)||command.referenceUploads!==undefined&&!Array.isArray(command.referenceUploads)||!validCanvasShape(command.canvasShape))throw new Error('无效的本地视频生成请求')
 const request:CanvasVideoRequest={prompt:command.prompt,model:command.model,resolution:command.resolution,aspectRatio:command.aspectRatio,durationSeconds:command.durationSeconds,referenceIds:[...command.referenceIds],...(command.referenceUploads?.length?{referenceUploads:structuredClone(command.referenceUploads)}:{}),simulated:true}
 if(!validCanvasVideoRequest(request)||request.referenceIds.some(id=>!source.images.some(image=>image.id===id&&image.status==='succeeded'&&!!image.file)&&!request.referenceUploads?.some(upload=>upload.id===id))||request.referenceUploads?.some(upload=>source.images.some(image=>image.id===upload.id)))throw new Error('无效的本地视频生成请求')
 return {id:command.id,type:'media-generation',generationId:command.id,mediaType:'video',status:'failed',model:canvasVideoModels.find(item=>item.id===command.model)?.label,canvas:{imageEventId:source.id,shape:{...command.canvasShape}},request}
}

import {validateReadyAttachments,type ChatAttachment} from '../attachments'
import {text,type Word} from '../i18n'
import {validCanvasShape,type RecordedImageCanvasShape} from './image-generation'
import {validCanvasVideoRequest,type CanvasVideoRequest} from './canvas-video-generation'

/** One saved generation, never a live provider connection or a URL with credentials. */
export interface MediaGenerationEvent {
 id:string;type:'media-generation';generationId:string;mediaType:'video'|'speech'|'music'|'sound';status:'running'|'succeeded'|'failed'|'stopped'|'unknown'|'truncated';model?:string;file?:ChatAttachment
 canvas?:{imageEventId:string;shape:RecordedImageCanvasShape;phase?:'generating'}
 request?:CanvasVideoRequest
}
export function validMediaGeneration(event:MediaGenerationEvent):boolean {
 const bounded=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 if(!bounded(event.generationId,200)||!['video','speech','music','sound'].includes(event.mediaType)||!['running','succeeded','failed','stopped','unknown','truncated'].includes(event.status)||event.model!==undefined&&!bounded(event.model,200)||event.file!==undefined&&event.status!=='succeeded')return false
 if(event.canvas!==undefined){const canvas=event.canvas;if(!canvas||typeof canvas!=='object'||Array.isArray(canvas)||Object.keys(canvas).some(key=>!['imageEventId','shape','phase'].includes(key))||event.mediaType!=='video'||!bounded(canvas.imageEventId,200)||!validCanvasShape(canvas.shape)||canvas.phase!==undefined&&(canvas.phase!=='generating'||event.status!=='running'))return false}
 if(event.request!==undefined&&(event.mediaType!=='video'||event.status!=='failed'||!event.canvas||!!event.file||!validCanvasVideoRequest(event.request)))return false
 if(event.file){
  try{validateReadyAttachments([event.file])}catch{return false}
  if(!event.file.type.startsWith(event.mediaType==='video'?'video/':'audio/'))return false
 }
 return true
}
const mediaTitles:Record<MediaGenerationEvent['mediaType'],Word>={video:'mediaGeneratingVideo',speech:'mediaGeneratingSpeech',music:'mediaGeneratingMusic',sound:'mediaGeneratingSound'}
export function mediaGenerationTitle(event:MediaGenerationEvent):string {
 if(event.status==='succeeded'&&event.file)return event.file.name
 const title=text(mediaTitles[event.mediaType])
 return event.mediaType==='video'&&event.model?title+' · '+event.model:title
}
export function mediaGenerationStatus(event:MediaGenerationEvent):string {
 return event.request?.simulated?text('imageCanvasVideoSimulationResult'):text(event.status==='running'?'mediaGenerationRunning':event.status==='succeeded'?'mediaGenerationSucceeded':event.status==='failed'?'mediaGenerationFailed':event.status==='stopped'?'mediaGenerationStopped':event.status==='truncated'?'mediaGenerationTruncated':'mediaGenerationUnknown')
}

import {text} from '../i18n'
import type {IconName} from '../icons'
import type {ProjectFileSaveState} from './project-files'

export interface FileActionOption {id:'open'|'publish'|'quote'|'save'|'download'|'share';label:string;icon:IconName;disabled?:boolean}
/** One menu policy for the Markdown and HTML cards; callbacks remain client-owned. */
export function fileActionOptions({openWorkspace=false,publishWebsite=false,quote=false,share=false,saveState='none',saving=false,download}:{openWorkspace?:boolean;publishWebsite?:boolean;quote?:boolean;share?:boolean;saveState?:ProjectFileSaveState;saving?:boolean;download?:'original'|'reconstructed'}):FileActionOption[]{
 return [
  ...(openWorkspace?[{id:'open' as const,label:text('htmlOpenWorkspace'),icon:'browser' as const}]:[]),
  ...(publishWebsite?[{id:'publish' as const,label:text('htmlPublishWebsite'),icon:'globe' as const}]:[]),
  ...(quote?[{id:'quote' as const,label:text('referenceFile'),icon:'mark' as const}]:[]),
  ...(saveState!=='none'?[{id:'save' as const,label:text(saveState==='saved'?'projectFileAlreadySaved':saveState==='unavailable'?'projectFileUnavailable':'projectFileSave'),icon:'folder' as const,disabled:saveState!=='available'||saving}]:[]),
  ...(download?[{id:'download' as const,label:text(download==='original'?'download':'attachmentReconstructedDownload'),icon:'download' as const}]:[]),
  ...(share?[{id:'share' as const,label:text('fileShareAction'),icon:'share' as const}]:[]),
 ]
}

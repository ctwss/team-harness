import {useEffect,useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import type {DocumentRange} from '../../../../../packages/demo/artifacts/content'
import type {FileAnnotationMark,HtmlAnnotationAvailability} from '../../../../../packages/demo/conversation/file-annotation'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {htmlPreviewDocument} from '../../../../../packages/demo/conversation/html-preview'
import {text as t} from '../../../../../packages/demo/i18n'
import {CodePreview} from '../artifacts/CodePreview'

export function HtmlPreview({file,referenceSource,annotating,marks,onAnnotate,onMark,onSelection,onAnnotationAvailability}:{file:ChatAttachment;referenceSource?:{range:DocumentRange;request:number};annotating?:boolean;marks?:FileAnnotationMark[];onAnnotate?:(line:number,trigger:HTMLElement)=>void;onMark?:(id:string,trigger:HTMLElement)=>void;onSelection?:(range:DocumentRange,request:string)=>void;onAnnotationAvailability?:(value:HtmlAnnotationAvailability|undefined)=>void}){
 const raw=localFile(file),[source,setSource]=useState<{text:string;complete:boolean}|null>(),[mode,setMode]=useState<'preview'|'source'>('preview')
 useEffect(()=>{let current=true;setMode('preview');setSource(undefined);const fallback=()=>file.excerpt===undefined?null:{text:file.excerpt,complete:file.reconstructedText===true};if(!raw){setSource(fallback());return}raw.text().then(text=>{if(current)setSource({text,complete:true})},()=>{if(current)setSource(fallback())});return()=>{current=false}},[file.id,file.excerpt,file.reconstructedText,raw])
 useEffect(()=>{if(referenceSource)setMode('source')},[referenceSource])
 useEffect(()=>{onAnnotationAvailability?.({file:{...file},available:mode==='source'&&!!file.excerpt&&!!source&&source.text.startsWith(file.excerpt)});return()=>onAnnotationAvailability?.(undefined)},[file,mode,source,onAnnotationAvailability])
 return <section className="th-html-reader" data-testid="html-preview"><div className="th-html-toolbar"><button type="button" aria-pressed={mode==='preview'} data-html-preview onClick={()=>setMode('preview')}>{t('htmlPreview')}</button><button type="button" aria-pressed={mode==='source'} data-html-source onClick={()=>setMode('source')}>{t('htmlSource')}</button>{source&&!source.complete&&<span>{t('htmlExcerpt')}</span>}</div>{!source?<p>{t(source===undefined?'htmlLoading':'htmlUnavailable')}</p>:mode==='preview'?<iframe title={file.name} sandbox="" srcDoc={htmlPreviewDocument(source.text)} data-html-frame/>:<div className="th-html-source"><CodePreview content={source.text} source={referenceSource} annotating={annotating} annotatableLength={file.excerpt?.length} marks={marks} onAnnotate={onAnnotate} onMark={onMark} onSelection={onSelection}/></div>}</section>
}

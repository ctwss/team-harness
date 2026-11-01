import {useEffect,useLayoutEffect,useRef} from 'react'
import type {DocumentRange} from '../../../../../packages/demo/artifacts/content'
import type {FileAnnotationMark} from '../../../../../packages/demo/conversation/file-annotation'
import {bindCodeSelection} from '../../../../../packages/demo/browser/code-selection'
import {text as t} from '../../../../../packages/demo/i18n'
import css from './Content.module.css'
import '../../../../../packages/demo/visual/file-annotation.css'
export function CodePreview({content,source,annotating,annotatableLength,marks=[],onAnnotate,onMark,onSelection}:{content:string;source?:{range:DocumentRange;request:number};annotating?:boolean;annotatableLength?:number;marks?:FileAnnotationMark[];onAnnotate?:(line:number,trigger:HTMLElement)=>void;onMark?:(id:string,trigger:HTMLElement)=>void;onSelection?:(range:DocumentRange,request:string)=>void}){
 const root=useRef<HTMLPreElement>(null),selection=useRef(onSelection),selectable=!!onSelection
 useLayoutEffect(()=>{selection.current=onSelection},[onSelection])
 useEffect(()=>{if(root.current&&selectable)return bindCodeSelection(root.current,content,annotatableLength??content.length,(range,request)=>selection.current?.(range,request))},[content,annotatableLength,selectable])
 useLayoutEffect(()=>{root.current?.querySelector('[data-selected=true]')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})},[source])
 let offset=0;const lines=content.split('\n')
 return <pre ref={root} className={css.code} data-testid="code-preview" tabIndex={selectable?0:undefined}>{lines.map((line,index)=>{const start=offset,hasBreak=index<lines.length-1;offset+=line.length+(hasBreak?1:0);const lineMarks=annotating?marks.filter(mark=>mark.range.start>=start&&mark.range.start<offset):[];return <code key={start} data-selected={source&&start<=source.range.start&&offset>source.range.start||undefined}><span>{annotating&&onAnnotate&&line.trim()&&(annotatableLength===undefined||start+line.length<=annotatableLength)?<button className="th-code-annotation-line" type="button" data-annotation-line={index+1} aria-label={t('fileAnnotateLine').replace('{line}',String(index+1))} onClick={event=>onAnnotate(index+1,event.currentTarget)}>{index+1}</button>:index+1}{lineMarks.map(mark=><button className="th-code-annotation-mark" type="button" data-annotation-mark={mark.id} key={mark.id} aria-label={t('fileAnnotateMark').replace('{number}',String(mark.number))} onClick={event=>onMark?.(mark.id,event.currentTarget)}>{mark.number}</button>)}</span><span data-code-text data-code-start={start}>{line}{hasBreak?'\n':''}</span></code>})}</pre>
}

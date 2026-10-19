import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Button,MarkdownText} from '@deepseek-ai/dsh-client-ui-primitives'
import {documentBlocks,type DocumentRange} from '../../../../../packages/demo/artifacts/content'
import {selectedDocumentRange} from '../../../../../packages/demo/browser/document-selection'
import {text as t} from '../../../../../packages/demo/i18n'
import {markdownLabels} from '../../ui/markdown-labels'
import css from './Content.module.css'
export function DocumentPreview({content,onReference,source}:{content:string;onReference?:(range:DocumentRange,request?:string)=>void;source?:{range:DocumentRange;request:number}}){
 const root=useRef<HTMLDivElement>(null),[selection,setSelection]=useState<DocumentRange>(),[invalid,setInvalid]=useState(false),[active,setActive]=useState<number>()
 useLayoutEffect(()=>{if(!source)return;const target=Array.from(root.current?.querySelectorAll<HTMLElement>('[data-document-start]')??[]).find(node=>Number(node.dataset.documentStart)<=source.range.start&&Number(node.dataset.documentEnd)>source.range.start);target?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})},[source])
 useEffect(()=>{
  const node=root.current;if(!node||!onReference)return
  const capture=(event:Event)=>{if((event.target as Element).closest('button'))return;const picked=selectedDocumentRange(node,content);setSelection(picked);const selected=document.getSelection();setInvalid(!picked&&!!selected&&!selected.isCollapsed&&node.contains(selected.anchorNode))}
  node.addEventListener('mouseup',capture);node.addEventListener('keyup',capture)
  return ()=>{node.removeEventListener('mouseup',capture);node.removeEventListener('keyup',capture)}
 },[content,onReference])
 return <div ref={root} className={css.document} data-testid="document-preview">
 {selection&&onReference&&<div className={css.selectionTools} role="toolbar" aria-label={t('selectionReference')}><Button onMouseDown={e=>e.preventDefault()} onClick={()=>onReference(selection)}>{t('selectionReference')}</Button><Button onMouseDown={e=>e.preventDefault()} onClick={()=>onReference(selection,'')}>{t('requestChange')}</Button></div>}
 {invalid&&<p role="status">{t('selectionHint')}</p>}
 {documentBlocks(content).map(block=><section key={block.range.start} tabIndex={onReference?0:undefined} onFocus={()=>setActive(block.range.start)} data-active={active===block.range.start||undefined} data-document-start={block.range.start} data-document-end={block.range.end} data-selected={source&&block.range.start<=source.range.start&&block.range.end>source.range.start||undefined}>
 <MarkdownText text={block.text} labels={markdownLabels}/>{onReference&&<div className={css.quote}><Button aria-label={t('quoteParagraph')} onClick={()=>onReference({start:block.range.start,end:Math.min(block.range.end,block.range.start+600)})}>{t('quoteParagraph')}</Button><Button onClick={()=>onReference({start:block.range.start,end:Math.min(block.range.end,block.range.start+600)},'')}>{t('requestChange')}</Button></div>}
 </section>)}</div>
}

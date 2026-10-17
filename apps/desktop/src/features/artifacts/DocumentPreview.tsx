import {useLayoutEffect,useRef} from 'react'
import {Button,MarkdownText} from '@deepseek-ai/dsh-client-ui-primitives'
import {documentBlocks,type DocumentRange} from '../../../../../packages/demo/artifacts/content'
import {text as t} from '../../../../../packages/demo/i18n'
import {markdownLabels} from '../../ui/markdown-labels'
import css from './Content.module.css'
export function DocumentPreview({content,onReference,source}:{content:string;onReference?:(range:DocumentRange)=>void;source?:{range:DocumentRange;request:number}}){
 const root=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{if(!source)return;const target=Array.from(root.current?.querySelectorAll<HTMLElement>('[data-document-start]')??[]).find(node=>Number(node.dataset.documentStart)<=source.range.start&&Number(node.dataset.documentEnd)>source.range.start);target?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})},[source])
 return <div ref={root} className={css.document} data-testid="document-preview">{documentBlocks(content).map(block=><section key={block.range.start} data-document-start={block.range.start} data-document-end={block.range.end} data-selected={source&&block.range.start<=source.range.start&&block.range.end>source.range.start||undefined}>
 <MarkdownText text={block.text} labels={markdownLabels}/>{onReference&&<Button className={css.quote} aria-label={t('quoteParagraph')} onClick={()=>onReference({start:block.range.start,end:Math.min(block.range.end,block.range.start+600)})}>{t('quoteParagraph')}</Button>}
 </section>)}</div>
}

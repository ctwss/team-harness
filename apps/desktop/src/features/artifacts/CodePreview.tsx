import {useLayoutEffect,useRef} from 'react'
import type {DocumentRange} from '../../../../../packages/demo/artifacts/content'
import css from './Content.module.css'
export function CodePreview({content,source}:{content:string;source?:{range:DocumentRange;request:number}}){
 const root=useRef<HTMLPreElement>(null)
 useLayoutEffect(()=>{root.current?.querySelector('[data-selected=true]')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})},[source])
 let offset=0
 return <pre ref={root} className={css.code} data-testid="code-preview">{content.split('\n').map((line,index)=>{const start=offset;offset+=line.length+1;return <code key={start} data-selected={source&&start<=source.range.start&&offset>source.range.start||undefined}><span>{index+1}</span>{line||' '}{'\n'}</code>})}</pre>
}

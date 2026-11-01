import {useState} from 'react'
import {text as t} from '../../../../../packages/demo/i18n'
import {diffRows,lineRange,artifactText,type artifactComparison} from '../../../../../packages/demo/artifacts/content'
import type {Artifact} from '../../../../../packages/demo/model'
import css from './Content.module.css'
export function ContentDiff({comparison,onReference}:{comparison:NonNullable<ReturnType<typeof artifactComparison>>;onReference?:(artifact:Artifact,line:number)=>void}){
 const [all,setAll]=useState(false),[wrapPreference,setWrap]=useState<boolean>(),[active,setActive]=useState(-1)
 const wrap=wrapPreference??(comparison.summaryOnly||!comparison.current.development)
 return <section className={css.diff} data-testid="content-diff"><h2>{comparison.summaryOnly?'交付说明差异':t('contentChanges')} · v{comparison.previous.version} → v{comparison.current.version}</h2>
 {comparison.summaryOnly&&<p>仅比较已记录的交付说明，并非原应用源码或完整功能差异。</p>}
 <div className={css.diffTools}><label><input type="checkbox" checked={all} onChange={event=>setAll(event.target.checked)}/>{t('allChanges')}</label><label><input type="checkbox" checked={wrap} onChange={event=>setWrap(event.target.checked)}/>{t('wrapLines')}</label></div>
 {comparison.truncated&&<p role="status">{t('diffLimit')}</p>}{!comparison.lines.some(line=>line.kind!=='same')&&<p>{t('noContentChanges')}</p>}
 <div className={css.diffLines} data-wrap={wrap}>{diffRows(comparison.lines,all).map(row=>{
 if(row.kind==='gap')return <button className={css.diffGap} key={'gap:'+row.index} onClick={()=>setAll(true)}>{t('unchangedLines')} · {row.count}</button>
 const {line,index}=row,artifact=line.kind==='remove'?comparison.previous:comparison.current,number=line.kind==='remove'?line.before:line.after
 return <div role="group" tabIndex={0} onFocus={()=>setActive(index)} key={index} data-kind={line.kind} data-active={active===index}><span>{line.before??''}</span><span>{line.after??''}</span><span aria-label={line.kind==='add'?'+':line.kind==='remove'?'-':undefined}>{line.kind==='add'?'+':line.kind==='remove'?'−':' '}</span><code>{line.text||' '}</code>{!comparison.summaryOnly&&onReference&&number&&lineRange(artifactText(artifact),number)&&<button aria-label={t('referenceLine')+' · v'+artifact.version+' · '+number} onClick={()=>onReference(artifact,number)}>{t('referenceLine')}</button>}</div>
 })}</div></section>
}

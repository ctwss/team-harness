import {useState} from 'react'
import type {WorkTraceItem} from '../../../../../packages/demo/model'
import type {WorkTraceState} from '../../../../../packages/demo/conversation/work-trace'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {SlideSurface} from './SlideSurface'
import {slideHasContent} from '../../../../../packages/demo/conversation/slides'

export function SlidesCard({item,state,scope,onOpen,onInspect}:{item:Extract<WorkTraceItem,{type:'tool'}>;state:WorkTraceState;scope?:string;onOpen:()=>void;onInspect?:()=>void}){
 const [expanded,setExpanded]=useState(true),output=item.output
 if(output?.kind!=='slides')return null
 const progress=item.status==='running'&&(state==='running'||state==='waiting'),status=item.status==='failed'||item.status==='running'&&state==='failed'?'slidesFailed':item.status==='running'&&!progress?'slidesStopped':progress?(state==='waiting'?'slidesWaiting':'slidesRunning'):undefined
 const open=expanded||progress,page=output.pages.find(page=>page.id===output.currentId)??output.pages[0],index=page?output.pages.indexOf(page):-1
 if(output.mode==='outline')return <section className="th-slides-outline" data-testid="slides-outline" data-step-item-id={item.id}><header><Icon name="artifacts" size={16}/><strong>{output.title||t('slidesOutline')}</strong><small>{status?t(status):t('slidesPages').replace('{count}',String(output.pages.length))}</small>{output.pages.length>3&&!progress&&<button type="button" data-slides-toggle aria-label={t(open?'childShowLess':'childShowMore')} aria-expanded={open} onClick={()=>{onInspect?.();setExpanded(!open)}}><Icon name={open?'down':'chevron'} size={14}/></button>}</header>{open&&(output.pages.length?<ol>{output.pages.map(page=><li key={page.id}><div><strong>{page.title}</strong>{page.description&&<p>{page.description}</p>}</div></li>)}</ol>:<p>{t('slidesEmpty')}</p>)}<small className="th-slides-mock">{t('slidesMock')}</small></section>
 return <section className="th-slides-card" data-testid="slides-edit-card" data-step-item-id={item.id}><button type="button" data-slides-open disabled={!page} onClick={()=>{onInspect?.();onOpen()}}><header><Icon name="artifacts" size={16}/><strong>{page?.title||output.title||t('slidesEditing')}</strong><small>{page?t('slidesPosition').replace('{current}',String(index+1)).replace('{total}',String(output.pages.length)):t('slidesEmpty')}</small></header><SlideSurface key={(scope??'')+':'+item.id+':'+(page?.id??'')} page={status&&!progress?undefined:page} mode="thumb" placeholder={status&&(!slideHasContent(page)||!progress)?t(status):undefined}/></button><small className="th-slides-mock">{t('slidesMock')}</small></section>
}

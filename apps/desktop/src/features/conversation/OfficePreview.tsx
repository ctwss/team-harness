import {useCallback,useEffect,useRef,useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import type {OfficeComments,OfficeCommentState,OfficePresentationCommand,OfficePresentationState,OfficePreviewData} from '../../../../../packages/demo/browser/office-state'
import {text as t} from '../../../../../packages/demo/i18n'
import {OfficePresentation} from './OfficePresenter'

function OfficeDocument({data,selected}:{data:OfficePreviewData;selected:number}){
 if(data.kind==='word')return data.blocks.length?<>{data.blocks.map((block,index)=>block.kind==='paragraph'?<p key={index}>{block.text||'\u00a0'}</p>:<table key={index}><tbody>{block.rows.map((row,r)=><tr key={r}>{row.map((cell,c)=><td key={c}>{cell}</td>)}</tr>)}</tbody></table>)}</>:<p>{t('officeEmpty')}</p>
 if(data.kind==='spreadsheet')return <table><tbody>{data.sheets[selected]?.rows.map((row,index)=><tr key={index}><th scope="row">{row.number}</th>{row.cells.map((cell,c)=><td key={c}>{cell}</td>)}</tr>)}</tbody></table>
 return <article>{data.slides[selected]?.text||t('officeEmpty')}</article>
}
function OfficeCommentsPanel({comments}:{comments:OfficeComments}){
 return <aside className="th-office-comments" aria-label={t('officeComments')} data-testid="office-comments">{comments.error?<p role="alert">{t('officeCommentsError')}</p>:<><strong>{t('officeCommentsCount').replace('{count}',String(comments.count??comments.items.length))}</strong>{comments.items.map(comment=><article key={comment.id}><header><b>{comment.author||t('officeCommentAnonymous')}</b>{comment.date&&<time>{comment.date}</time>}</header><p>{comment.text}</p></article>)}{comments.limited&&<small>{t('officeCommentsLimited')}</small>}</>}</aside>
}
export function OfficePreview({file,showComments,onComments,onPresentation,presentationCommand,onPresentationHandled}:{file:ChatAttachment;showComments?:boolean;onComments?:(state:OfficeCommentState|undefined)=>void;onPresentation?:(state:OfficePresentationState|undefined)=>void;presentationCommand?:OfficePresentationCommand;onPresentationHandled?:()=>void}){
 const raw=localFile(file),[source,setSource]=useState<{file:File;data?:OfficePreviewData;failed?:boolean}>(),[selected,setSelected]=useState(0),[presenting,setPresenting]=useState<OfficePresentationCommand['mode']>(),tabs=useRef<(HTMLButtonElement|null)[]>([])
 const current=source?.file===raw?source:undefined,data=current?.data
 useEffect(()=>{let active=true;const abort=new AbortController();setSource(raw?{file:raw}:undefined);setSelected(0);setPresenting(undefined);onComments?.(undefined);onPresentation?.(undefined);if(raw)void import('../../../../../packages/demo/browser/office-preview').then(module=>active?module.readLocalOffice(raw,abort.signal):undefined).then(data=>{if(active&&data){setSource({file:raw,data});if(data.kind==='word'&&data.comments)onComments?.({file:raw,comments:data.comments});if(data.kind==='presentation'&&data.slides.length)onPresentation?.({file:raw})}}).catch(()=>{if(active)setSource({file:raw,failed:true})});return()=>{active=false;abort.abort()}},[raw,onComments,onPresentation])
 useEffect(()=>{if(raw&&presentationCommand?.file===raw&&data?.kind==='presentation'&&data.slides.length){if(presentationCommand.start==='beginning')setSelected(0);setPresenting(presentationCommand.mode);onPresentationHandled?.()}},[raw,data,presentationCommand,onPresentationHandled])
 const closePresentation=useCallback(()=>setPresenting(undefined),[])
 const names=data?.kind==='spreadsheet'?data.sheets.map(sheet=>sheet.name):data?.kind==='presentation'?data.slides.map(slide=>slide.name):[]
 function move(event:React.KeyboardEvent<HTMLButtonElement>,index:number){const next=event.key==='ArrowRight'?(index+1)%names.length:event.key==='ArrowLeft'?(index+names.length-1)%names.length:event.key==='Home'?0:event.key==='End'?names.length-1:undefined;if(next===undefined)return;event.preventDefault();setSelected(next);tabs.current[next]?.focus()}
 return <section className="th-office-preview" data-testid="attachment-reader-body" data-office-preview={data?.kind}>
  {!raw?<p>{t('mediaUnavailable')}</p>:current?.failed?<p role="alert">{t('officeInvalid')}</p>:!data?<p role="status">{t('officeLoading')}</p>:<>
   {names.length>0&&<div className="th-office-tabs" role="tablist" aria-label={t(data.kind==='spreadsheet'?'officeSheets':'officeSlides')}>{names.map((name,index)=><button key={index} ref={node=>{tabs.current[index]=node}} type="button" role="tab" aria-selected={selected===index} tabIndex={selected===index?0:-1} onKeyDown={event=>move(event,index)} onClick={()=>setSelected(index)}>{name}</button>)}</div>}
   <div className="th-office-reading"><div className="th-office-content" data-office-content><OfficeDocument data={data} selected={selected}/></div>{showComments&&data.kind==='word'&&data.comments&&<OfficeCommentsPanel comments={data.comments}/>}</div><small>{t('officeLocal')}{data.limited?' '+t('officeLimited'):''}</small>{presenting&&data.kind==='presentation'&&<OfficePresentation slides={data.slides} current={selected} mode={presenting} onSelect={setSelected} onClose={closePresentation}/>}
  </>}
 </section>
}

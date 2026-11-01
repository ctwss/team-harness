import {useEffect,useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {copyMemorySnapshot,type MemorySnapshot,type MemoryUpdateEvent} from '../../../../../packages/demo/conversation/memory-update'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

type View='updates'|'memory'|'edits'|'unsaved'|'delete'|null
export function MemoryUpdate({event}:{event:MemoryUpdateEvent}){
 const [view,setView]=useState<View>(null),[snapshot,setSnapshot]=useState<MemorySnapshot|undefined>(()=>event.snapshot&&copyMemorySnapshot(event.snapshot))
 const [draft,setDraft]=useState<string[]>([]),[instruction,setInstruction]=useState(''),[deleteId,setDeleteId]=useState(''),[leaveTo,setLeaveTo]=useState<'memory'|'updates'>('memory')
 const count=(event.created?.length??0)+(event.updated?.length??0)+(event.deleted?.length??0)
 const dirty=view==='edits'&&snapshot?.kind==='summary'&&JSON.stringify(draft)!==JSON.stringify(snapshot.edits)
 useEffect(()=>{if(!view)return;const frame=requestAnimationFrame(()=>document.querySelector<HTMLElement>('.th-memory-dialog[role=dialog] button:not(:disabled),.th-memory-dialog[role=dialog] input:not(:disabled)')?.focus({preventScroll:true}));return()=>cancelAnimationFrame(frame)},[view])
 function close(to?:'memory'|'updates'){
  if(view==='unsaved'){setView('edits');return}
  if(view==='delete'){setView('memory');return}
  if(view==='edits'){const target=to??'updates';if(dirty){setLeaveTo(target);setView('unsaved')}else setView(target);return}
  setView(view==='memory'?'updates':null)
 }
 function leave(save:boolean){if(save&&snapshot?.kind==='summary')setSnapshot({...snapshot,edits:[...draft]});setView(leaveTo)}
 function startEdits(){if(snapshot?.kind!=='summary')return;setDraft([...snapshot.edits]);setView('edits')}
 function addInstruction(){const value=instruction.trim();if(!value||value.length>4000||snapshot?.kind!=='summary'||snapshot.edits.length>=100)return;setSnapshot({...snapshot,edits:[...snapshot.edits,value]});setInstruction('')}
 function removeItem(){if(snapshot?.kind==='list')setSnapshot({...snapshot,items:snapshot.items.filter(item=>item.id!==deleteId)});setDeleteId('');setView('memory')}
 const title=view==='updates'?t('memoryUpdates'):view==='edits'?t('memoryManageEdits'):view==='unsaved'?t('memoryUnsaved'):view==='delete'?t('memoryDeleteConfirm'):t('memorySnapshotTitle')
 return <><div className="th-memory-update" data-testid="memory-update" data-memory-id={event.id}><button type="button" className="th-memory-trigger" onClick={()=>setView('updates')}><Icon name="sparkles" size={16}/><span>{t('memoryUpdated')}</span>{!event.brief&&<small>{t('memoryChanges').replace('{count}',String(count))}</small>}<Icon name="chevron" size={15}/></button><small className="th-memory-origin">{t('memoryLocal')}</small></div>
  <Modal open={view!==null} title={title} onClose={()=>close()} headless backdropBlur={false} className="th-memory-dialog"><h2>{title}</h2><small className="th-memory-mock">{t('memoryMock')}</small>
   {view==='updates'&&<><p className="th-memory-date">{new Date(event.timestamp).toLocaleString()}</p><button type="button" className="th-memory-link" data-memory-view disabled={!snapshot} onClick={()=>setView('memory')}>{snapshot?t('memoryView'):t('memoryNoSnapshot')}</button>{event.brief?<p className="th-memory-brief">{event.brief}</p>:<div className="th-memory-changes">{([['memoryAdded',event.created??[]],['memoryChanged',event.updated??[]],['memoryDeleted',event.deleted??[]]] as const).map(([label,entries])=>entries.length>0&&<section key={label}><h3>{t(label)}</h3>{entries.map(entry=><div key={entry.id} data-memory-change={label}><span aria-hidden="true">{label==='memoryAdded'?'＋':label==='memoryChanged'?'↻':'−'}</span><p>{label==='memoryDeleted'?<del>{entry.previous??entry.content}</del>:<>{entry.content}{entry.previous&&<del>{entry.previous}</del>}</>}</p></div>)}</section>)}{count===0&&<p>{t('memoryEmpty')}</p>}</div>}</>}
   {view==='memory'&&snapshot?.kind==='summary'&&<><div className="th-memory-summary">{snapshot.summary||t('memoryNoItems')}</div><div className="th-memory-input"><label>{t('memoryEdit')}<input data-memory-instruction maxLength={4000} value={instruction} placeholder={t('memoryEditPlaceholder')} onChange={e=>setInstruction(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();addInstruction()}}}/></label><button type="button" data-memory-add disabled={!instruction.trim()||snapshot.edits.length>=100} onClick={addInstruction}>{t('memoryAdd')}</button></div><button type="button" className="th-memory-manage" data-memory-manage onClick={startEdits}>{t('memoryManageEdits')} · {snapshot.edits.length} ›</button></>}
   {view==='memory'&&snapshot?.kind==='list'&&<div className="th-memory-list">{snapshot.items.length?snapshot.items.map(entry=><div key={entry.id}><p>{entry.content}</p><button type="button" data-memory-delete={entry.id} onClick={()=>{setDeleteId(entry.id);setView('delete')}}>{t('memoryRemove')}</button></div>):<p>{t('memoryNoItems')}</p>}</div>}
   {view==='edits'&&<><div className="th-memory-list">{draft.length?draft.map((edit,index)=><div key={edit+':'+index}><p>{edit}</p><button type="button" data-memory-remove-edit={index} onClick={()=>setDraft(draft.filter((_,at)=>at!==index))}>{t('memoryRemove')}</button></div>):<p>{t('memoryNoEdits')}</p>}</div><div className="th-memory-actions"><button type="button" data-memory-back onClick={()=>close('memory')}>{t('memoryBack')}</button><button type="button" data-memory-save disabled={!dirty} onClick={()=>{if(snapshot?.kind==='summary')setSnapshot({...snapshot,edits:[...draft]});setView('memory')}}>{t('memorySave')}</button></div></>}
   {view==='unsaved'&&<div className="th-memory-actions"><button type="button" data-memory-resume onClick={()=>setView('edits')}>{t('memoryCancel')}</button><button type="button" data-memory-discard onClick={()=>leave(false)}>{t('memoryDiscard')}</button><button type="button" data-memory-save-leave onClick={()=>leave(true)}>{t('memorySaveLeave')}</button></div>}
   {view==='delete'&&<div className="th-memory-actions"><button type="button" onClick={()=>setView('memory')}>{t('memoryCancel')}</button><button type="button" data-memory-confirm-delete onClick={removeItem}>{t('memoryRemove')}</button></div>}
   {view!=='edits'&&view!=='unsaved'&&view!=='delete'&&<div className="th-memory-actions"><button type="button" data-memory-close onClick={()=>close()}>{t('calendarDone')}</button></div>}
  </Modal></>
}

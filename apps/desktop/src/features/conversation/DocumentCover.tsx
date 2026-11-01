import {useRef,useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {downloadLocalAttachment,downloadReconstructedAttachment} from '../../../../../packages/demo/browser/download'
import {text as t} from '../../../../../packages/demo/i18n'
import {Menu} from '../../framework/Menu'
import {Icon} from '../../ui/Icon'
import {FileTypeIcon} from './FileTypeIcon'
import {MarkdownResource} from './MarkdownResource'
import {ChatMarkdown} from './ChatMarkdown'
import type {ProjectFileSaveState} from '../../../../../packages/demo/conversation/project-files'
import {fileActionOptions} from '../../../../../packages/demo/conversation/file-action-menu'
import '../../../../../packages/demo/visual/document-cover.css'

export function DocumentCover({file,blockId,onOpen,onQuote,onShare,saveState,onSave}:{file:ChatAttachment;blockId:string;onOpen:(trigger:HTMLElement)=>void;onQuote?:()=>void;onShare?:()=>void;saveState:ProjectFileSaveState;onSave:()=>Promise<boolean|undefined>}){
 const [open,setOpen]=useState(false),[saving,setSaving]=useState(false),trigger=useRef<HTMLButtonElement>(null),raw=localFile(file)
 const items=fileActionOptions({quote:!!onQuote,share:!!onShare,saveState,saving,download:raw?'original':file.reconstructedText?'reconstructed':undefined}).map(item=>({...item,icon:<Icon name={item.icon} size={16}/>}))
 async function save(){if(saving||saveState!=='available')return;setSaving(true);try{await onSave()}finally{setSaving(false)}}
 return <div className="th-document-cover" data-answer-block-id={blockId} data-testid="document-cover">
  <div className="th-document-cover-header"><MarkdownResource resource={{kind:'attachment',file}} onOpen={(_,trigger)=>onOpen(trigger)}><FileTypeIcon file={file}/>{file.name}</MarkdownResource>
   {!!items.length&&<Menu open={open} onClose={()=>setOpen(false)} portal autoFocus side="bottom" align="end" items={items} onSelect={id=>{setOpen(false);if(id==='quote')onQuote?.();else if(id==='save')void save();else if(id==='share'){trigger.current?.focus({preventScroll:true});onShare?.()}else if(id==='download'){if(raw)downloadLocalAttachment(file,raw);else downloadReconstructedAttachment(file)}}} anchor={<button ref={trigger} type="button" className="th-document-cover-menu" data-document-cover-menu aria-label={t('documentCoverActions')} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Icon name="more" size={16}/></button>}/>}
  </div>
  <div className="th-document-cover-body" aria-hidden="true" {...{inert:''}}><ChatMarkdown text={file.excerpt??''}/></div>
  <button type="button" className="th-document-cover-open" data-document-cover-open aria-label={t('open')+' '+file.name} onClick={event=>onOpen(event.currentTarget)}/>
 </div>
}

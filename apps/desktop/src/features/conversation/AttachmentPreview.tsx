import {ChatMarkdown} from './ChatMarkdown'
import {useState} from 'react'
import type {DocumentRange} from '../../../../../packages/demo/artifacts/content'
import type {FileAnnotationMark,HtmlAnnotationAvailability} from '../../../../../packages/demo/conversation/file-annotation'
import type {AttachmentSelection} from '../../../../../packages/demo/conversation/attachment-reader'
import type {ImageGallery} from '../../../../../packages/demo/conversation/image-preview-gallery'
import {Button,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {attachmentCsv,attachmentPreviewTitle,attachmentReaderKind,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {text as t} from '../../../../../packages/demo/i18n'
import {ImagePreview} from './ImagePreview'
import {AttachmentDownload} from './AttachmentDownload'
import {MediaPreview} from './MediaPreview'
import {HtmlPreview} from './HtmlPreview'
import {LatexPreview} from './LatexPreview'
import {PdfPagination,PdfPreview} from './PdfPreview'
import {pdfPaginationForFile,type PdfPaginationState} from '../../../../../packages/demo/browser/pdf-preview'
import {ArchivePreview} from './ArchivePreview'
import {OfficePreview} from './OfficePreview'
import type {OfficeCommentState,OfficePresentationCommand,OfficePresentationState} from '../../../../../packages/demo/browser/office-state'
import {OfficePresenterMenu} from './OfficePresenter'
import {AgentEmailPreview} from './AgentEmailPreview'
import {CodePreview} from '../artifacts/CodePreview'
import {Icon} from '../../ui/Icon'
import css from './Composer.module.css'

export function AttachmentContent({file,imageGallery,onImageSelect,source,annotating,marks,onAnnotate,onMark,onSelection,onHtmlAnnotationAvailability,showOfficeComments,onOfficeComments,onOfficePresentation,officePresentationCommand,onOfficePresentationHandled,onPdfPagination}:{file:ChatAttachment;imageGallery?:ImageGallery;onImageSelect?:(selection:AttachmentSelection)=>void;source?:{range:DocumentRange;request:number};annotating?:boolean;marks?:FileAnnotationMark[];onAnnotate?:(line:number,trigger:HTMLElement)=>void;onMark?:(id:string,trigger:HTMLElement)=>void;onSelection?:(range:DocumentRange,request:string)=>void;onHtmlAnnotationAvailability?:(value:HtmlAnnotationAvailability|undefined)=>void;showOfficeComments?:boolean;onOfficeComments?:(state:OfficeCommentState|undefined)=>void;onOfficePresentation?:(state:OfficePresentationState|undefined)=>void;officePresentationCommand?:OfficePresentationCommand;onOfficePresentationHandled?:()=>void;onPdfPagination?:(state:PdfPaginationState|undefined)=>void}){
 if(file.type.startsWith('image/'))return <ImagePreview file={file} gallery={imageGallery} onSelect={onImageSelect}/>
 const kind=attachmentReaderKind(file),rows=file.excerpt&&kind==='csv'?attachmentCsv(file.excerpt):[]
 if(kind==='agent-email')return <AgentEmailPreview file={file}/>
 if((kind==='pdf'||kind==='archive'||kind==='office')&&file.excerpt&&!localFile(file))return <div className="th-material-body" data-testid="attachment-reader-body"><p>{t('attachmentExcerptOnly')}</p><ChatMarkdown text={file.excerpt}/></div>
 if(kind==='audio'||kind==='video')return <MediaPreview file={file} kind={kind}/>
 if(kind==='html')return <HtmlPreview file={file} referenceSource={source} annotating={annotating} marks={marks} onAnnotate={onAnnotate} onMark={onMark} onSelection={onSelection} onAnnotationAvailability={onHtmlAnnotationAvailability}/>
 if(kind==='latex')return <LatexPreview file={file}/>
 if(kind==='pdf')return <PdfPreview file={file} onPagination={onPdfPagination}/>
 if(kind==='archive')return <ArchivePreview file={file}/>
 if(kind==='office')return <OfficePreview file={file} showComments={showOfficeComments} onComments={onOfficeComments} onPresentation={onOfficePresentation} presentationCommand={officePresentationCommand} onPresentationHandled={onOfficePresentationHandled}/>
 let body
 if(!file.excerpt)body=<p>{t('attachmentMetadata')}</p>
 else if(kind==='csv')body=<div className="th-material-table"><table data-testid="attachment-csv"><tbody>{rows.map((row,index)=><tr key={index}>{row.map((cell,column)=>index===0?<th key={column} scope="col">{cell}</th>:<td key={column}>{cell}</td>)}</tr>)}</tbody></table></div>
 else if(kind==='code')body=<div className="th-material-code" data-testid="attachment-code"><CodePreview content={file.excerpt} source={source} annotating={annotating} marks={marks} onAnnotate={onAnnotate} onMark={onMark} onSelection={onSelection}/></div>
 else body=<ChatMarkdown text={file.excerpt}/>
 return <div className="th-material-body" data-testid="attachment-reader-body">{body}</div>
}
export function AttachmentPreview({file,onClose}:{file:ChatAttachment|null;onClose:()=>void}){
 const [pdf,setPdf]=useState<PdfPaginationState>(),[office,setOffice]=useState<OfficeCommentState>(),[commentFile,setCommentFile]=useState<File>(),[presentation,setPresentation]=useState<OfficePresentationState>(),[command,setCommand]=useState<OfficePresentationCommand>()
 const raw=file?localFile(file):undefined,pdfControls=pdfPaginationForFile(raw,pdf),comments=raw&&office?.file===raw?office.comments:undefined,open=!!raw&&raw===commentFile,canPresent=!!raw&&presentation?.file===raw
 return <Modal open={!!file} title={t('attachmentPreview')} onClose={onClose} headless className={css.contextDialog+' '+css.materialDialog} backdropBlur={false}>{file&&<><header><h2 data-testid="attachment-title">{attachmentPreviewTitle(file)}</h2>{pdfControls&&<PdfPagination state={pdfControls} compact/>}{canPresent&&raw&&<OfficePresenterMenu onStart={(mode,start)=>setCommand({file:raw,mode,start})}/>} {comments&&(comments.items.length>0||comments.error)&&<Button data-testid="office-comments-toggle" aria-label={comments.error?t('officeComments'):t('officeCommentsCount').replace('{count}',String(comments.count??comments.items.length))} aria-pressed={open} onClick={()=>setCommentFile(open?undefined:raw)}><Icon name="activity" size={16}/></Button>}<AttachmentDownload file={file}/><Button aria-label={t('close')} onClick={onClose}><Icon name="close" size={18}/></Button></header><AttachmentContent file={file} onPdfPagination={setPdf} showOfficeComments={open} onOfficeComments={setOffice} onOfficePresentation={setPresentation} officePresentationCommand={command} onOfficePresentationHandled={()=>setCommand(undefined)}/><p>{t(file.reconstructedText?'attachmentReconstructedHint':'attachmentHint')}</p></>}</Modal>
}

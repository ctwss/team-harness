import {useEffect,useRef,useState} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Snapshot} from '../../../../../packages/demo/model'
import {attachmentPreviewTitle,sameAttachment} from '../../../../../packages/demo/attachments'
import type {DocumentRange} from '../../../../../packages/demo/artifacts/content'
import {attachmentDetail,type AttachmentSelection} from '../../../../../packages/demo/conversation/attachment-reader'
import {recordedFileShare} from '../../../../../packages/demo/conversation/file-share'
import {recordedFileFavorite} from '../../../../../packages/demo/conversation/file-favorite'
import {fileHistoryVersion,recordedFileHistory} from '../../../../../packages/demo/conversation/file-history'
import {fileBriefText,recordedFileBrief} from '../../../../../packages/demo/conversation/file-brief'
import {attachedImageGallery} from '../../../../../packages/demo/conversation/image-preview-gallery'
import {recordedFileKey} from '../../../../../packages/demo/conversation/file-record'
import {attachmentLocateRequest} from '../../../../../packages/demo/conversation/file-actions'
import type {ContextReference} from '../../../../../packages/demo/conversation/context'
import type {HtmlAnnotationAvailability} from '../../../../../packages/demo/conversation/file-annotation'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import type {OfficeCommentState,OfficePresentationCommand,OfficePresentationState} from '../../../../../packages/demo/browser/office-state'
import {OfficePresenterMenu} from './OfficePresenter'
import {PdfPagination} from './PdfPreview'
import {pdfPaginationForFile,type PdfPaginationState} from '../../../../../packages/demo/browser/pdf-preview'
import {requestConversationLocate} from '../../../../../packages/demo/browser/conversation-tools'
import type {UIProps} from '../../framework/ui-face'
import {Icon} from '../../ui/Icon'
import css from '../../ui/Workspace.module.css'
import {AttachmentContent} from './AttachmentPreview'
import {AttachmentDownload} from './AttachmentDownload'
import {AttachmentShare} from './AttachmentShare'
import {AttachmentMore} from './AttachmentMore'
import {FileNavigator} from './FileNavigator'
import {FileHistory} from './FileHistory'
import {FileAnnotationEditor} from './FileAnnotationEditor'
import {useFileAnnotation} from './useFileAnnotation'
import {answerSkillReader} from '../../../../../packages/demo/conversation/answer-skill-reader'
import {AnswerSkillActions} from './AnswerSkillActions'
import {tryAnswerSkill} from './tryAnswerSkill'
import {FileBrief} from './FileBrief'

/** State stays with the conversation even when another workspace tab is active. */
export function useAttachmentWorkspace(props:UIProps,data:Snapshot,routeId:string,scope:string,selection:AttachmentSelection|undefined,active:string,detail:ReturnType<typeof attachmentDetail>,references:ContextReference[],shareRequest:number){
 const share=active==='attachment'?recordedFileShare(data,routeId,selection):undefined
 const favorite=active==='attachment'?recordedFileFavorite(data,routeId,selection):undefined
 const history=active==='attachment'?recordedFileHistory(data,routeId,selection):undefined
 const brief=active==='attachment'?recordedFileBrief(data,routeId,selection):undefined
 const skill=active==='attachment'?answerSkillReader(data,routeId,selection):undefined
 const [navigatorScope,setNavigatorScope]=useState(''),navigatorTrigger=useRef<HTMLButtonElement>(null),header=useRef<HTMLElement>(null)
 const [historyView,setHistoryView]=useState<{key:string;version?:string}>()
 useEffect(()=>{if(shareRequest)setHistoryView(undefined)},[shareRequest])
 const historyKey=history?recordedFileKey(history):'',historyOpen=active==='attachment'&&!!historyKey&&historyView?.key===historyKey
 const displayedHistory=fileHistoryVersion(history,historyOpen?historyView?.version:undefined),file=displayedHistory?.file??detail?.file
 const imageGallery=!historyOpen?attachedImageGallery(data,routeId,selection,file):undefined
 const [htmlAvailability,setHtmlAvailability]=useState<HtmlAnnotationAvailability>()
 const allowHtml=!!file&&!!htmlAvailability?.available&&sameAttachment(file,htmlAvailability.file)
 const annotation=useFileAnnotation({props,data,routeId,scope,selection,active:active==='attachment'&&!historyOpen,file,references,allowHtml})
 const [pdfState,setPdfState]=useState<PdfPaginationState>(),[officeState,setOfficeState]=useState<OfficeCommentState>(),[commentFile,setCommentFile]=useState<File>(),[presentation,setPresentation]=useState<OfficePresentationState>(),[presentationCommand,setPresentationCommand]=useState<OfficePresentationCommand>()
 const raw=file?localFile(file):undefined,officeComments=raw&&officeState?.file===raw?officeState.comments:undefined,officeOpen=!!raw&&raw===commentFile&&!historyOpen
 const canPresent=!!raw&&presentation?.file===raw&&!historyOpen
 const present=(mode:OfficePresentationCommand['mode'],start:OfficePresentationCommand['start'])=>{if(raw)setPresentationCommand({file:raw,mode,start})}
 const toggleOfficeComments=()=>setCommentFile(officeOpen?undefined:raw)
 const navigatorOpen=active==='attachment'&&navigatorScope===scope
 const closeNavigator=()=>{setNavigatorScope('');requestAnimationFrame(()=>navigatorTrigger.current?.focus({preventScroll:true}))}
 const openHistory=()=>{if(historyKey){setNavigatorScope('');setHistoryView({key:historyKey})}}
 const closeHistory=()=>{setHistoryView(undefined);requestAnimationFrame(()=>header.current?.querySelector<HTMLElement>('[data-testid=attachment-more] summary')?.focus({preventScroll:true}))}
 const locate=()=>{const request=attachmentLocateRequest(data,routeId,selection);if(!request){props.notify(props.t('fileLocateUnavailable'));return}props.actions.context(false);props.actions.preview(false);requestAnimationFrame(()=>requestConversationLocate(request))}
 return {pdfState,setPdfState,share,favorite,history,brief,skill,historyKey,historyOpen,historyView,displayedHistory,file,imageGallery,annotation,setHtmlAvailability,officeComments,officeOpen,setOfficeState,toggleOfficeComments,canPresent,present,setPresentation,presentationCommand,setPresentationCommand,navigatorOpen,navigatorTrigger,header,setNavigatorScope,setHistoryView,closeNavigator,openHistory,closeHistory,locate}
}

type AttachmentWorkspaceProps=UIProps&{data:Snapshot;routeId:string;scope:string;selection?:AttachmentSelection;source?:{selection:AttachmentSelection;range:DocumentRange;request:number};shareRequest:number;detail:ReturnType<typeof attachmentDetail>;readerExpanded:boolean;preview:boolean;running:boolean;state:ReturnType<typeof useAttachmentWorkspace>}
function AttachmentToolbar(props:AttachmentWorkspaceProps){
 const {routeId,scope,selection,detail,readerExpanded,preview,state}=props
 const {pdfState,share,favorite,history,brief,historyOpen,file,annotation,officeComments,officeOpen,toggleOfficeComments,canPresent,present,navigatorOpen,navigatorTrigger,header,setNavigatorScope,openHistory,locate}=state
 const pdfControls=historyOpen?undefined:pdfPaginationForFile(file?localFile(file):undefined,pdfState),showBrief=brief&&!historyOpen&&!!fileBriefText(brief.record.detail),title=file?attachmentPreviewTitle(file):props.t('attachmentPreview')
 return <header ref={header} className={css.workspaceTabbar}>{showBrief?<div className="th-file-brief-title"><strong data-testid="attachment-title" tabIndex={-1} title={title}>{title}</strong><FileBrief brief={brief} onLatest={target=>{props.actions.attachment(target);requestAnimationFrame(()=>header.current?.querySelector<HTMLElement>('[data-testid=attachment-title]')?.focus({preventScroll:true}))}}/></div>:<strong className={css.grow} data-testid="attachment-title" tabIndex={-1} title={title}>{title}</strong>}
  {pdfControls&&<PdfPagination state={pdfControls} compact/>}
  {canPresent&&<OfficePresenterMenu onStart={present}/>}
  {!historyOpen&&officeComments&&(officeComments.items.length>0||officeComments.error)&&<Button data-testid="office-comments-toggle" aria-label={officeComments.error?props.t('officeComments'):props.t('officeCommentsCount').replace('{count}',String(officeComments.count??officeComments.items.length))} aria-pressed={officeOpen} onClick={toggleOfficeComments}><Icon name="activity" size={16}/></Button>}
  {annotation.target&&<Button data-testid="file-annotate-toggle" aria-label={props.t(annotation.annotating?'fileAnnotateExit':'fileAnnotate')} aria-pressed={annotation.annotating} onClick={annotation.toggle}><Icon name="edit" size={16}/></Button>}
  {!historyOpen&&detail&&share&&selection&&<AttachmentShare key={[share.taskId,share.attempt,share.fileId,share.origin].join(':')} record={share} openRequest={props.shareRequest} onAction={command=>props.updateFileShare(routeId,selection,command)}/>}
  {!historyOpen&&file&&<AttachmentDownload file={file}/>}
  {!historyOpen&&file&&<AttachmentMore file={file} favorite={favorite} onHistory={history?openHistory:undefined} onFavorite={expected=>selection?props.updateFileFavorite(routeId,selection,expected):Promise.resolve(undefined)} onLocate={locate} onNotice={props.notify}/>}
  {!historyOpen&&detail&&<button ref={navigatorTrigger} type="button" className="th-file-navigator-toggle" data-file-navigator-toggle aria-label={props.t('fileNavigatorOpen')} title={props.t('fileNavigatorOpen')} aria-expanded={navigatorOpen} onClick={()=>setNavigatorScope(navigatorOpen?'':scope)}><Icon name="folder" size={16}/></button>}
  {detail&&<Button data-reader-expand aria-label={props.t(readerExpanded?'restoreReader':'expandReader')} title={props.t(readerExpanded?'restoreReader':'expandReader')} aria-pressed={readerExpanded} onClick={()=>props.actions.readerExpanded(!readerExpanded)}><Icon name={readerExpanded?'panel':'expand'} size={16}/></Button>}
  {preview&&<Button onClick={()=>props.actions.context(false)}>{props.t('backToPreview')}</Button>}<Button aria-label={props.t('close')} onClick={()=>props.actions.context(false)}><Icon name="close" size={16}/></Button>
 </header>
}
export function AttachmentWorkspace(props:AttachmentWorkspaceProps){
 const {data,routeId,scope,selection,source,running,state}=props
 const {setPdfState,history,skill,historyKey,historyOpen,historyView,displayedHistory,file,imageGallery,annotation,setHtmlAvailability,officeOpen,setOfficeState,setPresentation,presentationCommand,setPresentationCommand,navigatorOpen,setHistoryView,closeNavigator,closeHistory}=state
 const composers=props.useStore(view=>view.composers)
 const selectedSource=!historyOpen&&source&&selection&&source.selection.taskId===selection.taskId&&source.selection.attempt===selection.attempt&&source.selection.fileId===selection.fileId&&source.selection.origin===selection.origin?source:undefined
 return <><AttachmentToolbar {...props}/>{skill&&!historyOpen&&<div className="th-file-skill-actions" data-testid="file-skill-actions"><span className="th-file-skill-scope">{props.t('answerSkillKind')} · {skill.skill.name} · {skill.skill.version}</span><AnswerSkillActions skill={skill.skill} onAction={skill.actionEventId?target=>props.updateWorkCard(skill.task.id,skill.task.attempt,skill.actionEventId!,{kind:'answer-skill',childId:skill.blockId,scope:target}):undefined} onToggle={skill.actionEventId?(target,enabled)=>props.updateWorkCard(skill.task.id,skill.task.attempt,skill.actionEventId!,{kind:'answer-skill',childId:skill.blockId,scope:target,enabled}):undefined} showToggle onTry={()=>tryAnswerSkill(props,composers,skill.skill)}/><small>{props.t('answerSkillMock')}</small></div>}<div className="th-file-navigator-layout"><section className={css.previewContent} data-testid="workspace-attachment" data-resource-scroll={scope+':attachment:'+selection?.taskId+':'+selection?.attempt+':'+selection?.fileId+':'+(displayedHistory?.id??'')}>{file?<>{annotation.annotating&&<p data-testid="file-annotate-hint">{props.t('fileAnnotateHint')}</p>}<AttachmentContent file={file} onPdfPagination={setPdfState} imageGallery={imageGallery} onImageSelect={target=>props.actions.attachment(target)} source={selectedSource} annotating={annotation.annotating} marks={annotation.marks.map((mark,index)=>({id:mark.id,number:index+1,range:mark.range}))} onAnnotate={annotation.start} onMark={annotation.openMark} onSelection={annotation.target?annotation.select:undefined} onHtmlAnnotationAvailability={setHtmlAvailability} showOfficeComments={officeOpen} onOfficeComments={setOfficeState} onOfficePresentation={setPresentation} officePresentationCommand={presentationCommand} onOfficePresentationHandled={()=>setPresentationCommand(undefined)}/><p>{props.t(file.reconstructedText?'attachmentReconstructedHint':'attachmentHint')}</p></>:<p>{props.t('toolUnavailable')}</p>}</section>
  {navigatorOpen&&!historyOpen&&<FileNavigator data={data} scope={routeId} selection={selection} onOpen={item=>props.actions.attachment(item)} onClose={closeNavigator}/>}
  {historyOpen&&history&&selection&&<FileHistory record={history} selected={historyView?.version} running={running} onSelect={version=>setHistoryView({key:historyKey,...(version?{version}:{})})} onClose={closeHistory} onAction={command=>props.updateFileHistory(routeId,selection,command)}/>}
 </div>{annotation.openEditor&&<FileAnnotationEditor key={annotation.openEditor.id??String(annotation.openEditor.range.start)} trigger={annotation.openEditor.trigger} initial={annotation.openEditor.expected??''} onSave={annotation.update} onDelete={annotation.openEditor.id?()=>annotation.update(null):undefined} onCancel={annotation.cancel}/>}</>
}

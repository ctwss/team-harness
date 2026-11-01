import {attachmentReady,attachmentUploadLabel,fileCardPresentation,skillRecordingPresentation,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {downloadLocalAttachment,downloadReconstructedAttachment} from '../../../../../packages/demo/browser/download'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {FileTypeIcon} from './FileTypeIcon'
import '../../../../../packages/demo/visual/upload-progress.css'

function MessageFileMark({file,recording}:{file:ChatAttachment;recording:ReturnType<typeof skillRecordingPresentation>}){
 if(file.upload?.status==='uploading'){
  const progress=file.upload.progress
  return <span className="th-upload-file-icon"><svg className="th-upload-progress" data-indeterminate={progress===undefined||undefined} viewBox="0 0 16 15"><circle cx="8" cy="7.5" r="6"/><circle cx="8" cy="7.5" r="6" strokeDasharray="37.7" strokeDashoffset={37.7*(1-(progress??30)/100)}/></svg></span>
 }
 if(recording)return <span className={recording.state==='processing'?'th-spinning':'th-recording-icon'}><Icon name={recording.state==='processing'?'loader':'microphone'} size={18}/></span>
 return <FileTypeIcon file={file}/>
}
export function MessageFile({file,onPreview}:{file:ChatAttachment;onPreview:(file:ChatAttachment,trigger:HTMLElement)=>void}){
 const ready=attachmentReady(file),info=fileCardPresentation(file),recording=skillRecordingPresentation(file),raw=ready?localFile(file):undefined,downloadable=ready&&!recording&&(!!raw||file.reconstructedText===true),status=attachmentUploadLabel(file)
 const subtitle=recording?.state==='processing'?undefined:status??(recording?recording.subtitle:info.label+' · '+info.size)
 return <div className="th-message-file-card" data-message-file={file.id} data-upload-status={file.upload?.status} data-recording-state={recording?.state} aria-busy={file.upload?.status==='uploading'||recording?.state==='processing'||undefined}>
  <button type="button" className="th-message-file-open" data-message-file-preview title={file.name} aria-label={t('attachmentPreview')+' '+file.name} disabled={!ready} onClick={event=>onPreview(file,event.currentTarget)}><span className="th-message-file-mark" data-kind={info.kind} aria-hidden="true"><MessageFileMark file={file} recording={recording}/></span><span className="th-message-file-copy"><strong>{recording?.title??file.name}</strong>{subtitle&&<small>{subtitle}</small>}</span></button>
  {downloadable&&<button type="button" className="th-message-file-download" data-message-file-download aria-label={t(raw?'download':'attachmentReconstructedDownload')+' · '+file.name} onClick={()=>raw?downloadLocalAttachment(file,raw):downloadReconstructedAttachment(file)}><Icon name="download" size={16}/></button>}
 </div>
}

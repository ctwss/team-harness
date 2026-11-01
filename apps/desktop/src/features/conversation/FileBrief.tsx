import type {AttachmentSelection} from '../../../../../packages/demo/conversation/attachment-reader'
import {fileBriefText,type recordedFileBrief} from '../../../../../packages/demo/conversation/file-brief'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/file-brief.css'

type Brief=NonNullable<ReturnType<typeof recordedFileBrief>>
export function FileBrief({brief,onLatest}:{brief:Brief;onLatest:(target:AttachmentSelection)=>void}){
 const {detail}=brief.record,label=fileBriefText(detail)
 if(!label)return null
 const outdated=detail.kind==='editable'&&detail.state==='outdated',saved=detail.kind==='editable'&&detail.state==='saved'
 return <span className="th-file-brief" data-testid="file-brief" data-file-brief-kind={detail.kind} data-file-brief-state={detail.kind==='editable'?detail.state:undefined}>
  {saved&&<Icon name="check" size={14}/>}{outdated?<button type="button" data-file-brief-latest disabled={!brief.latest} title={!brief.latest?t('fileBriefLatestUnavailable'):undefined} onClick={()=>brief.latest&&onLatest(brief.latest)}>{label}</button>:<span className="th-file-brief-label" title={label}>{label}</span>}<span className="th-file-brief-mock">· {t('fileBriefMock')}</span>
 </span>
}

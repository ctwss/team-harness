import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {attachmentDownloadKind,downloadAvailableAttachment} from '../../../../../packages/demo/browser/download'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function AttachmentDownload({file}:{file:ChatAttachment}){
 const kind=attachmentDownloadKind(file)
 if(!kind)return null
 const label=t(kind==='original'?'download':'attachmentReconstructedDownload')
 return <Button type="button" data-testid="attachment-download" aria-label={label} title={label} onClick={()=>downloadAvailableAttachment(file)}><Icon name="download" size={16}/></Button>
}

import {fileTypeIcon,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/file-type-icon.css'

export function FileTypeIcon({file}:{file:ChatAttachment}){
 const visual=fileTypeIcon(file)
 return <span className="th-file-type-icon" data-file-icon-kind={visual.kind} data-file-kind={visual.kind} aria-hidden="true"><Icon name={visual.icon} size={18}/></span>
}

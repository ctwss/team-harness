import {ChatMarkdown} from './ChatMarkdown'
import {Button,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {text as t} from '../../../../../packages/demo/i18n'
import {ImagePreview} from './ImagePreview'
import {Icon} from '../../ui/Icon'
import css from './Composer.module.css'
export function AttachmentPreview({file,onClose}:{file:ChatAttachment|null;onClose:()=>void}){
 return <Modal open={!!file} title={t('attachmentPreview')} onClose={onClose} headless className={css.contextDialog+' '+css.materialDialog} backdropBlur={false}>{file&&<><header><h2>{file.name}</h2><Button aria-label={t('close')} onClick={onClose}><Icon name="close" size={18}/></Button></header>{file.type.startsWith('image/')?<ImagePreview file={file}/>:<div className="th-material-body" data-testid="attachment-reader-body">{file.excerpt?<ChatMarkdown text={file.excerpt}/>:<p>{t('attachmentMetadata')}</p>}</div>}<p>{t('attachmentHint')}</p></>}</Modal>
}

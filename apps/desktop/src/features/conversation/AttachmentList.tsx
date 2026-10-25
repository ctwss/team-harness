import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {fileSize,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Chat.module.css'

function fileMark(file:ChatAttachment){
  if(file.type.startsWith('image/'))return {label:'IMG',kind:'image'}
  if(file.type==='application/pdf'||file.name.toLocaleLowerCase().endsWith('.pdf'))return {label:'PDF',kind:'pdf'}
  const extension=file.name.split('.').pop()?.toLocaleUpperCase().slice(0,4)
  return {label:extension||'FILE',kind:'text'}
}

export function AttachmentList({
  files,
  onRemove,
  onPreview,
}: {
  files: ChatAttachment[]
  onRemove?: (id: string) => void
  onPreview?: (file: ChatAttachment, trigger?: HTMLElement) => void
}) {
  return files.length ? (
    <div className={css.attachments} data-chat-attachments>
      {files.map((file) => {
        const mark=fileMark(file)
        return <div key={file.id} className={css.attachment} data-kind={mark.kind}>
          <button type="button" title={file.name} onClick={(event) => onPreview?.(file,event.currentTarget)} disabled={!onPreview}>
            <span className={css.attachmentMark} data-kind={mark.kind}>{mark.label}</span>
            <span className={css.attachmentCopy}>
              <strong>{file.name}</strong>
              <small>{mark.kind==='image'?t('attachmentImage'):mark.kind==='pdf'?'PDF':t('attachmentFile')} · {fileSize(file.size)}</small>
            </span>
          </button>
          {onRemove && (
            <Button
              className={css.iconButton}
              aria-label={t('removeAttachment') + ' ' + file.name}
              title={t('removeAttachment')}
              onClick={() => onRemove(file.id)}
            >
              <Icon name="close" size={13} />
            </Button>
          )}
        </div>
      })}
    </div>
  ) : null
}

import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {fileSize,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Chat.module.css'

export function AttachmentList({
  files,
  onRemove,
  onPreview,
}: {
  files: ChatAttachment[]
  onRemove?: (id: string) => void
  onPreview?: (file: ChatAttachment) => void
}) {
  return files.length ? (
    <div className={css.attachments} data-chat-attachments>
      {files.map((file) => (
        <div key={file.id} className={css.attachment}>
          <button type="button" title={file.name} onClick={() => onPreview?.(file)} disabled={!onPreview}>
            <Icon name="paperclip" size={15} />
            <span>
              <strong>{file.name}</strong>
              <small>{fileSize(file.size)}</small>
            </span>
          </button>
          {onRemove && (
            <Button
              className={css.iconButton}
              aria-label={t('removeAttachment') + ' ' + file.name}
              onClick={() => onRemove(file.id)}
            >
              <Icon name="close" size={13} />
            </Button>
          )}
        </div>
      ))}
    </div>
  ) : null
}

import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { text as t } from '../../../../../packages/demo/i18n'
import { composerShortcut } from '../../../../../packages/demo/web-ui'
export interface ChatEditorHandle {
  focus: () => void
}
interface ChatEditorProps {
  draft: string
  followup: boolean
  placeholder?: string
  onDraft: (value: string) => void
  onFiles: (files: File[]) => void
  onSubmit: () => void
  onContext: () => void
}
export const ChatEditor = forwardRef<ChatEditorHandle, ChatEditorProps>(
  function ChatEditor(
    { draft, followup, placeholder, onDraft, onFiles, onSubmit, onContext },
    ref,
  ) {
    const editor = useRef<HTMLTextAreaElement>(null)
    const composing = useRef(false)
    useImperativeHandle(
      ref,
      () => ({ focus: () => editor.current?.focus() }),
      [],
    )
    useLayoutEffect(() => {
      const node = editor.current
      if (node) {
        const minimum = followup ? 44 : 58
        node.style.height = minimum + 'px'
        node.style.height =
          Math.min(180, Math.max(minimum, node.scrollHeight)) + 'px'
      }
    }, [draft, followup])
    return (
      <textarea
        ref={editor}
        aria-label={t('title')}
        placeholder={placeholder ?? t('conversationPrompt')}
        value={draft}
        maxLength={2000}
        onChange={(event) => onDraft(event.target.value)}
        onCompositionStart={() => {
          composing.current = true
        }}
        onCompositionEnd={() => {
          composing.current = false
        }}
        onBlur={() => {
          composing.current = false
        }}
        onPaste={(event) => {
          if (event.clipboardData.files.length) {
            event.preventDefault()
            onFiles(Array.from(event.clipboardData.files))
          }
        }}
        onKeyDown={(event) => {
          const action = composerShortcut(
            event.nativeEvent,
            draft,
            composing.current,
          )
          if (action) {
            event.preventDefault()
            if (action === 'context') onContext()
            else onSubmit()
          }
        }}
      />
    )
  },
)

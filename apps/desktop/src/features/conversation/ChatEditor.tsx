import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { text as t } from '../../../../../packages/demo/i18n'
import { composerShortcut } from '../../../../../packages/demo/web-ui'
import { formatMarkdown,type MarkdownFormat } from '../../../../../packages/demo/browser/composers'
export interface ChatEditorHandle {
  focus: () => void
  format: (kind:MarkdownFormat) => void
}
interface ChatEditorProps {
  draft: string
  followup: boolean
  placeholder?: string
  onDraft: (value: string) => void
  onFiles: (files: File[]) => void
  onSubmit: () => void
  onContext: () => void
  onQueue?: () => void
}
export const ChatEditor = forwardRef<ChatEditorHandle, ChatEditorProps>(
  function ChatEditor(
    { draft, followup, placeholder, onDraft, onFiles, onSubmit, onContext, onQueue },
    ref,
  ) {
    const editor = useRef<HTMLTextAreaElement>(null)
    const composing = useRef(false)
    const applyFormat=(kind:MarkdownFormat)=>{
      const node=editor.current
      if(!node)return
      const result=formatMarkdown(draft,node.selectionStart,node.selectionEnd,kind)
      onDraft(result.value)
      requestAnimationFrame(()=>{node.focus();node.setSelectionRange(result.start,result.end)})
    }
    useImperativeHandle(
      ref,
      () => ({ focus: () => editor.current?.focus(), format: applyFormat }),
      [draft,onDraft],
    )
    useLayoutEffect(() => {
      const node = editor.current
      if (node) {
        const minimum = 44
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
          if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&['b','i','k'].includes(event.key.toLocaleLowerCase())){
            event.preventDefault()
            applyFormat(event.key.toLocaleLowerCase()==='b'?'bold':event.key.toLocaleLowerCase()==='i'?'italic':'link')
            return
          }
          if(onQueue&&(event.ctrlKey||event.metaKey)&&!event.shiftKey&&event.key==='Enter'){
            event.preventDefault()
            onQueue()
            return
          }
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

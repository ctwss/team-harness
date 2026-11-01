import {useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {latexPreviewMarkdown} from '../../../../../packages/demo/conversation/latex-preview'
import {text as t} from '../../../../../packages/demo/i18n'
import {CodePreview} from '../artifacts/CodePreview'
import {ChatMarkdown} from './ChatMarkdown'

export function LatexPreview({file}:{file:ChatAttachment}){
 const [mode,setMode]=useState<'preview'|'source'>('preview')
 return <section className="th-latex-reader" data-testid="attachment-reader-body"><div className="th-latex-toolbar" role="group" aria-label={t('latexModes')}><button type="button" data-latex-mode="preview" aria-pressed={mode==='preview'} onClick={()=>setMode('preview')}>{t('htmlPreview')}</button><button type="button" data-latex-mode="source" aria-pressed={mode==='source'} onClick={()=>setMode('source')}>{t('htmlSource')}</button></div>{file.excerpt?mode==='source'?<div data-testid="latex-source"><CodePreview content={file.excerpt}/></div>:<div data-testid="latex-preview"><ChatMarkdown text={latexPreviewMarkdown(file.excerpt)}/></div>:<p>{t('attachmentMetadata')}</p>}<small>{t('latexApproximation')}</small></section>
}

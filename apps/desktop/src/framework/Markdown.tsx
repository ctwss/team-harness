import {lazy,Suspense,type ComponentProps} from 'react'
import type {MarkdownText as ReferenceMarkdownText} from '@deepseek-ai/dsh-client-ui-primitives/src/markdown/MarkdownText.tsx'

const ReferenceMarkdown=lazy(()=>import('@deepseek-ai/dsh-client-ui-primitives/src/markdown/MarkdownText.tsx').then(module=>({default:module.MarkdownText})))

/** Keep the reference parser, math and highlighting off non-conversation boot paths. */
export function MarkdownText(props:ComponentProps<typeof ReferenceMarkdownText>){
 return <Suspense fallback={<div data-markdown-loading style={{whiteSpace:'pre-wrap'}}>{props.text}</div>}>
  <ReferenceMarkdown {...props}/>
 </Suspense>
}

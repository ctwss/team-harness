import type {MarkdownResources,MarkdownResource} from '../../../../../packages/demo/conversation/markdown-resources'
import {ChatMarkdown} from './ChatMarkdown'
import type {AnswerBlock} from '../../../../../packages/demo/model'
import {fileSize} from '../../../../../packages/demo/attachments'
import {MarkdownResource as ResourceLink} from './MarkdownResource'
import css from './Chat.module.css'

export function AnswerContent({blocks,resources,onResource}:{blocks:AnswerBlock[];resources:MarkdownResources;onResource:(resource:MarkdownResource,trigger:HTMLElement)=>void}){
 return <div className={css.answerBlocks}>
  {blocks.map(block=>block.type==='attachment'
   ? <div key={block.id} data-answer-block-id={block.id} className={css.answerAttachment}><ResourceLink resource={{kind:'attachment',file:block.attachment}} image={block.attachment.type.startsWith('image/')} onOpen={onResource}>{block.attachment.name} · {fileSize(block.attachment.size)}</ResourceLink></div>
   : block.type==='tag'
    ? <span key={block.id} data-answer-block-id={block.id} className={css.answerTag}>{block.value}</span>
    : <div key={block.id} data-answer-block-id={block.id} className={css.answerBlock}><ChatMarkdown text={block.value} resources={resources} onResource={onResource}/></div>)}
 </div>
}

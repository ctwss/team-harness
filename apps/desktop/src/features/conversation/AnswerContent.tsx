import type {MarkdownResources,MarkdownResource} from '../../../../../packages/demo/conversation/markdown-resources'
import {ChatMarkdown} from './ChatMarkdown'
import type {AnswerBlock} from '../../../../../packages/demo/model'
import {fileCardPresentation} from '../../../../../packages/demo/attachments'
import {MarkdownResource as ResourceLink} from './MarkdownResource'
import {answerDisplayBlocks} from '../../../../../packages/demo/conversation/answer-blocks'
import css from './Chat.module.css'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {FileTypeIcon} from './FileTypeIcon'
import {InlineHtml} from './InlineHtml'
import {AnswerLinkCard} from './AnswerLinkCard'
import {AnswerSkillCard} from './AnswerSkillCard'
import type {AnswerLinkCommand} from '../../../../../packages/demo/conversation/answer-link'
import type {AnswerSkill,SkillScope} from '../../../../../packages/demo/conversation/answer-skill'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {DocumentCover} from './DocumentCover'
import type {ProjectFileSaveState} from '../../../../../packages/demo/conversation/project-files'

export function AnswerContent({blocks,resources,onResource,onFiles,onLinkAction,onLinkOpen,onSkillAction,onTrySkill,onFollowup,onQuoteFile,canQuoteFile,onShareFile,canShareFile,onSaveFile,saveFileState}:{blocks:AnswerBlock[];resources:MarkdownResources;onResource:(resource:MarkdownResource,trigger:HTMLElement)=>void;onFiles:()=>void;onLinkAction?:(id:string,command:AnswerLinkCommand)=>Promise<boolean|undefined>;onLinkOpen?:(id:string,trigger:HTMLElement)=>void;onSkillAction?:(id:string,scope:SkillScope)=>Promise<boolean|undefined>;onTrySkill?:(skill:AnswerSkill)=>void;onFollowup?:(prompt:string)=>void;onQuoteFile:(file:ChatAttachment,prompt?:string)=>void;canQuoteFile:(file:ChatAttachment)=>boolean;onShareFile:(file:ChatAttachment)=>void;canShareFile:(file:ChatAttachment)=>boolean;onSaveFile:(file:ChatAttachment)=>Promise<boolean|undefined>;saveFileState:(file:ChatAttachment)=>ProjectFileSaveState}){
 const display=answerDisplayBlocks(blocks),lastFiles=[...display].reverse().find(block=>block.type==='files')?.id
 const allFiles=<button type="button" className="th-file-all" data-testid="answer-all-files" onClick={onFiles}><Icon name="search" size={16}/>{t('viewTaskFiles')}</button>
 return <div className={css.answerBlocks}>
  {display.map(block=>block.type==='files'
   ? <div key={block.id} className="th-file-grid">{block.files.map(file=>{const info=fileCardPresentation(file.attachment);return <div key={file.id} data-answer-block-id={file.id} className="th-file-card"><ResourceLink resource={{kind:'attachment',file:file.attachment}} onOpen={onResource}><span className="th-file-card-body"><FileTypeIcon file={file.attachment}/><span className="th-file-card-copy"><span className="th-file-card-name">{file.attachment.name}</span><small>{info.label} · {info.size}</small></span></span></ResourceLink></div>})}{block.id===lastFiles&&allFiles}</div>
   :block.type==='link'?<div key={block.id} data-answer-block-id={block.id}><AnswerLinkCard link={block.link} onAction={onLinkAction?command=>onLinkAction(block.id,command):undefined} onOpen={onLinkOpen?trigger=>onLinkOpen(block.id,trigger):undefined} onFollowup={onFollowup}/></div>
   :block.type==='skill'?<div key={block.id} data-answer-block-id={block.id}><AnswerSkillCard skill={block.skill} onOpen={trigger=>onResource({kind:'attachment',file:block.skill.file},trigger)} onAction={onSkillAction?scope=>onSkillAction(block.id,scope):undefined} onTry={onTrySkill?()=>onTrySkill(block.skill):undefined}/></div>
   :block.type==='document'?<DocumentCover key={block.id} blockId={block.id} file={block.file.attachment} onOpen={trigger=>onResource({kind:'attachment',file:block.file.attachment},trigger)} onQuote={canQuoteFile(block.file.attachment)?()=>onQuoteFile(block.file.attachment):undefined} onShare={canShareFile(block.file.attachment)?()=>onShareFile(block.file.attachment):undefined} saveState={saveFileState(block.file.attachment)} onSave={()=>onSaveFile(block.file.attachment)}/>
   :block.type==='html'?<div key={block.id} data-answer-block-id={block.id}><InlineHtml file={block.file.attachment} onPreview={(file,trigger)=>onResource({kind:'attachment',file},trigger)} onQuote={canQuoteFile(block.file.attachment)?()=>onQuoteFile(block.file.attachment):undefined} onPublish={canQuoteFile(block.file.attachment)?()=>onQuoteFile(block.file.attachment,t('htmlPublishPrompt')):undefined} onShare={canShareFile(block.file.attachment)?()=>onShareFile(block.file.attachment):undefined} saveState={saveFileState(block.file.attachment)} onSave={()=>onSaveFile(block.file.attachment)}/></div>
   :block.type==='image'?<div key={block.id} data-answer-block-id={block.id} className={css.answerAttachment}><ResourceLink resource={{kind:'attachment',file:block.file.attachment}} image onOpen={onResource}>{block.file.attachment.name}</ResourceLink></div>
   : block.type==='tag'
    ? <span key={block.id} data-answer-block-id={block.id} className={css.answerTag}>{block.value}</span>
    : <div key={block.id} data-answer-block-id={block.id} className={css.answerBlock}><ChatMarkdown text={block.value} resources={resources} onResource={onResource}/></div>)}
  {!lastFiles&&blocks.some(block=>block.type==='attachment'||block.type==='skill'||block.type==='link')&&allFiles}
 </div>
}

import type {AnswerBlock} from '../model'
import {attachmentReaderKind} from '../attachments'

type AttachmentBlock=Extract<AnswerBlock,{type:'attachment'}>
export type AnswerDisplayBlock=Exclude<AnswerBlock,{type:'attachment'}>|{id:string;type:'files';files:AttachmentBlock[]}|{id:string;type:'image';file:AttachmentBlock}|{id:string;type:'html';file:AttachmentBlock}|{id:string;type:'document';file:AttachmentBlock}

/** Group only adjacent files; text and images remain at their recorded positions. */
export function answerDisplayBlocks(blocks:readonly AnswerBlock[]):AnswerDisplayBlock[]{
 const result:AnswerDisplayBlock[]=[]
 const html=blocks.filter((block):block is AttachmentBlock=>block.type==='attachment'&&attachmentReaderKind(block.attachment)==='html')
 for(const block of blocks){
  if(block.type!=='attachment'){result.push(block);continue}
  if(html.length===1&&block===html[0]){result.push({id:block.id,type:'html',file:block});continue}
  if(block.attachment.type.startsWith('image/')){result.push({id:block.id,type:'image',file:block});continue}
  if(block.presentation==='document'){result.push({id:block.id,type:'document',file:block});continue}
  const previous=result.at(-1)
  if(previous?.type==='files')previous.files.push(block)
  else result.push({id:block.id,type:'files',files:[block]})
 }
 return result
}

import {Button,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {ChatAttachment} from '../../../../packages/demo/chat'
import type {Snapshot} from '../../../../packages/demo/model'
import {text as t} from '../../../../packages/demo/i18n'
import {Icon} from './Icon'
import css from './Composer.module.css'

export function ComposerContext({open,file,data,botId,machineId,fileCount,onClose}:{open:boolean;file:ChatAttachment|null;data:Snapshot;botId:string;machineId:string;fileCount:number;onClose:()=>void}){
 const bot=data.bots.find(item=>item.id===botId),machine=data.machines.find(item=>item.id===machineId)
 return <Modal open={open} title={t(file?'attachmentPreview':'chatContext')} onClose={onClose} headless className={css.contextDialog} backdropBlur={false}>
 <header><h2>{file?.name??t('chatContext')}</h2><Button aria-label={t('close')} onClick={onClose}><Icon name="close" size={18}/></Button></header>
 {file?<pre>{file.excerpt??t('attachmentMetadata')}</pre>:<><p>{t('chatContextHint')}</p><dl><dt>{t('bot')}</dt><dd>{bot?.name} · {bot?.provider}</dd><dt>{t('machine')}</dt><dd>{machine?.name}</dd><dt>{t('chatContextCount')}</dt><dd>{fileCount} / 5</dd></dl></>}
 <p>{t('attachmentHint')}</p></Modal>
}

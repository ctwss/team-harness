import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {fileSize} from '../../../../../packages/demo/attachments'
import {agentEmailDate,agentEmailTimestamp} from '../../../../../packages/demo/conversation/agent-email'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function AgentEmailPreview({file}:{file:ChatAttachment}){
 const email=file.agentEmail
 if(!email)return null
 const date=agentEmailDate(email.sentAt),timestamp=agentEmailTimestamp(email.sentAt)
 return <article className="th-agent-email" data-testid="agent-email-preview"><h2>{email.subject||t('agentEmailNoSubject')}</h2><dl>{email.from&&<div><dt>{t('agentEmailFrom')}</dt><dd>{email.from}</dd></div>}{email.to.length>0&&<div><dt>{t('agentEmailTo')}</dt><dd>{email.to.join('，')}</dd></div>}{!!email.cc?.length&&<div><dt>{t('agentEmailCc')}</dt><dd>{email.cc.join('，')}</dd></div>}{date&&timestamp!==undefined&&<div><dt>{t('agentEmailTime')}</dt><dd><time dateTime={new Date(timestamp).toISOString()}>{date}</time></dd></div>}</dl><div className="th-agent-email-body">{email.bodyText?<p>{email.bodyText}</p>:email.bodyHtml?<><small>{t('agentEmailHtmlSource')}</small><pre>{email.bodyHtml}</pre></>:file.excerpt?<><small>{t('attachmentExcerptOnly')}</small><p>{file.excerpt}</p></>:<p>{t('agentEmailEmpty')}</p>}</div>{!!email.files?.length&&<section className="th-agent-email-files"><h3>{t('agentEmailFiles')}</h3>{email.files.map(attachment=><div key={attachment.id}><Icon name="paperclip" size={16}/><span>{attachment.name}</span><small>{fileSize(attachment.size)}</small></div>)}<small>{t('agentEmailFilesUnavailable')}</small></section>}</article>
}

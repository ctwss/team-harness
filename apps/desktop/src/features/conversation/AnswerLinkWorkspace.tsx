import {useState} from 'react'
import {answerLinkView} from '../../../../../packages/demo/conversation/answer-link'
import type {answerLinkDetail} from '../../../../../packages/demo/conversation/answer-link-reader'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function AnswerLinkWorkspace({detail}:{detail:ReturnType<typeof answerLinkDetail>}){
 const [broken,setBroken]=useState('')
 if(!detail)return <p role="status">{t('toolUnavailable')}</p>
 const {link}=detail,preview=link.kind==='deploy'?link.preview:undefined
 return <section className="th-answer-link-workspace" data-testid="workspace-answer-link"><header><Icon name="browser" size={18}/><strong>{link.title}</strong></header><div className="th-answer-link-location">{link.url}</div>{link.simulated&&<p>{t('answerLinkMockHint')}</p>}{preview?.status==='ready'&&broken!==preview.image?<><img className="th-answer-link-workspace-image" src={preview.image} alt={t('answerLinkPreviewScreenshot')} onError={()=>setBroken(preview.image)}/><p>{t('answerLinkPreviewScreenshot')}</p></>:<div className="th-answer-link-workspace-empty">{t(preview?.status==='loading'?'answerLinkPreviewLoading':preview?.status==='ready'?'answerLinkPreviewFailed':'answerLinkWorkspaceUnavailable')}</div>}{answerLinkView(link,false).canVisit&&<a href={link.url} target="_blank" rel="noopener noreferrer">{t('answerLinkVisit')} <Icon name="external" size={14}/></a>}</section>
}

import type {questionPreview} from '../../../../../packages/demo/conversation/question-preview'
import {text as t} from '../../../../../packages/demo/i18n'
import {ChatMarkdown} from './ChatMarkdown'

export function QuestionDocument({detail}:{detail:ReturnType<typeof questionPreview>}){
 if(!detail)return null
 return <section className="th-question-document" data-testid="question-document"><h2>{detail.preview.title}</h2><p className="th-question-document-hint">{t('questionPreviewExcerpt')}</p><ChatMarkdown text={detail.preview.excerpt}/></section>
}

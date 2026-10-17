import {text as t} from '../../../../../packages/demo/i18n'
import type {artifactComparison} from '../../../../../packages/demo/artifacts/content'
import css from './Content.module.css'
export function ContentDiff({comparison}:{comparison:NonNullable<ReturnType<typeof artifactComparison>>}){
 return <section className={css.diff} data-testid="content-diff"><h2>{t('contentChanges')} · v{comparison.previous.version}</h2>{comparison.truncated&&<p role="status">{t('diffLimit')}</p>}{!comparison.lines.some(line=>line.kind!=='same')&&<p>{t('noContentChanges')}</p>}<div className={css.diffLines}>{comparison.lines.map((line,index)=><div key={index} data-kind={line.kind}><span>{line.before??''}</span><span>{line.after??''}</span><span aria-label={line.kind==='add'?'+':line.kind==='remove'?'-':undefined}>{line.kind==='add'?'+':line.kind==='remove'?'−':' '}</span><code>{line.text||' '}</code></div>)}</div></section>
}

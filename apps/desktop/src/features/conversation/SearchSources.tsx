import type {SearchSources} from '../../../../../packages/demo/conversation/search-sources'
import {searchSourceDomains,searchSourceItems} from '../../../../../packages/demo/conversation/search-sources'
import {text as t} from '../../../../../packages/demo/i18n'
import '../../../../../packages/demo/visual/search-sources.css'

export function SearchSourcesTrigger({metadata,onOpen}:{metadata:SearchSources;onOpen:()=>void}){
 return <button type="button" className="th-search-source-trigger" data-testid="search-sources-trigger" onClick={onOpen}><span className="th-search-source-domains" aria-hidden="true">{searchSourceDomains(metadata).map(domain=><span key={domain} className="th-search-source-icon" title={domain}>{domain.charAt(0).toUpperCase()}</span>)}</span><span>{t('chatSourcesCount')}</span></button>
}
export function SearchSourcesPanel({metadata}:{metadata?:SearchSources}){
 return <section className="th-search-source-panel" data-testid="search-sources-panel">
  {metadata?.simulated&&<p className="th-search-source-disclosure">{t('searchSourcesMock')}</p>}
  {!metadata||metadata.state==='error'?<p role="status" className="th-search-source-state">{t('searchSourcesError')}</p>:metadata.state==='loading'?<div role="status" aria-label={t('searchSourcesLoading')}>{['a','b','c','d','e','f'].map(key=><div className="th-search-source-skeleton" key={key}/>)}</div>:metadata.results.length?searchSourceItems(metadata).map(result=><a key={result.key} className="th-search-source-result" data-search-result href={result.url} target="_blank" rel="noopener noreferrer"><span className="th-search-source-domain"><span className="th-search-source-icon" aria-hidden="true">{result.domain.charAt(0).toUpperCase()}</span>{result.domain}</span><span className="th-search-source-title">{result.title}</span><span className="th-search-source-summary">{result.summary}</span></a>):<p className="th-search-source-state">{t('searchSourcesEmpty')}</p>}
 </section>
}

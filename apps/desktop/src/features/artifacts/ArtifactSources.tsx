import {referenceLabel,type ContextReference} from '../../../../../packages/demo/conversation/context'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './ArtifactSources.module.css'

export function ArtifactSources({sources,onOpen}:{sources:ContextReference[];onOpen:(reference:ContextReference)=>void}){
 if(!sources.length)return null
 return <details className={css.sources} data-testid="artifact-sources">
  <summary>{t('resourceSources')}<span>{sources.length}</span></summary>
  <nav aria-label={t('resourceSources')}>{sources.map(reference=><button key={reference.id} data-artifact-source={reference.artifactId} onClick={()=>onOpen(reference)}>{referenceLabel(reference)}<Icon name="chevron" size={13}/></button>)}</nav>
 </details>
}

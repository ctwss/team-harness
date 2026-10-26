import type {ToolSelection,toolNavigation} from '../../../../../packages/demo/conversation/tool-detail'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function ToolHistory({navigation,onSelect}:{navigation:ReturnType<typeof toolNavigation>;onSelect:(selection:ToolSelection)=>void}){
 const {previous,next,latest,index,total,following,current}=navigation
 return <nav className="th-tool-history" aria-label={t('executionRecord')} data-testid="tool-history"><div className="th-tool-history-controls"><button disabled={!previous} aria-label={t('previousRecord')} title={t('previousRecord')} onClick={()=>previous&&onSelect(previous)}><Icon name="back" size={16}/></button><button disabled={!next} aria-label={t('nextRecord')} title={t('nextRecord')} onClick={()=>next&&onSelect(next)}><Icon name="forward" size={16}/></button></div><div className="th-tool-history-position" aria-live="polite"><span>{t('recordPosition').replace('{current}',String(index+1)).replace('{total}',String(total))}</span>{current&&<small>{t('attemptResult').replace('{count}',String(current.attempt))}</small>}</div><button className="th-tool-latest" data-following={following||undefined} disabled={!latest||following} onClick={()=>latest&&onSelect({...latest,followLatest:true})}><span className="th-record-dot"/>{t(following?'followingLatest':'returnLatest')}</button></nav>
}

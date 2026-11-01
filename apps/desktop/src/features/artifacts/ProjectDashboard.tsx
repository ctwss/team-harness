import {useState} from 'react'
import {dashboardDeviceTabs,dashboardMetrics,dashboardPeriods} from '../../../../../packages/demo/artifacts/project-dashboard'
import {text as t} from '../../../../../packages/demo/i18n'

export function ProjectDashboard({published}:{published:boolean}){
 const [metric,setMetric]=useState<(typeof dashboardMetrics)[number]['id']>('pageviews'),[period,setPeriod]=useState('month'),[regions,setRegions]=useState<'list'|'map'>('list'),[device,setDevice]=useState<(typeof dashboardDeviceTabs)[number]['id']>('browser')
 const metricLabel=dashboardMetrics.find(item=>item.id===metric)?.label??'dashboardPageviews'
 return <section className="th-project-dashboard" data-testid="project-dashboard"><header><h2>{t('dashboardAnalytics')}</h2><label>{t('dashboardPeriod')}<select aria-label={t('dashboardPeriod')} value={period} onChange={event=>setPeriod(event.target.value)}>{dashboardPeriods.map(item=><option key={item.id} value={item.id}>{t(item.label)}</option>)}</select></label></header>
  <p className="th-project-dashboard-hint">{t(published?'dashboardMock':'dashboardUnpublished')}</p>
  <div className="th-project-dashboard-metrics">{dashboardMetrics.map(item=><button type="button" key={item.id} aria-pressed={metric===item.id} onClick={()=>setMetric(item.id)}><span>{t(item.label)}</span><strong>—</strong></button>)}</div><div className="th-project-dashboard-chart" aria-label={t(metricLabel)}>{t('dashboardNoData')}</div>
  <div className="th-project-dashboard-tables"><section><h3>{t('dashboardPages')}</h3><p>{t('dashboardNoData')}</p></section><section><h3>{t('dashboardReferrers')}</h3><p>{t('dashboardNoData')}</p></section><section><header><h3>{t('dashboardRegions')}</h3><div role="group" aria-label={t('dashboardRegions')}>{(['list','map'] as const).map(value=><button type="button" key={value} aria-pressed={regions===value} onClick={()=>setRegions(value)}>{t(value==='list'?'dashboardList':'dashboardMap')}</button>)}</div></header><p>{t('dashboardNoData')}</p></section><section><header><h3>{t('dashboardDevices')}</h3><div role="group" aria-label={t('dashboardDevices')}>{dashboardDeviceTabs.map(item=><button type="button" key={item.id} aria-pressed={device===item.id} onClick={()=>setDevice(item.id)}>{t(item.label)}</button>)}</div></header><p>{t('dashboardNoData')}</p></section></div>
 </section>
}

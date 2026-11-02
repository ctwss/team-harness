import type {CalendarSearchEvent} from '../../../../../packages/demo/conversation/calendar-cards'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/calendar-search.css'

const providerLabel = (provider: CalendarSearchEvent['provider']) => provider === 'google-calendar' ? 'Google 日历' : 'Outlook 日历'

/** Read-only calendar search result; every state is a local simulation. */
export function CalendarSearch({event}: {event: CalendarSearchEvent}) {
 const count = event.items.length
 const busy = event.state === 'reading' || event.state === 'searching'
 return <section className="th-calendar-search" data-testid="calendar-search" data-search-state={event.state} data-search-count={count} data-search-provider={event.provider}>
  <header><Icon name="search" size={16}/><strong>{event.query ? '“' + event.query + '”' : t('calendarSearchTitle')}</strong><small>{providerLabel(event.provider)}</small></header>
  {busy ? <div className="th-calendar-search-loading" role="status"><span>{t(event.state === 'reading' ? 'calendarSearchReading' : 'calendarSearchSearching')}</span><i/><i/><i/></div>
   : event.state === 'failed' ? <p className="th-calendar-search-error" role="status">{event.error || t('calendarSearchFailed')}</p>
   : count ? <><small className="th-calendar-search-count">{t('calendarSearchCount').replace('{count}', String(count))}</small><ul className="th-calendar-search-list">{event.items.map(item => <li key={item.id} data-search-item={item.id}><strong>{item.title}</strong><span>{item.start ? item.start + (item.end ? ' – ' + item.end : '') : t('calendarSearchTimeUnspecified')}</span>{item.location && <span>{item.location}</span>}{item.calendar && <em>{item.calendar}</em>}</li>)}</ul></>
   : <p className="th-calendar-search-empty" role="status">{t('calendarSearchEmpty')}</p>}
  <small className="th-calendar-search-mock">{t('calendarSearchMock')}</small>
 </section>
}

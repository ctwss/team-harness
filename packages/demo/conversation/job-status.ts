import type {JobStatus,JobGroupTraceItem,JobTraceItem} from '../model'
import type {Word} from '../i18n'
import type {IconName} from '../icons'

const labels:Record<JobStatus,Word>={pending:'jobPending',queued:'jobQueued',running:'jobWorking',paused:'jobPaused',succeeded:'doneTask',failed:'failed',stopped:'cancelled'}
const icons:Record<JobStatus,IconName>={pending:'loader',queued:'loader',running:'loader',paused:'pause',succeeded:'check',failed:'circleAlert',stopped:'ban'}
export function jobStatusWord(status:JobStatus):Word{return labels[status]}
export function jobStatusIcon(status:JobStatus):IconName{return icons[status]}
export function jobIsActive(status:JobStatus):boolean{return status==='pending'||status==='queued'||status==='running'||status==='paused'}
/** Only a fully loaded one-child group can render as that child's card. */
export function singleLoadedGroupJob(item:JobGroupTraceItem):JobTraceItem|undefined{return !item.loadState&&item.jobs.length===1?item.jobs[0]:undefined}
/** Group stopping is local only when every recorded child is available. */
export function jobGroupCanStop(item:JobGroupTraceItem):boolean{return !!item.identity&&item.stopAllowed===true&&!item.loadState&&item.parentStatus!=='failed'&&item.parentStatus!=='stopped'&&item.jobs.some(job=>jobIsActive(job.status))}
/** Queued, pending and running are live in the source child detail. */
export function jobIsWorking(status:JobStatus):boolean{return status==='pending'||status==='queued'||status==='running'}

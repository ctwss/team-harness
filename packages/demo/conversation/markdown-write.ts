import type {WorkTraceItem} from '../model'
import type {WorkTraceState} from './work-trace'
import {text,type Word} from '../i18n'

/** A file is a Markdown write only when the source event explicitly says so. */
export function markdownWriteView(item:Extract<WorkTraceItem,{type:'tool'}>,state:WorkTraceState){
 const output=item.output
 if(output?.kind!=='file'||output.presentation!=='markdown-write')return undefined
 const name=output.path?.split('/').filter(Boolean).at(-1)||text('markdownUntitled')
 const normalized=output.content.replace(/\r\n?/g,'\n').replace(/\n$/,'')
 const lines=output.content?normalized.split('\n').length:0
 const status:Word=item.status==='failed'||item.status==='running'&&state==='failed'?'markdownWriteFailed':item.status==='running'&&(state==='running'||state==='waiting')?'markdownWriting':item.status==='running'?'markdownWriteStopped':'markdownWritten'
 return {name,lines,status,path:output.path}
}

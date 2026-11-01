import type {Task} from '../model'
import {taskAttachmentDetail} from './attachment-reader'
import type {ConfigProjectFile} from './config-suggestion'

/** Open only a uniquely recorded reply file in this exact task attempt. */
export function configProjectFile(task:Task,entry:ConfigProjectFile){
 if(!entry.fileId)return undefined
 const detail=taskAttachmentDetail(task,{taskId:task.id,attempt:task.attempt,fileId:entry.fileId,origin:'reply'})
 return detail?.file.name===entry.name?detail.file:undefined
}

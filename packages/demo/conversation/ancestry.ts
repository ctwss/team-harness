import {conversationTask} from '../collaboration'
import type {Snapshot,Task} from '../model'

/** Follow the selected branch without pulling in reference projections. */
export function conversationTasks(data:Snapshot,id:string):Task[]{
 const turns:Task[]=[],seen=new Set<string>()
 let task=conversationTask(data,id)
 while(task&&!seen.has(task.id)){seen.add(task.id);turns.unshift(task);task=data.tasks.find(item=>item.id===task?.parentTaskId)}
 return turns
}

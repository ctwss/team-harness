import type {Task} from '../model'

/** Visible first-prompt times captured on 2026-10-30 in Asia/Hong_Kong, to the minute. */
const captured:Record<string,{prompt:string;at:number;lastAt:number;order:number;turns:number}>={
 'example-manus-long-knowledge':{prompt:'我们20人的产品团队想统一知识库，帮我从需求开始选型。',at:Date.UTC(2026,9,30,4,42),lastAt:Date.UTC(2026,9,30,4,47),order:4,turns:4},
 'example-manus-long-login':{prompt:'我们要排查登录问题，先帮我理解 OAuth，不要一开始就改代码。',at:Date.UTC(2026,9,30,4,44),lastAt:Date.UTC(2026,9,30,4,48),order:2,turns:4},
 'example-manus-long-release':{prompt:'为亲子猜猜准备一次小范围体验发布，从文章到交接都放在这条对话里。面向愿意饭后和孩子玩五分钟的家长，避免宣传教育效果。先准备文章初稿，不要发送、发布或连接外部账号。',at:Date.UTC(2026,9,30,4,45),lastAt:Date.UTC(2026,9,30,4,48),order:3,turns:3},
 'example-manus-long-business':{prompt:'帮我复盘10月经营表现，从数据核对开始，不要先下增长结论。以下全是虚构数据：自然渠道收入9月10000元、10月12000元；广告15000元、14000元；推荐10000元、12000元。先说明需要核对的口径，不要连接任何真实经营系统。',at:Date.UTC(2026,9,30,4,45),lastAt:Date.UTC(2026,9,30,4,49),order:1,turns:3},
 'example-manus-long-family':{prompt:'我想做一个亲子猜猜应用，帮我从想法做到可以体验的版本。面向4到6岁，晚饭后和家长一起玩，每次五分钟，不希望注册。先整理需求与验收条件，不要公开发布或连接外部账号。',at:Date.UTC(2026,9,30,4,46),lastAt:Date.UTC(2026,9,30,4,58),order:0,turns:4},
}

/** Original recent-list order applies only while all captured turns remain untouched. */
export function recordedHistoryActivity(first:Task|undefined,turns:readonly Task[]):{at:number;order:number}|undefined {
 if(!first)return
 const item=captured[first.id]
 if(!item||first.prompt!==item.prompt||first.recordedPromptAt!==item.at||turns.length!==item.turns)return
 const ids=new Set(Array.from({length:item.turns},(_,index)=>index?first.id+'-'+(index+1):first.id))
 if(turns.some(task=>task.attempt!==1||task.attemptHistory?.length||!ids.has(task.id)))return
 return {at:item.lastAt,order:item.order}
}

export function recordedPromptTime(task:Pick<Task,'id'|'prompt'>):number|undefined {
 const item=captured[task.id]
 return item?.prompt===task.prompt?item.at:undefined
}

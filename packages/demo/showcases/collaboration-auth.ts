import type {ShowcaseExample} from '../showcase-types'

// 协作授权与运行模式的历史示例：邀请、MCP 授权和定时任务确认全部是本机记录，
// 不连接真实协作组、MCP 服务或调度器。
const prefix='collaboration-auth'
const chat=(id:string,text:string)=>({id:prefix+':'+id,type:'chat' as const,text})

export const collaborationAuthConversation:ShowcaseExample={
 turns:[
  {
   key:'invite',startedOffset:0,duration:36000,bot:'designer',
   prompt:'下周要做上线走查，把李明和评审机器人邀请进来；这次协作状态也留在历史里，方便回看谁加入了。',
   answer:{text:'已记录两条邀请：你邀请李明加入此任务，李明随后邀请评审机器人加入群聊。两条都只是本地协作记录，不会创建真实群组或发送通知。'},
   contentStream:{schema:1,items:[
    chat('1:intro','我先记录这次走查的协作成员，再把邀请消息按发生顺序保留在本轮末尾。'),
    {id:prefix+':1:invite-liming',type:'collaboration-invite',inviter:'你',invitee:'李明',inviterIsSelf:true,inviteeKind:'user'},
    chat('1:mid','李明随后把评审机器人也加入群聊。'),
    {id:prefix+':1:invite-reviewer',type:'collaboration-invite',inviter:'李明',invitee:'评审机器人',inviteeKind:'agent'},
   ]},
   teamwork:true,
  },
  {
   key:'mcp-required',startedOffset:64000,duration:30000,bot:'developer',
   prompt:'Figma 设计资料连接器现在是什么状态？如果要求登录，就把需要登录的状态记录下来，等我来处理。',
   answer:{text:'Figma · 设计资料连接器当前需要登录。这里只记录“请登录后使用此连接器”的状态，不会打开真实 OAuth，也不会访问你的 Figma 账号。'},
   contentStream:{schema:1,items:[
    chat('2:intro','我读取连接器记录，发现 Figma 连接器还没有完成授权；本轮只保留需要登录的本地状态。'),
    {id:prefix+':2:mcp-required',type:'mcp-authorization',connectorId:'figma-design',connectorName:'Figma · 设计资料',status:'required',owner:true},
   ]},
  },
  {
   key:'mcp-completed',startedOffset:106000,duration:26000,bot:'developer',
   prompt:'Figma 的模拟登录完成了，记录成成功状态；不要连接真实账号。',
   answer:{text:'已记录 Figma · 设计资料连接器“登录成功（已记录）”。这是本地模拟状态，没有连接真实 Figma 服务。'},
   contentStream:{schema:1,items:[
    chat('3:intro','我把授权结果记录为成功，但不会请求真实 OAuth，也不会读取真实账号资料。'),
    {id:prefix+':3:mcp-completed',type:'mcp-authorization',connectorId:'figma-design',connectorName:'Figma · 设计资料',status:'completed',owner:true},
   ]},
  },
  {
   key:'mcp-failed',startedOffset:142000,duration:24000,bot:'reviewer',
   prompt:'再看一下分析连接器；如果上次授权失败，也保留失败状态，不要自动重试。',
   answer:{text:'分析连接器记录为“登录失败（已记录）”。本轮不会自动重试，也不会绕过连接器权限；需要时由你重新发起授权。'},
   contentStream:{schema:1,items:[
    chat('4:intro','我读取分析连接器的最近一次记录，保留失败状态作为历史证据。'),
    {id:prefix+':4:mcp-failed',type:'mcp-authorization',connectorId:'analytics-mcp',connectorName:'Analytics MCP',status:'failed',owner:true},
   ]},
  },
  {
   key:'schedule-mode',startedOffset:178000,duration:27000,bot:'developer',
   prompt:'把产品周会提醒改成需要我确认后再继续，别自动执行。',
   answer:{text:'定时任务的确认方式已设为“需要确认”。这条设置只在本地记录，不会创建真实定时任务，也不会在你确认前继续执行。'},
   contentStream:{schema:1,items:[
    chat('5:intro','我把周会提醒的自动继续方式改为需要确认，并保留“自动继续 / 需要确认”两种可选状态。'),
    {id:prefix+':5:schedule-mode',type:'schedule-mode-notice',scheduleId:prefix+':schedule:weekly-review',status:'pending',mode:'confirm',owner:true},
   ]},
  },
  {
   key:'trailing-invites',startedOffset:216000,duration:22000,bot:'designer',
   prompt:'最后把这次走查的协作状态收个尾，保留连续邀请的分组，方便从历史里回看。',
   answer:{text:'本轮收尾保留了最后一条邀请记录：你邀请李明加入任务。它会在末尾单独成组，不会和上面的 MCP 授权或定时任务状态混在一起。'},
   contentStream:{schema:1,items:[
    chat('6:intro','收尾时我把最后一条邀请放在末尾分组，前面的 MCP 授权和运行模式记录保持原顺序。'),
    {id:prefix+':6:invite-liming',type:'collaboration-invite',inviter:'你',invitee:'李明',inviterIsSelf:true,inviteeKind:'user'},
   ]},
  },
 ],
 discussion:'我看到 Figma 授权成功、分析连接器失败，周会提醒改成需要确认；这些状态都按本地记录回放即可。',
 messages:[{after:'invite',author:'李明',content:'评审机器人也加上吧，后面需要它帮忙看边界清单。'}],
 work:{revision:1,summary:'协作授权与运行模式走查',items:['邀请协作者','检查 MCP 授权状态','设置定时任务确认方式','保留末尾邀请分组']},
}

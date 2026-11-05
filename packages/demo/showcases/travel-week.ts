import type {ShowcaseExample} from '../showcase-types'
import type {WorkTraceItem} from '../model'
import type {CalendarCardEvent,CalendarSearchEvent,CalendarFields} from '../conversation/calendar-cards'
import type {MeetingRecordEvent} from '../conversation/meeting-record'
import type {SessionEvent} from '../conversation/session-events'

// A fictional scheduling week: a two-day client trip, the weekly product
// review, its minutes and one reminder. Nothing here connects to a real
// calendar, notification service or recording device; every operation is a
// local simulation, so the copy says 模拟 before it claims anything happened.
const prefix='travel-week'
const chat=(id:string,text:string):{id:string;type:'chat';text:string}=>({id:prefix+':'+id,type:'chat',text})

const travelRequirements:CalendarFields={title:'云港出差 · 澜川科技需求评审',startDate:'2026-11-10',startTime:'09:30',endDate:'2026-11-10',endTime:'17:30',timeZone:'Asia/Shanghai',allDay:false,attendees:'我、林岚（产品）、陈蔓（澜川科技）、周启（澜川科技）',location:'云港 · 环湖国际会展中心 B 座 2 层 · 海桐厅',description:'上午对齐需求清单，下午现场走查；午休 12:00–13:30，会议室由客户安排。需带需求文档与上一阶段验收记录。'}
const travelSignoff:CalendarFields={title:'云港出差 · 现场验收与返程',startDate:'2026-11-11',startTime:'10:00',endDate:'2026-11-11',endTime:'16:00',timeZone:'Asia/Shanghai',allDay:false,attendees:'我、林岚（产品）、陈蔓（澜川科技）',location:'云港 · 澜川科技 3 号楼洽谈区',description:'10:00 验收上一阶段交付，16:00 结束后返程；车次 18:05，预留 40 分钟到站。'}
const weeklyReview:CalendarFields={title:'产品周会 · 第 46 周',startDate:'2026-11-12',startTime:'10:00',endDate:'2026-11-12',endTime:'11:00',timeZone:'Asia/Shanghai',allDay:false,repeat:{frequency:'weekly',interval:1,weekdays:[4],endType:'never'},attendees:'我、Aria、Nova、Atlas、林岚、赵沐',location:'A 座 12 层 · 晨星会议室（6 人）',meetingLink:'https://meet.example.invalid/travel-week-3-card-weekly',description:'议程：出差结论同步、指标回顾、下阶段排期；需要投影和白板，会后 10 分钟内出纪要。'}

const monthlyReview:CalendarFields={title:'月度复盘 · 交付质量（每月 15 日）',startDate:'2026-11-15',startTime:'14:00',endDate:'2026-11-15',endTime:'15:00',timeZone:'Asia/Shanghai',allDay:false,repeat:{frequency:'monthly',interval:1,weekdays:[],endType:'after',endCount:3,monthDay:15},attendees:'我、Aria、Nova',location:'B 座 8 层 · 云杉会议室（12 人）',description:'每月 15 日复盘交付质量与客户反馈，共 3 次；规则只在本地模拟，不写入任何真实日历。'}

const weekSearch:CalendarSearchEvent={id:prefix+':2:calendar-search',type:'calendar-search',provider:'google-calendar',state:'done',query:'下周 客户 澜川科技 会议室',items:[
 {id:prefix+':2:search-contract',title:'澜川科技 · 合同与预算确认',start:'2026-11-09 10:00',end:'2026-11-09 11:00',location:'线上会议',calendar:'工作日历'},
 {id:prefix+':2:search-briefing',title:'澜川科技 · 需求背景同步',start:'2026-11-09 15:00',end:'2026-11-09 16:00',location:'线上会议',calendar:'工作日历'},
 {id:prefix+':2:search-capacity',title:'存储扩容评审',start:'2026-11-12 14:00',end:'2026-11-12 16:00',location:'A 座 12 层 · 晨星会议室',calendar:'工作日历'},
 {id:prefix+':2:search-success',title:'客户成功双周会',start:'2026-11-13 10:00',end:'2026-11-13 10:45',location:'线上会议',calendar:'团队日历'},
]}

const createWeek:CalendarCardEvent={id:prefix+':3:calendar-create',type:'calendar-cards',provider:'google-calendar',operation:'create',accountName:'工作日历（演示）',cards:[
 {id:prefix+':3:card-review',status:'confirmed',fields:travelRequirements},
 {id:prefix+':3:card-signoff',status:'confirmed',fields:travelSignoff},
 {id:prefix+':3:card-weekly',status:'confirmed',fields:weeklyReview},
 {id:prefix+':3:card-monthly',status:'confirmed',fields:monthlyReview},
]}

const adjustWeek:CalendarCardEvent={id:prefix+':4:calendar-update',type:'calendar-cards',provider:'google-calendar',operation:'update',accountName:'工作日历（演示）',cards:[
 {id:prefix+':4:card-review',status:'confirmed',original:travelRequirements,fields:{...travelRequirements,startTime:'13:30',endTime:'18:30',description:'客户把现场评审推到下午：13:30 对齐需求清单，15:00 现场走查，18:30 结束；会议室由客户安排。'}},
 {id:prefix+':4:card-signoff',status:'confirmed',original:travelSignoff,fields:{...travelSignoff,startTime:'09:30',endTime:'15:00',description:'09:30 验收上一阶段交付，15:00 结束后直接返程；车次提前到 16:20。'}},
 {id:prefix+':4:card-weekly',status:'confirmed',original:weeklyReview,fields:{...weeklyReview,startTime:'16:30',endTime:'17:30',description:'议程不变，顺延到存储扩容评审之后：出差结论同步、指标回顾、下阶段排期。会后 10 分钟内出纪要。'}},
]}

const weekMinutes:MeetingRecordEvent={id:prefix+':5:meeting-record',type:'meeting-record',sessionId:prefix+':meeting:week-46',status:'minutes',durationSeconds:3182,maxDurationSeconds:5400,soundDetected:true,visualizerHeights:[3,7,12,18,9,15,21,6,11,17,8,14,20,5,10,16,22,7,13,19],transcript:'参与人：我、Aria、Nova、Atlas、林岚、赵沐（6 人）。时长 53 分 02 秒。\n\n验收结论：澜川科技确认第一阶段 12 个需求点全部通过；“批量导出”在 5000 条以上时超时，列为待修项，不阻塞验收单签署。\n\n遗留问题：导出性能、移动端离线提示文案、客户现场弱网下的重试策略。\n\n下一步排期：11 月 16 日前完成导出优化与回归；11 月 18 日与客户确认验收单；11 月 20 日输出第二阶段方案草案。'}

const reminderTool:WorkTraceItem={id:prefix+':6:schedule-reminder',type:'tool',tool:'schedule',title:'创建出差前检查提醒',status:'succeeded',output:{kind:'schedule',placement:'reply',uid:prefix+':schedule:pre-trip-check',name:'出差前一天 18:00 检查车次与材料',detail:'确认车次与座位、客户联系人电话、演示材料与备份 U 盘；出差前一天 18:00 提醒一次，并在周会前汇总一次进展。',snapshot:{owner:true,status:'active',repeat:'每个工作日 18:00 检查，出差前一天触发',nextRun:'2026-11-09 18:00',timezone:'Asia/Shanghai',autoApprove:false}}}

const scheduleModeNotice:SessionEvent={id:prefix+':6:schedule-mode',type:'schedule-mode-notice',scheduleId:prefix+':schedule:pre-trip-check',status:'pending',mode:'confirm',owner:true}

export const travelWeekConversation:ShowcaseExample={turns:[
 {
  key:'intake',startedOffset:0,duration:46000,bot:'designer',
  prompt:'下周要去云港对接客户“澜川科技”，周二、周三两天。帮我把出差行程排进日历，另外下周四的产品周会要一间能坐六人的会议室；先看现有安排，再一并定下来。',
  answer:{text:'先把时间约束理清了：下周二上午到云港，周二全天做需求评审，周三下午返程；下周四的产品周会需要 6 人会议室，还要避开已被占用的时段。\n\n接下来我会检索下周与客户相关的会议，再把这三条日程写进日历。日历操作只在本地模拟，不连接也不修改真实日历。'},
  contentStream:{schema:1,items:[
   chat('1:chat-intro','收到。我按“出差两天 + 周四周会”两组来排，先把会议室占用和已有客户会议查清楚，避免撞时间。'),
   chat('1:chat-plan','行程约束记下了：周二 09:30 到云港、周二全天现场评审、周三 16:00 后返程；周会固定周四，参与人 6 位，需要投影和白板。'),
  ]},
 },
 {
  key:'search',startedOffset:52000,duration:38000,bot:'developer',
  prompt:'先查一下下周和客户相关的会议，特别注意周四有没有占用晨星会议室的安排。',
  answer:{text:'查到 4 条相关日程：\n\n- 11 月 9 日 10:00 澜川科技 · 合同与预算确认（线上）\n- 11 月 9 日 15:00 澜川科技 · 需求背景同步（线上）\n- 11 月 12 日 14:00–16:00 存储扩容评审，占用 A 座 12 层晨星会议室\n- 11 月 13 日 10:00 客户成功双周会（线上）\n\n所以周四的周会要避开 14:00–16:00。我先把周会放在周四上午 10:00；两场客户电话会都在周一，不和出差冲突。'},
  contentStream:{schema:1,items:[
   chat('2:chat-intro','我先读一遍下周的日历，把客户相关的会议和会议室占用一起列出来。'),
   weekSearch,
   chat('2:chat-result','周四 14:00–16:00 晨星会议室已被“存储扩容评审”占用，周会只能放上午或 16:00 之后；周一那两场客户电话会与出差时间不冲突。'),
  ]},
 },
 {
  key:'create',startedOffset:96000,duration:126000,bot:'developer',
  milestone:{title:'云港出差与周会已排期',summary:'三条日程已写入模拟日历：两天出差加上周四的产品周会，6 人会议室按周四时段预留。'},
  prompt:'按查到的占用情况排：周二 09:30 到云港做需求评审，周三做现场验收后返程，周四 10:00 开产品周会，用晨星会议室。',
  answer:{text:'已排好四条日程（仅本地模拟）：\n\n- **云港出差 · 澜川科技需求评审**：11 月 10 日 09:30–17:30，云港 · 环湖国际会展中心 B 座 2 层海桐厅\n- **云港出差 · 现场验收与返程**：11 月 11 日 10:00–16:00，云港 · 澜川科技 3 号楼洽谈区\n- **产品周会 · 第 46 周**：11 月 12 日 10:00–11:00，A 座 12 层晨星会议室（6 人），每周四重复\n- **月度复盘 · 交付质量**：11 月 15 日 14:00–15:00，B 座 8 层云杉会议室（12 人），每月 15 日重复、共 3 次\n\n四条都避开了已占用的时段。客户一旦改期，把新时间告诉我，我再逐条调整。'},
  contentStream:{schema:1,items:[
   chat('3:chat-intro','三处时间都不冲突，我按你给的时段写入：出差两条用现场地址，周会固定在周四 10:00 并预留 6 人会议室；月度复盘按每月 15 日排到云杉会议室。'),
   createWeek,
   chat('3:chat-done','四条日程已按模拟确认写入：不占用周一两场客户电话会，也不影响周四 14:00 的存储扩容评审。'),
  ]},
 },
 {
  key:'adjust',startedOffset:262000,duration:104000,bot:'developer',
  prompt:'客户把现场评审推到周二 13:30，周三返程提前到 15:00；周四上午有客户电话会，周会挪到 16:30，地点不变。',
  answer:{text:'已按新时间调整三条日程（模拟修改）：\n\n- 需求评审：11 月 10 日 09:30–17:30 → **13:30–18:30**\n- 现场验收与返程：11 月 11 日 10:00–16:00 → **09:30–15:00**，返程车次改到 16:20\n- 产品周会：11 月 12 日 10:00–11:00 → **16:30–17:30**，仍在 A 座 12 层晨星会议室\n\n周会前的 14:00–16:00 依然是存储扩容评审，两场会议不重叠；周会顺延后仍保留了 6 人会议室。'},
  contentStream:{schema:1,items:[
   chat('4:chat-intro','我按新时间改这三条：评审整体后移，验收压缩到 15:00 前出发，周会顺延到扩容评审结束之后。'),
   adjustWeek,
   chat('4:chat-done','周二上午空出来了，可以留在酒店整理需求清单；周四 16:30 的周会刚好接在扩容评审之后，会议室不用换。'),
  ]},
 },
 {
  key:'minutes',startedOffset:372000,duration:132000,bot:'designer',
  milestone:{title:'周会纪要已整理',summary:'53 分钟的周会已生成纪要与文字稿：客户验收结论、三项遗留问题和 11 月 16 日、18 日、20 日三个排期节点。'},
  prompt:'周会开完了，把纪要整理一下，重点是客户验收结论和下一步排期。',
  answer:{text:'会议纪要（11 月 12 日 16:30–17:30，6 人，53 分钟）：\n\n**验收结论**\n- 澜川科技第一阶段 12 个需求点全部通过。\n- “批量导出”在 5000 条以上时超时，列为待修项，不阻塞验收单签署。\n\n**遗留问题**\n- 导出性能、移动端离线提示文案、客户现场弱网下的重试策略。\n\n**下一步排期**\n- 11 月 16 日前完成导出优化与回归。\n- 11 月 18 日与客户确认验收单。\n- 11 月 20 日输出第二阶段方案草案。\n\n文字稿和要点只保存在本机，没有上传到任何服务。'},
  contentStream:{schema:1,items:[
   chat('5:chat-intro','我把会议文字稿按“验收结论”“遗留问题”“下一步排期”整理成纪要，参与人和时长也一并记录。'),
   weekMinutes,
  ]},
 },
 {
  key:'reminder',startedOffset:520000,duration:82000,bot:'developer',
  prompt:'帮我设个提醒：以后出差前一天提醒我确认车次和材料；这周的日程先不要自动写入，改动要我先确认。',
  answer:{text:'提醒和写入方式都设好了（本地模拟）：\n\n- **提醒**：出差前一天 18:00 检查车次与座位、客户联系人、演示材料和备份 U 盘；下一次触发是 11 月 9 日 18:00（Asia/Shanghai）。\n- **写入方式**：本周日程已切到只读模式，任何新增或修改都会先请你确认。\n\n出差与周会这条线到此收尾：行程、周会、纪要和提醒都已记录，日历与通知均为本地模拟。'},
  contentStream:{schema:1,items:[
   chat('6:chat-intro','我把提醒设成“出差前一天 18:00 检查车次和材料”，并把本周日程切到需要确认的写入方式。'),
   reminderTool,
   scheduleModeNotice,
   chat('6:chat-close','本周日程现在是只读的，我写入或调整前会先向你确认；提醒只在本机记录，不会真的发出通知。'),
   {id:'travel-week:6:next',type:'new-task-suggestion',title:'创建出差前检查清单',prompt:'把车次、客户联系人、演示材料和备份 U 盘整理成一份出差前检查清单。',reason:'提醒只能提示时间，检查项仍需要一份可勾选的清单。'},
  ]},
 },
]}

import type {ShowcaseExample} from '../showcase-types'

// 客户邮件跟进的本地示例：连接器、检索结果和草稿都是本机演示数据，
// 不连接真实邮箱、不发送邮件，外部域名统一使用 example.com。
const prefix='customer-email'

export const customerEmailConversation:ShowcaseExample={turns:[
 {
  key:'intake',startedAt:Date.UTC(2026,10,4,1,12),duration:42000,bot:'designer',
  prompt:'客户成功组这周要跟进上周没回复的邮件。先确认这个工作区能读取哪些邮件，再帮我起草回复；不要连接真实邮箱，也不要真的发出去。',
  answer:{text:'收到。这一轮我会先确认邮件连接器的能力，再整理上周未回复的客户邮件，然后分别起草一封回复和一封新邮件。\n\n演示环境里的邮箱是本地示例：读取、检索和保存草稿都在本机完成，不会连接真实邮箱，也不会发出任何邮件。'},
  contentStream:{schema:1,items:[
   {id:prefix+':1:intro',type:'chat',text:'我先确认可用的邮件连接器，再按“待跟进清单 → 回复草稿 → 新邮件草稿”的顺序整理；所有内容只保存在本地示例，不会连接真实邮箱，也不会发出邮件。'},
  ]},
 },
 {
  key:'inspect',startedAt:Date.UTC(2026,10,4,1,15),duration:58000,bot:'developer',
  prompt:'先检查邮件连接器的状态和权限，再把上周还没回复的客户邮件列出来。',
  answer:{text:'连接器检查完成：Gmail 连接器已启用，账号 **ops@example.com**，可用能力是搜索邮件、读取正文、创建草稿；**缺少 gmail.send 权限**，所以本轮只能保存草稿，不能发送。\n\n检索到 3 封上周未回复的客户邮件：\n\n1. 林梅 · 11 月首批交付排期确认\n2. 陈宇 · 演示环境无法登录\n3. 王琪 · 发票抬头需要补充税号\n\n建议先回林梅的排期邮件，再给陈宇写一封新邮件说明演示环境已恢复。'},
  contentStream:{schema:1,items:[
   {id:prefix+':2:intro',type:'chat',text:'我先读取 Gmail 连接器的能力与权限，再检索上周未回复的客户邮件；只读取本地示例数据。'},
   {id:prefix+':2:connector',type:'connector-inspection',connectors:[
    {id:prefix+':connector:gmail',name:'Gmail · 客户成功组',kind:'app',enabled:true,
     description:'账号 ops@example.com；已授权搜索邮件、读取正文和创建草稿，缺少 gmail.send（发送邮件）权限。',
     tools:{status:'available',items:[
      {name:'搜索邮件',description:'按发件人、时间与标签检索本地示例邮件'},
      {name:'读取邮件正文',description:'读取会话内容，用于整理跟进要点'},
      {name:'创建草稿',description:'在本地示例邮箱中保存草稿，不会发送'},
     ]},
     secrets:{status:'unavailable',items:[]}},
   ]},
   {id:prefix+':2:config',type:'config-suggestion',proposalId:'customer-email-config',sessionType:'non-project',owner:true,status:'pending',scope:'task',
    connectors:[{uid:'gmail-customer-success',name:'Gmail · 客户成功组',suggestion:'enable',installed:true,canToggle:true,selected:true,accounts:[{id:'ops-example',name:'ops@example.com',selected:true}]}],
    changes:[{id:'customer-email-signature',kind:'update',name:'默认署名改为“客户成功组”',selected:true}]},
   {id:prefix+':2:mail-search',type:'tool',tool:'integration',title:'搜索上周未回复的客户邮件',status:'succeeded',
    output:{kind:'integration',provider:'gmail',operation:'search',results:[
     {kind:'mail',id:'lin-mei-schedule',subject:'11 月首批交付排期确认',from:'lin.mei@example.com',to:'ops@example.com',date:'2026-10-27',snippet:'我们内部还在评估 11 月的上线窗口，想确认首批交付能否提前一周……'},
     {kind:'mail',id:'chen-yu-demo',subject:'演示环境无法登录',from:'chen.yu@example.com',to:'ops@example.com',date:'2026-10-28',snippet:'今天上午开始演示环境一直提示登录失效，方便帮忙看一下吗？'},
     {kind:'mail',id:'wang-qi-invoice',subject:'发票抬头需要补充税号',from:'wang.qi@example.com',to:'ops@example.com',date:'2026-10-29',snippet:'财务说发票抬头缺少税号，麻烦补充后重新开具。'},
    ]}},
  ]},
 },
 {
  key:'reply-draft',startedAt:Date.UTC(2026,10,4,1,18),duration:47000,bot:'developer',
  prompt:'先回林梅那封，主题沿用原邮件，给出两个可选交付时间，语气客气但把下一步说清楚。',
  answer:{text:'回复草稿已保存（未发送）：收件人 lin.mei@example.com，主题 **Re: 11 月首批交付排期确认**，正文先为回复偏晚致歉，再给出两个交付窗口，并请她在本周五前确认。\n\n草稿保存在本地示例邮箱，确认后再决定是否发送。'},
  contentStream:{schema:1,items:[
   {id:prefix+':3:intro',type:'chat',text:'我会沿用原主题并加上 Re:，先为回复偏晚致歉，再给出两个可选交付窗口，请她本周五前确认；草稿保存后仍可在卡片里修改。'},
   {id:prefix+':3:drafts',type:'email-drafts',provider:'gmail',accountName:'客户成功组 · ops@example.com',drafts:[
    {id:prefix+':draft:lin-mei-reply',status:'saved',to:'lin.mei@example.com',cc:'',bcc:'',
     subject:'Re: 11 月首批交付排期确认',
     body:'林梅您好：\n\n感谢您在上周的来信，抱歉回复晚了。关于 11 月首批交付，我们可以在下面两个窗口中选择：\n\n1. 11 月 12 日（周四）交付首批清单，11 月 19 日完成验收；\n2. 11 月 15 日（周日）交付，11 月 21 日完成验收。\n\n如果这两个时间都不合适，请告诉我们更合适的窗口，我们再按您的时间调整。为便于内部排期，希望能在本周五前收到确认。\n\n祝好\n客户成功组',
     attachments:[]},
   ]},
  ]},
 },
 {
  key:'new-draft',startedAt:Date.UTC(2026,10,4,1,22),duration:51000,bot:'designer',
  prompt:'再给陈宇写一封新邮件，说明演示环境已经恢复、问题定位到哪，以及今天下午的安排。',
  answer:{text:'新邮件草稿已保存（未发送）：收件人 chen.yu@example.com，抄送 ops-lead@example.com，主题是 **演示环境已恢复：登录问题说明与今天下午的安排**，正文说明登录已恢复、原因定位到会话提前失效，并列出今天下午的三步安排。\n\n两封草稿都保存在本地示例邮箱，随时可以修改或删除。'},
  contentStream:{schema:1,items:[
   {id:prefix+':4:intro',type:'chat',text:'这封是新邮件，不复用旧会话；我会写清已恢复的状态、原因说明和今天下午的验证安排。'},
   {id:prefix+':4:drafts',type:'email-drafts',provider:'gmail',accountName:'客户成功组 · ops@example.com',drafts:[
    {id:prefix+':draft:chen-yu-recovery',status:'saved',to:'chen.yu@example.com',cc:'ops-lead@example.com',bcc:'',
     subject:'演示环境已恢复：登录问题说明与今天下午的安排',
     body:'陈宇您好：\n\n感谢您昨天反馈的问题。演示环境的登录已经恢复，原因是演示账号的会话在昨晚的例行重启后提前失效，数据没有丢失。\n\n今天下午的安排：\n\n1. 14:00 前在您的账号上重新生成一次演示凭证；\n2. 14:30 邀请您和同事做一次 20 分钟的回归验证；\n3. 验证通过后，把这次问题的处理记录同步给您的对接人。\n\n如果时间需要调整，回复本邮件即可。\n\n客户成功组',
     attachments:[]},
   ]},
  ]},
 },
 {
  key:'invoice-draft',startedAt:Date.UTC(2026,10,4,1,24),duration:43000,bot:'developer',
  prompt:'王琪那封发票邮件也一起起草：收件人加上财务同事，附件先附上营业执照扫描件和开票信息确认表，其中一份可能要等上传完成才能发。',
  answer:{text:'发票邮件草稿已起草（未发送）：收件人 wang.qi@example.com、finance@example.com，抄送 ops@example.com，主题 **发票抬头补充：营业执照与开票信息确认**。公司税号已按您提供的资料填入正文，请财务同事核对后再保存。\n\n附件状态：营业执照扫描件正在本地模拟上传（50%），开票信息确认表上传失败、可模拟重试；在上传完成前发送按钮会被拦截。全部只保存在本地示例，不会上传文件或发出邮件。'},
  contentStream:{schema:1,items:[
   {id:prefix+':4b:intro',type:'chat',text:'这封是给王琪的发票补充邮件，我会同时加上财务同事，附件一份上传中、一份失败可重试；上传完成前不能发送。'},
   {id:prefix+':4b:drafts',type:'email-drafts',provider:'gmail',accountName:'客户成功组 · ops@example.com',drafts:[
    {id:prefix+':draft:wang-qi-invoice',status:'editing',to:'wang.qi@example.com, finance@example.com',cc:'ops@example.com',bcc:'',
     subject:'发票抬头补充：营业执照与开票信息确认',
     body:'王琪您好：\n\n按财务的意见，发票抬头补充如下信息，请核对后重新开具：\n\n- 公司名称：澜川科技有限公司\n- 纳税人识别号：91330100DEMO2026001（本地示例）\n\n营业执照扫描件与开票信息确认表已作为附件附上，其中一份仍在上传，上传完成后再请您确认。\n\n客户成功组',
     attachments:[
      {id:prefix+':file:license',name:'营业执照扫描件.pdf',size:204800,type:'application/pdf',upload:{status:'uploading',progress:50}},
      {id:prefix+':file:invoice-form',name:'开票信息确认表.xlsx',size:51200,type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',upload:{status:'error',error:'本地模拟上传失败，请重试'}},
     ]},
   ]},
  ]},
 },
 {
  key:'sync-notice',startedAt:Date.UTC(2026,10,4,1,26),duration:36000,bot:'reviewer',
  prompt:'同步一下邮件状态，如果连接有问题就直接说明，不要自己重试。',
  answer:{text:'邮件同步暂时不可用：Gmail 连接器的授权已过期，本轮无法继续读取或检索邮件。\n\n已经保存的两封草稿仍在本地示例中，不受影响。恢复同步需要您重新授权 Gmail 连接器，我不会自行重试，也不会改用其他邮箱。'},
  contentStream:{schema:1,items:[
   {id:prefix+':5:intro',type:'chat',text:'我先核对邮件同步是否可用；如果需要重新授权，我会停在这里等您确认，不会自行重试。'},
   {id:prefix+':5:sync-notice',type:'service-notice',kind:'connector-expired',connector:{uid:prefix+':connector:gmail',name:'Gmail',installed:true},owner:true},
  ]},
 },
 {
  key:'authorization',startedAt:Date.UTC(2026,10,4,1,29),duration:44000,bot:'designer',
  prompt:'那就先把这台设备的授权恢复，再把这一轮准备好的内容整理成小结给我。',
  answer:{text:'本轮小结：\n\n- 连接器：Gmail 已启用，账号 ops@example.com，可搜索、读取正文、创建草稿；缺少 gmail.send 权限，两封邮件都只保存为草稿。\n- 回复草稿：林梅 · Re: 11 月首批交付排期确认，给出两个交付窗口，请她本周五前确认。\n- 新邮件草稿：陈宇 · 演示环境已恢复，说明原因并安排今天下午的回归验证。\n- 待处理：王琪的发票税号邮件，等排期确认后再补。\n\n邮件同步还需要重新授权 Gmail 连接器；这台设备的客户端授权也待恢复，在下方卡片确认后即可继续。'},
  contentStream:{schema:1,items:[
   {id:prefix+':6:intro',type:'chat',text:'我先请求恢复这台设备的客户端授权，再汇总本轮已完成的内容和待办；所有操作仍只作用于本地示例。'},
   {id:prefix+':6:answer',type:'answer'},
   {id:prefix+':6:authorization',type:'client-authorization',requestId:prefix+':request:workstation',
    message:'对“演示工作站”的客户端授权已过期，本轮结束时需要重新确认；这台设备的绑定仍然有效，可在下方卡片直接恢复。',
    targetDevice:'演示工作站（workstation）',status:'required',owner:true,bindingValid:true},
  ]},
 },
]}

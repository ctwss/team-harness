import type {ShowcaseExample} from '../showcase-types'
import type {WorkTraceItem} from '../model'

// Local simulation of a launch-and-settlement review. Payment, store, social and
// video steps never reach a provider; every hostname stays on example.com.
const prefix='launch-settlement'
const chat=(id:string,text:string):WorkTraceItem=>({id:prefix+':'+id,type:'chat',text})
const summary=(id:string,title:string):WorkTraceItem=>({id:prefix+':'+id,type:'tool',tool:'file',title,status:'succeeded',summaryOnly:true})
const job=(id:string,title:string,durationSeconds:number,agent:string):WorkTraceItem=>({
 id:prefix+':'+id,type:'job',jobId:prefix+':job:'+id,kind:'agent',title,agent,status:'succeeded',durationSeconds,
 detail:'本地模拟：仅记录任务名称、耗时与状态，未采集该子任务面板的完整内容。',
})

export const launchSettlementConversation:ShowcaseExample={turns:[
 {
  key:'plan',startedAt:Date.UTC(2026,10,3,1,10),duration:186000,bot:'designer',
  prompt:'11 月 6 日要上线「上线与结算审核」体验版。请先排一版上线计划：预算与结算审批、素材与短片、社媒发布、旧商品下架、收尾归档，并标清哪些环节是本地模拟。',
  answer:{text:'上线计划已排成五段：预算与结算、素材与短片、社媒发布、旧商品下架、收尾归档。\n\n结算只保留一条本地付款记录；短片方案和发布确认留到收尾时一起决定。支付、商城和社媒都用 example.com 域名做本地模拟，不连接真实服务，也不会真的扣款或发布。'},
  contentStream:{schema:1,items:[
   chat('1:intro','我按五段来排：预算与结算、素材与短片、社媒发布、旧商品下架、收尾归档。付款、商城和社媒全部是本地模拟，不连接真实服务。'),
   summary('1:scan','读取了 2 个文件 · 已运行 1 个命令'),
   job('1:budget','梳理上线预算口径与结算审批链',96,'Aria · 产品与设计'),
   job('1:checklist','生成上线检查清单（素材、发布、下架）',73,'Aria · 产品与设计'),
   chat('1:progress','预算口径与检查清单已对齐：结算只在演示里走一条已批准的付款记录，素材先出短片方案。'),
   summary('1:plan-file','编辑了 1 个文件'),
  ]},
 },
 {
  key:'settlement',startedAt:Date.UTC(2026,10,3,2,5),duration:96000,bot:'developer',
  prompt:'结算这步落地：把上线环境托管和结算对账服务合成一笔付款请求，人民币 4,860.00，用途写清楚，审批状态记成已批准，方便我在演示里核对金额和审批结果。',
  answer:{text:'已记录一笔本地付款请求：向「示例云服务（example.com）」支付 ¥4,860.00，包含上线环境托管与结算对账两项，币种人民币，审批状态为已批准。\n\n这是本地模拟记录，没有连接支付渠道，也不会发生真实扣款。'},
  contentStream:{schema:1,items:[
   chat('2:intro','我先对照预算表核对金额和币种，再把这一笔结算记成已批准的本地付款记录。'),
   {id:prefix+':2:payment',type:'payment-request',requestId:'settle-2026-11-launch',status:'approved',merchant:'示例云服务（example.com）',details:{currency:'CNY',amountMinor:486000,items:[{name:'上线环境托管 · 2026 年 11 月',quantity:1},{name:'结算对账服务 · 上线审核',quantity:1}],paymentMethod:'团队虚拟卡 ····0427'}},
   summary('2:reconcile','已运行 2 个命令 · 读取了 1 个文件'),
   chat('2:progress','两项合计 ¥4,860.00，与预算表一致；币种人民币，审批人已记录，状态为已批准。'),
  ]},
 },
 {
  key:'assets',startedAt:Date.UTC(2026,10,3,3,20),duration:143000,bot:'designer',
  prompt:'素材这边出方案：15 秒上线短片的分镜、字幕和竖版/横版清单。生成与确认留到收尾一起定，现在先别真的生成。',
  answer:{text:'短片方案已就绪：15 秒竖版用于社媒，横版用于项目页，分镜按「预算—审批—发布」三段展开，字幕各 12 字以内。\n\n目前只有分镜、字幕和素材清单，素材是占位文件名；是否生成、用哪种版本，留到收尾时由你确认。'},
  contentStream:{schema:1,items:[
   chat('3:intro','我先把短片拆成分镜和字幕，再给出竖版、横版两种尺寸的素材清单；生成动作留到收尾。'),
   job('3:storyboard','编写 15 秒上线短片分镜与字幕',88,'Aria · 产品与设计'),
   job('3:assets','整理竖版与横版素材清单（含占位）',52,'Aria · 产品与设计'),
   summary('3:assets-file','编辑了 2 个文件'),
   chat('3:progress','分镜 3 段、字幕 3 条已定稿；素材清单里只有占位文件名，没有导出真实视频。'),
  ]},
 },
 {
  key:'social',startedAt:Date.UTC(2026,10,3,5,40),duration:208000,bot:'developer',
  prompt:'社媒部分：先检索一批虚构的创作者资料用于短片合作对接，再把上线文案和封面做成一条模拟发布，不要真的发出去。',
  answer:{text:'检索到 3 位虚构创作者，其中一位的作品封面可直接用作占位；上线文案与封面已整理，并在本地模拟为「已模拟发布」。\n\n没有连接任何社媒平台，账号、联系方式和链接都指向 example.com 的演示占位。'},
  contentStream:{schema:1,items:[
   chat('4:intro','我先检索虚构创作者资料，再把上线文案和封面按本地模拟发布处理。'),
   {id:prefix+':4:search',type:'social-search',source:'creator-search',query:'上线短片 合作创作者',status:'succeeded',total:124,results:[
    {id:'creator-demo-1',name:'林舟 · 短片导演（演示数据）',description:'擅长 15 秒产品短片与竖版剪辑，作品均为演示占位。',metrics:'粉丝 8.2 万 · 互动率 4.6%',contact:'linzhou@example.com',media:{id:prefix+':4:search-cover',name:'creator-showreel-cover.png',size:842000,type:'image/png'}},
    {id:'creator-demo-2',name:'南屿工作室（演示数据）',description:'承接脚本与分镜，按上线节点交付。',metrics:'合作项目 12 · 平均交付 5 天',contact:'nanyu@example.com'},
    {id:'creator-demo-3',name:'句点动画（演示数据）',description:'擅长度量数据类动画，可复用结算流程图形。',metrics:'作品 24 · 完播率 61%',contact:'judian@example.com'},
   ]},
   {id:prefix+':4:post',type:'social-post',actionId:'launch-post-1106',postType:'post',username:'settle_demo_studio',caption:'上线与结算审核走完最后一轮清单：预算口径、付款记录、素材节奏都已对齐。这是本地模拟内容，不指向真实账号。',media:[{id:prefix+':4:post-cover',name:'launch-cover.png',size:1280000,type:'image/png'}],status:'simulated-published',owner:true},
   {id:prefix+':4:addon',type:'addon-notice',addonId:'social-publisher',addonName:'社媒发布助手',message:'当前工作区未安装该插件；本地演示只记录通知，不加载插件，也不连接社媒平台。'},
   summary('4:publish','已运行 3 个命令 · 浏览了 1 个页面'),
   chat('4:progress','文案与封面已就位，状态记为「已模拟发布」；检索结果和发布内容都只存在本地演示数据里。'),
  ]},
 },
 {
  key:'delist',startedAt:Date.UTC(2026,10,3,7,15),duration:112000,bot:'reviewer',
  prompt:'上线前把旧版「结算审核 · 演示版」商品从演示店铺下架，保留库存和集合记录，并复核下架后的商品列表。',
  answer:{text:'旧版「结算审核 · 演示版」已记为本地下架：商品从演示店铺的展示列表移除，库存与集合记录保留，复核后列表里不再出现该商品。\n\n整个操作只发生在本地模拟店铺，没有连接真实商店，也没有删除任何真实数据。'},
  contentStream:{schema:1,items:[
   chat('5:intro','我先确认要下架的是旧版演示商品，再记录下架结果并复核商品列表。'),
   {id:prefix+':5:store-delete',type:'shopify-delete',actionId:'store-delete-0912',operation:'product',title:'下架旧版「结算审核 · 演示版」商品',account:'demo-store.example',details:['商品：结算审核 · 演示版（SKU DEMO-0091）','处理方式：从演示店铺展示列表移除，库存与集合记录保留','关联集合：上线筹备','数据来源：本地模拟店铺，未连接真实服务'],status:'accepted'},
   job('5:recheck','复核下架后的商品列表与集合',61,'Atlas · 代码与交付审核'),
   summary('5:list','已运行 1 个命令 · 读取了 1 个文件'),
   chat('5:progress','复核通过：旧商品已不在展示列表，库存与集合记录仍在，其余商品数量与上线清单一致。'),
  ]},
 },
 {
  key:'wrap',startedAt:Date.UTC(2026,10,4,1,30),duration:132000,bot:'reviewer',
  prompt:'收尾：把还没定的三件事列出来——短片生成方案、品牌短片是否交付、上线期间是否用高级营销模式；再把这次的约定写进团队记忆。',
  answer:{text:'三项待确认已列出：短片生成方案、品牌短片是否随上线交付、上线期间是否使用高级营销模式。\n\n团队记忆已更新：结算金额以本位币记录、付款需产品与审核双方确认、社媒只做模拟发布、旧商品下架保留库存记录。确认这三项后即可把本轮演示标记为完成。'},
  contentStream:{schema:1,items:[
   chat('6:intro','收尾前还有三件事需要你定，我把它们和本次约定一起列出来。全部是本地模拟，不会真的生成视频，也不会改动广告账号。'),
   {id:prefix+':6:queue',type:'queue-cancelled'},
   {id:prefix+':6:video-offer',generationId:'launch-teaser-1106',type:'video-offer',description:'建议生成一条 15 秒上线短片：竖版用于社媒，横版用于项目页；确认方向后才会开始模拟生成。',offers:[{choice:'vertical',label:'先做竖版 15 秒'},{choice:'horizontal',label:'先做横版 15 秒'},{choice:'both',label:'竖版和横版都要'}]},
   {id:prefix+':6:video-approval',generationId:'launch-brand-1106',type:'video-approval',description:'品牌短片（模拟渲染已完成）需要确认后再随上线一起交付。',confirmLabel:'确认随上线交付'},
   {id:prefix+':6:marketing-mode',type:'marketing-mode',requestId:'marketing-launch-1106',createdAt:Date.UTC(2026,10,4,1,30),status:'pending',owner:true,entitled:false},
   {id:prefix+':6:memory',type:'memory-update',timestamp:Date.UTC(2026,10,4,1,31),created:[{id:prefix+':memory:settlement-rule',content:'结算审核：金额以本位币记录，付款请求需产品与审核双方确认后才进入演示付款。',updatedAt:Date.UTC(2026,10,4,1,31)}],snapshot:{kind:'summary',summary:'上线与结算审核的团队约定（本地模拟）。',edits:['上线前核对预算口径与结算审批人','社媒内容只做本地模拟发布，不指向真实账号','旧商品下架保留库存与集合记录']}},
   summary('6:record','已运行 1 个命令'),
   chat('6:closing','其余检查项都已复核，等你确认这三项就能把本轮演示标记为完成。'),
  ]},
 },
]}

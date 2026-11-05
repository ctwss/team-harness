import type {ShowcaseExample} from '../showcase-types'
import type {SlidePage,SlidesOutput} from '../conversation/slides'
import type {StructuredSlide,StructuredSlideElement} from '../conversation/structured-slide'
import type {WideResearchEvent} from '../conversation/wide-research'
import type {QualityAdviceEvent} from '../conversation/quality-advice'

type Bounds=[number,number,number,number]
type ChartRow=Record<string,string|number>
type ChartAxis={title?:string;min?:number;max?:number}

const reviewTheme:StructuredSlide['theme']={
 colors:{primary:'#2f5d8a',success:'#4f8a6d',accent:'#d98b3a',danger:'#b4544b',muted:'#8a94a0',text:'#1f2933',background:'#ffffff'},
 textStyles:{title:{fontFamily:'Arial',fontSize:44},heading:{fontFamily:'Arial',fontSize:30},body:{fontFamily:'Arial',fontSize:22},caption:{fontFamily:'Arial',fontSize:15}},
 direction:'ltr',
 language:'zh-CN',
}

const textBlock=(id:string,value:string,bounds:Bounds,style:'title'|'heading'|'body'|'caption',align?:[string,string]):StructuredSlideElement=>({
 elementId:id,elementType:'text',bounds,content:{text:value,style:'$'+style,...(align?{align}:{})},
})

const tableBlock=(id:string,rows:string[][],bounds:Bounds,columnWidths:number[]):StructuredSlideElement=>({
 elementId:id,elementType:'table',bounds,columnWidths,
 rows:rows.map((row,rowIndex)=>row.map(cell=>({
  content:{text:cell,bold:rowIndex===0,fontSize:15},
  ...(rowIndex===0?{fill:{type:'solid',color:'#eef3f8'}}:{}),
 }))),
})

const chartBlock=(id:string,type:'pie'|'scatter',x:string,y:string[],data:ChartRow[],bounds:Bounds,extra?:{names?:string[];xAxis?:ChartAxis;yAxis?:ChartAxis;innerRadius?:number}):StructuredSlideElement=>({
 elementId:id,elementType:'chart',type,x,y,data,bounds,
 legend:{show:true,position:'right',fontSize:14},
 dataLabels:{show:true,fontSize:13},
 ...(extra?.names?{names:extra.names}:{}),
 ...(extra?.xAxis?{xAxis:extra.xAxis}:{}),
 ...(extra?.yAxis?{yAxis:extra.yAxis}:{}),
 ...(extra?.innerRadius!==undefined?{options:{innerRadius:extra.innerRadius}}:{}),
})

const slide=(pageType:StructuredSlide['page']['pageType'],elements:StructuredSlideElement[]):StructuredSlide=>({
 size:[1280,720],
 theme:reviewTheme,
 page:{pageType,elements},
})

const slidePage=(id:string,title:string,description:string,structured:StructuredSlide):SlidePage=>({id,title,description,structured})

const placeholderPage=(id:string,title:string,description:string,previewState:'generating'|'unavailable'):SlidePage=>({id,title,description,previewState})

const slidesOutput=(mode:'outline'|'edit',title:string,pages:SlidePage[],currentId?:string):SlidesOutput=>({kind:'slides',mode,title,pages,...(currentId?{currentId}:{})})

const research:WideResearchEvent={
 id:'quarter-review:2:wide-research',
 type:'wide-research',
 actionId:'quarter-review:2:research-run',
 title:'并行核对四类季度数据来源',
 status:'success',
 tasks:[
  {id:'quarter-review:2:research:finance',index:0,title:'财务月报与收入确认',status:'success',sessionId:'quarter-review:2:session:finance',progress:'已比对 7-9 月收入合计',steps:['读取财务月报','核对订阅收入与实施收入','记录 2 笔跨期差异']},
  {id:'quarter-review:2:research:customers',index:1,title:'订阅系统客户与流失',status:'success',sessionId:'quarter-review:2:session:customers',progress:'已导出季度初与季度末客户快照',steps:['导出季度初活跃客户','导出季度末活跃客户','按客户去重']},
  {id:'quarter-review:2:research:channels',index:2,title:'渠道台账与归因',status:'success',sessionId:'quarter-review:2:session:channels',progress:'内容、伙伴、直销三类可对上',steps:['汇总渠道收入','检查重复归因']},
  {id:'quarter-review:2:research:delivery',index:3,title:'交付工时与项目周期',status:'error',sessionId:'quarter-review:2:session:delivery',progress:'已读取 8 周，剩余 1 周缺失',error:'工时表缺少 9 月最后一周记录',steps:['读取工时表','按项目汇总']},
 ],
 estimatedCost:{min:2,max:6},
 readOnly:false,
 owner:true,
}

const advice:QualityAdviceEvent={
 id:'quarter-review:3:quality-advice',
 type:'quality-advice',
 suggestionId:'quarter-review:3:quality-suggestion',
 source:'other',
 status:'pending',
 owner:true,
 entitled:true,
}

const outlineSlides:SlidesOutput=slidesOutput('outline','2026 Q3 季度数据复盘',[
 slidePage('quarter-review:4:page:cover','2026 Q3 季度数据复盘','口径、发现与下一步 · 虚构示例数据',slide('cover',[
  textBlock('quarter-review:4:cover:title','2026 Q3 季度数据复盘',[100,230,1080,110],'title',['center','middle']),
  textBlock('quarter-review:4:cover:subtitle','口径、发现与下一步',[100,350,1080,60],'heading',['center','middle']),
  textBlock('quarter-review:4:cover:note','虚构示例数据 · 2026-10-08',[100,430,1080,50],'caption',['center','middle']),
 ])),
 slidePage('quarter-review:4:page:scope','复盘口径与数据边界','先固定定义，再解释变化',slide('content',[
  textBlock('quarter-review:4:scope:title','复盘口径与数据边界',[80,60,1120,60],'heading'),
  textBlock('quarter-review:4:scope:body','时间范围：2026-07-01 至 2026-09-30，环比 2026 Q2。\n收入：已确认的订阅与实施收入，不含税。\n新增付费客户：首次产生付费的客户数。\n流失率：季度末流失客户数 ÷ 季度初活跃客户数。\n客单价：季度收入 ÷ 季度末活跃客户数。\n交付准时率：按承诺日期完成的项目占比。',[80,160,1120,380],'body'),
  textBlock('quarter-review:4:scope:note','所有金额单位为人民币元；比例保留一位小数。示例数据仅用于演示。',[80,570,1120,50],'caption'),
 ])),
 slidePage('quarter-review:4:page:metrics','核心指标环比','收入与客户增长，同时出现流失率上升',slide('content',[
  textBlock('quarter-review:4:metrics:title','核心指标环比',[80,50,1120,60],'heading'),
  tableBlock('quarter-review:4:metrics:table',[
   ['指标','2026 Q2','2026 Q3','变化','说明'],
   ['收入（元）','1,142,000','1,286,000','+12.6%','订阅与实施收入合计'],
   ['新增付费客户','71','84','+18.3%','首次付费客户'],
   ['季度末活跃客户','412','468','+13.6%','有效订阅客户'],
   ['流失率','2.1%','3.4%','+1.3pp','分母为季度初活跃客户'],
   ['交付准时率','91%','86%','-5.0pp','工时缺 9 月最后一周'],
  ],[80,130,1120,420],[0.2,0.18,0.18,0.16,0.28]),
  textBlock('quarter-review:4:metrics:note','示例数据；交付准时率按已有 8 周工时计算，待补齐后复核。',[80,580,1120,50],'caption'),
 ])),
 placeholderPage('quarter-review:4:page:channel','渠道收入拆分','正在生成渠道拆分与归因说明','generating'),
 placeholderPage('quarter-review:4:page:interviews','客户访谈摘录','原始访谈未接入，本页暂不展示','unavailable'),
])

const chartSlides:SlidesOutput=slidesOutput('edit','2026 Q3 季度数据复盘 · 图表页',[
 slidePage('quarter-review:5:page:pie','收入结构：渠道贡献','Q3 收入合计 128.6 万元（1,286,000 元）',slide('content',[
  textBlock('quarter-review:5:pie:title','收入结构：渠道贡献',[80,50,1120,60],'heading'),
  chartBlock('quarter-review:5:pie:chart','pie','渠道',['收入（万元）'],[
   {渠道:'内容营销','收入（万元）':38.6},
   {渠道:'伙伴推荐','收入（万元）':45.2},
   {渠道:'销售直签','收入（万元）':44.8},
  ],[80,140,1120,470],{innerRadius:0.45}),
  textBlock('quarter-review:5:pie:note','Q3 收入合计 128.6 万元（1,286,000 元）；伙伴推荐与销售直签合计约 70%。',[80,620,1120,40],'caption'),
 ])),
 slidePage('quarter-review:5:page:scatter','客群质量：合同金额与流失率','每个点代表一个客群',slide('content',[
  textBlock('quarter-review:5:scatter:title','客群质量：合同金额与流失率',[80,50,1120,60],'heading'),
  chartBlock('quarter-review:5:scatter:chart','scatter','平均合同金额',['流失率'],[
   {平均合同金额:1.2,流失率:6.8},
   {平均合同金额:3.4,流失率:4.1},
   {平均合同金额:8.5,流失率:2.6},
   {平均合同金额:22,流失率:1.2},
   {平均合同金额:35,流失率:0.8},
   {平均合同金额:0.8,流失率:9.5},
  ],[80,140,1120,460],{names:['流失率（%）'],xAxis:{title:'平均合同金额（万元）',min:0,max:40},yAxis:{title:'流失率（%）',min:0,max:12}}),
  textBlock('quarter-review:5:scatter:note','小微与试点客群样本量小，不能直接外推到全部客户。',[80,610,1120,40],'caption'),
 ])),
 slidePage('quarter-review:5:page:reading','图表读法','先看总量，再看结构，最后看风险',slide('content',[
  textBlock('quarter-review:5:reading:title','图表读法',[80,60,1120,60],'heading'),
  textBlock('quarter-review:5:reading:body','1. 先看总量：收入与客户数都在增长。\n2. 再看结构：伙伴推荐与直销合计约 70%。\n3. 最后看风险：流失率上升 1.3 个百分点，交付准时率下降 5 个百分点。\n4. 交付工时缺 9 月最后一周，相关结论标注为待补。\n5. 访谈原文未接入，不引用客户原话。',[80,160,1120,400],'body'),
  textBlock('quarter-review:5:reading:note','图表与文字均基于虚构示例数据。',[80,600,1120,40],'caption'),
 ])),
 slidePage('quarter-review:5:page:actions','下一步行动','补数据、拆流失、验渠道',slide('final',[
  textBlock('quarter-review:5:actions:title','下一步行动',[80,60,1120,60],'heading'),
  textBlock('quarter-review:5:actions:body','1. 数据：补齐 9 月最后一周工时，重算交付准时率。\n2. 客户：把流失拆成主动与被动，按客群复核。\n3. 渠道：核对伙伴推荐的归因窗口，避免重复计算。\n4. 交付：为小微与试点客群增加 onboarding 检查点。\n5. 复盘：两周后用同一口径更新一次。',[80,160,1120,400],'body'),
  textBlock('quarter-review:5:actions:note','示例数据，不构成真实经营建议。',[80,600,1120,40],'caption'),
 ])),
],'quarter-review:5:page:pie')

const report=`# 2026 Q3 季度数据复盘

> 示例数据：本复盘中的公司、客户、渠道与金额均为虚构，仅用于演示，不代表任何真实业务。

## 1. 复盘口径

- 周期：2026-07-01 至 2026-09-30，环比 2026 年第二季度。
- 收入：已确认的订阅与实施收入，不含税，单位为人民币元。
- 新增付费客户：首次产生付费的客户数。
- 活跃客户：季度末有有效订阅的客户数。
- 流失率：季度末流失客户数 ÷ 季度初活跃客户数。
- 客单价：季度收入 ÷ 季度末活跃客户数。
- 交付准时率：按承诺日期完成的项目占比。

## 2. 核心指标

| 指标 | 2026 Q2 | 2026 Q3 | 变化 |
| --- | --- | --- | --- |
| 收入（元） | 1,142,000 | 1,286,000 | +12.6% |
| 新增付费客户 | 71 | 84 | +18.3% |
| 季度末活跃客户 | 412 | 468 | +13.6% |
| 流失率 | 2.1% | 3.4% | +1.3 个百分点 |
| 客单价（元） | 2,772 | 2,748 | -0.9% |
| 交付准时率 | 91% | 86% | -5.0 个百分点 |

收入与客户数增长，但流失率上升、客单价略降、交付准时率下降，说明增长质量需要拆开看。

## 3. 渠道结构

Q3 收入按渠道：内容营销 386,000 元、伙伴推荐 452,000 元、销售直签 448,000 元，合计 1,286,000 元。伙伴推荐与直销合计约 70%。

渠道归因仍有两个待核对点：伙伴推荐的归因窗口是否与直销重叠；内容营销的多触点订单是否被重复计入。

## 4. 客群风险

散点图按客群展示平均合同金额与流失率：小微客群平均合同金额 1.2 万元、流失率 6.8%；试点客群 0.8 万元、9.5%；大客户与政企客群流失率低于 1.5%。小微与试点样本量较小，不能直接外推到全部客户。

## 5. 数据缺口

- 交付工时表缺少 9 月最后一周记录，交付准时率暂按已有 8 周计算。
- 客户访谈原文未接入，本复盘不引用客户原话。
- 流失原因尚未区分主动流失与被动流失。
- 渠道归因窗口待运营确认。

## 6. 下一步

1. 补齐 9 月最后一周工时，重算交付准时率。
2. 把流失拆成主动流失与被动流失，按客群复核。
3. 核对伙伴推荐的归因窗口，避免重复计算。
4. 为小微与试点客群增加 onboarding 检查点。
5. 两周后用同一口径更新一次复盘。

> 本文件为本地演示产物，未连接真实财务、订阅或交付系统。`

export const quarterReviewConversation:ShowcaseExample={turns:[
 {
  startedAt:Date.UTC(2026,9,8,9,0),duration:42000,bot:'designer',
  prompt:'帮我们做一份 2026 年第三季度的数据复盘，先确定口径和交付形式。所有数字都用示例数据，不要连接真实系统。',
  answer:{text:'先固定时间范围、指标定义和对比口径，再决定交付形式。本轮只使用虚构示例数据，不读取真实财务、订阅或交付系统；后续会明确标注数据缺口。'},
  contentStream:{schema:1,items:[
   {id:'quarter-review:1:intro',type:'chat',text:'我会先固定时间范围、指标定义和对比口径，再梳理数据来源。本轮只用虚构示例数据，不连接真实业务系统。'},
   {id:'quarter-review:1:scope',type:'chat',text:'复盘范围：2026-07-01 至 2026-09-30，与 2026 年第二季度环比。\n- 收入：已确认的订阅与实施收入，不含税。\n- 新增付费客户：首次产生付费的客户数。\n- 流失率：季度末流失客户数 ÷ 季度初活跃客户数。\n- 客单价：季度收入 ÷ 季度末活跃客户数。\n- 交付准时率：按承诺日期完成的项目占比。'},
   {id:'quarter-review:1:read-q2',type:'tool',tool:'file',title:'读取上季度复盘口径',status:'succeeded',output:{kind:'file',operation:'read',path:'/workspace/quarter-review/2026-q2-review.md',content:'# 2026 Q2 复盘口径\n\n- 收入按确认时点统计，不含税。\n- 活跃客户按季度末有有效订阅的客户计数。\n- 流失率分母为季度初活跃客户数。\n- 所有金额单位为人民币元。\n\n本文件为演示用示例数据。'}},
   {id:'quarter-review:1:skill',type:'tool',tool:'file',title:'调用季度复盘技能',status:'succeeded',skill:{name:'quarter-review',owner:'team'}},
   {id:'quarter-review:1:confirm',type:'chat',text:'口径已固定：环比 Q2，金额为元，比例保留一位小数。接下来先收集收入、客户、渠道和交付工时四类来源，并标注缺失项。'},
  ]},
 },
 {
  startedAt:Date.UTC(2026,9,8,9,1),duration:96000,bot:'developer',
  prompt:'先并行查一下收入、客户、渠道和交付工时的数据来源，缺的标出来。',
  answer:{text:'已并行核对四类来源：财务月报、订阅系统、渠道台账和交付工时表。前三类可以相互对上；交付工时缺少 9 月最后一周，本轮不补猜数据，图表和结论会保留这个缺口。'},
  contentStream:{schema:1,items:[
   {id:'quarter-review:2:intro',type:'chat',text:'我会并行核对四类来源，并记录每类的状态、缺口和可复核线索。'},
   research,
   {id:'quarter-review:2:resources',type:'resource-access',resourceType:'knowledge',brief:'访问季度复盘口径与指标定义，并读取订阅系统的只读数据集。',resources:[{id:'quarter-kb',title:'季度复盘口径（示例知识库）',provider:'示例知识库'},{id:'quarter-api',title:'订阅系统只读数据集',provider:'示例数据 API'}]},
   {id:'quarter-review:2:channels',type:'tool',tool:'file',title:'读取渠道台账',status:'succeeded',output:{kind:'file',operation:'read',path:'/workspace/quarter-review/channel-ledger.csv',content:'渠道,收入,备注\n内容营销,386000,含多触点订单\n伙伴推荐,452000,归因窗口待确认\n销售直签,448000,无\n合计,1286000,示例数据'}},
   {id:'quarter-review:2:gap',type:'chat',text:'四类来源里三类可用，交付工时缺 9 月最后一周；渠道归因窗口也待运营确认。这两项会在文档里列为限制。'},
  ]},
 },
 {
  startedAt:Date.UTC(2026,9,8,9,3),duration:54000,bot:'reviewer',
  prompt:'按口径算核心指标，并给一条质量建议。',
  answer:{text:'按固定口径计算：Q3 收入 1,286,000 元，环比 +12.6%；新增付费客户 84，环比 +18.3%；季度末活跃客户 468，环比 +13.6%；流失率 3.4%，比 Q2 上升 1.3 个百分点；客单价 2,748 元，环比 -0.9%；交付准时率 86%，下降 5 个百分点。质量建议：把流失拆成主动与被动，并标注工时缺口。'},
  contentStream:{schema:1,items:[
   {id:'quarter-review:3:intro',type:'chat',text:'我会按已固定口径重算指标，并单独检查比例的分母和四舍五入。'},
   {id:'quarter-review:3:metrics',type:'tool',tool:'terminal',title:'计算季度环比指标',status:'succeeded',output:{kind:'terminal',command:'python3 scripts/quarter_metrics.py --period 2026Q3 --baseline 2026Q2',output:'收入 1,286,000 元（Q2 1,142,000，+12.6%）\n新增付费客户 84（Q2 71，+18.3%）\n季度末活跃客户 468（Q2 412，+13.6%）\n流失率 3.4%（Q2 2.1%，+1.3pp）\n客单价 2,748 元（Q2 2,772，-0.9%）\n交付准时率 86%（Q2 91%，-5.0pp）'}},
   advice,
   {id:'quarter-review:3:finding',type:'chat',text:'质量建议：把流失率拆成主动流失与被动流失，并在图表中标注交付工时缺口；否则 3.4% 会被误读为单一原因。'},
   {id:'quarter-review:3:rounding',type:'chat',text:'比例都按合计数计算后再相除，没有对渠道比例做简单平均；客单价下降与收入增长同时成立。'},
   {id:'quarter-review:3:level',type:'data-level-changed',level:'内部 · 仅项目成员',source:'季度复盘项目'},
  ]},
 },
 {
  startedAt:Date.UTC(2026,9,8,9,5),duration:72000,bot:'designer',
  prompt:'先把复盘大纲做成 5 页幻灯片，含一页指标表；缺失的页先用占位态标出来。',
  answer:{text:'已生成 5 页大纲：封面、口径、核心指标表、渠道拆分（生成中）和客户访谈（不可用）。没有用推测内容填充缺失页。'},
  contentStream:{schema:1,items:[
   {id:'quarter-review:4:intro',type:'chat',text:'我会按“口径—指标—结构—风险—行动”的顺序排页，并把缺失数据保留为占位态。'},
   {id:'quarter-review:4:slides',type:'tool',tool:'slides',title:'生成季度复盘幻灯片大纲',status:'succeeded',output:outlineSlides},
   {id:'quarter-review:4:cover',type:'image-generation',model:'本地示例图像模型',images:[{id:'quarter-review-cover',status:'running',canvasPhase:'generating',canvasShape:{x:0,y:0,width:320,height:180}}]},
   {id:'quarter-review:4:note',type:'chat',text:'大纲共 5 页。第 4 页在生成渠道拆分，第 5 页因访谈原文未接入显示为不可用；这两页都不填猜测内容。'},
  ]},
 },
 {
  startedAt:Date.UTC(2026,9,8,9,7),duration:68000,bot:'developer',
  prompt:'补两张图：收入按渠道的饼图，和客群合同金额与流失率的散点图。',
  answer:{text:'已补 4 页图表与解读：饼图按万元展示内容营销 38.6、伙伴推荐 45.2、销售直签 44.8，合计 128.6 万元；散点图展示 6 个客群的平均合同金额与流失率。小微与试点客群流失率最高，但样本量小，不能直接外推。'},
  contentStream:{schema:1,items:[
   {id:'quarter-review:5:intro',type:'chat',text:'我会把图表直接挂在结构化幻灯片里，使用本地 SVG 渲染，不执行脚本、不请求远程图表服务。'},
   {id:'quarter-review:5:charts',type:'tool',tool:'slides',title:'补充图表页',status:'succeeded',output:chartSlides},
   {id:'quarter-review:5:reading',type:'chat',text:'饼图显示伙伴推荐与直销合计约 70%；散点图显示小微与试点客群流失率最高，但样本量小，不能直接外推。'},
  ]},
 },
 {
  startedAt:Date.UTC(2026,9,8,9,9),duration:51000,bot:'developer',
  prompt:'把复盘写成文档并交付，文档里保留数据缺口和下一步。',
  answer:{text:'复盘文档已写入并交付。核心结论：Q3 收入 1,286,000 元，环比 +12.6%；新增付费客户 84，环比 +18.3%；但流失率从 2.1% 升至 3.4%，交付准时率从 91% 降到 86%。文档保留了交付工时缺口和访谈未接入两项限制，所有数字均为虚构示例数据。'},
  document:report,
  deliverable:{key:'quarter-review-report',title:'2026 Q3 季度数据复盘'},
  contentStream:{schema:1,items:[
   {id:'quarter-review:6:intro',type:'chat',text:'我会把已核实指标、图表结论、数据缺口和下一步写入同一份文档，并保留示例数据说明。'},
   {id:'quarter-review:6:write-report',type:'tool',tool:'file',title:'写入季度复盘文档',status:'succeeded',output:{kind:'file',operation:'write',path:'/workspace/quarter-review/2026-q3-review.md',presentation:'markdown-write',content:report}},
   {id:'quarter-review:6:note',type:'chat',text:'文档已写入本地演示路径，未提交到版本库，也没有连接真实财务或订阅系统。'},
  ]},
 },
]}

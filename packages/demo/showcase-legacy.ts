/** Settled, fictional examples. Importing never schedules runs or contacts external services. */
import type {Snapshot,Task,Artifact,Message,ConversationWork} from './model'
import type {ChatAttachment} from './attachments'
import {developmentAnswer,developmentTodos,type DevelopmentTurn} from './development'
import {legacyShowcaseCatalog} from './showcase-catalog'
import {appendExamples} from './showcases/assemble'
import {text} from './i18n'

import type {ShowcaseTurn as Turn,ShowcaseExample as Example} from './showcase-types'
import {completeProject} from './showcases/complete-project'
import {fixedArtifactReference} from './conversation/context'

const reply=(prompt:string,answer:string):Turn=>({prompt,answer})
const doc=(prompt:string,answer:string,document:string,extra:Partial<Turn>={}):Turn=>({...reply(prompt,answer),document,...extra})
function file(id:string,name:string,excerpt:string,type='text/markdown'):ChatAttachment{return {id,name,type,size:new TextEncoder().encode(excerpt).length,excerpt}}
function software(stage:DevelopmentTurn['stage'],direction:DevelopmentTurn['direction']='clear',family=true):Turn {
 const development:DevelopmentTurn={stage,direction,name:text(family?'devFamilyName':'devSiteName'),changes:{}}
 return {prompt:'制作'+development.name+'，'+text(({brief:'devBrief',design:'devDesign',prototype:'devPrototype',build:'devBuild'} as const)[stage]),answer:developmentAnswer(development),development}
}
const interviews='# 访谈摘录（虚构样例）\n\n用户甲：手机上填表太长，经常不知道还剩几步。\n用户乙：网络中断以后需要重新填写，希望能保留草稿。\n用户丙：提交以后不确定有没有成功。'
const requirementDoc='# 活动报名体验需求\n\n## 目标\n减少重复填写，让用户确认报名结果。\n\n## 范围\n- 分步填写基本信息与参与场次。\n- 本地暂存未提交草稿，说明保存范围。\n- 提交中禁用重复操作；失败保留输入并提供重试。\n\n## 待确认\n活动名额来自哪个系统？是否需要候补？\n\n## 验收\n390px 下字段与提交入口可见；刷新保留草稿；服务端确认前不显示报名成功。'
const articleV1='# 亲子猜猜，今天一起发现\n\n每天选一个主题，用线索开启亲子互动。\n\n## 为什么做它\n让家长用身边熟悉的事物，与孩子展开一段短对话。\n\n## 如何开始\n打开主题，读出线索，轮流猜答案。\n\n## 当前范围\n这是产品概念稿；尚无上线或教育效果数据。'
const articleV2=articleV1.replace('每天选一个主题，用线索开启亲子互动。','晚饭后留五分钟，选一个孩子感兴趣的主题，一起猜猜答案。').replace('打开主题，读出线索，轮流猜答案。','选主题 → 读线索 → 轮流猜。猜不出来也可以跳过，让聊天自然继续。')
const launchDoc='# 两周发布安排（演示）\n\n| 日期 | 工作 | 依赖 | 验收 |\n| --- | --- | --- | --- |\n| 第1—2天 | 确认范围与负责人 | 需求讨论 | 范围确认 |\n| 第3—5天 | 开发与内容准备 | 范围确认 | 预览可审阅 |\n| 第6—8天 | 测试与修复 | 预览 | 关键路径通过 |\n| 第9天 | 准备回滚与客服说明 | 测试结论 | 负责人确认 |\n| 第10天 | 发布评估 | 人工确认 | 决定发布或延期 |\n\n## 风险\n关键缺陷未关闭则延期，不把日期当作完成依据。\n\n## 待确认\n发布负责人和可用测试设备。'

// Each item advances a different decision in one sustained project; not a repeated scroll fixture.
const siteDecisions:readonly (readonly [string,string])[]=[
 ['官网主要给谁看？','先服务首次了解团队的产品负责人，主路径为了解能力、看案例、发起沟通。'],
 ['整理现有内容。','保留团队介绍、三个代表案例和联系方式；移除重复口号。'],
 ['如何判断首页有效？','以案例入口与联系入口的可发现性为验收，不预设真实转化数据。'],
 ['首页最重要的一句话是什么？','说明团队如何把产品想法转成可体验的版本，避免空泛形容。'],
 ['需要哪些页面？','首页、案例和合作记录，先明确三者的浏览关系。'],
 ['导航要不要放全部服务？','一级导航控制在核心页面；服务细节放在案例与介绍段落。'],
 ['联系按钮文案怎么写？','使用“聊聊你的项目”，让下一步动作明确。'],
 ['是否放客户标志？','没有授权素材，暂用文字案例，不虚构客户背书。'],
 ['案例按什么顺序排列？','按与目标读者的相关性排序，优先展示完整交付过程。'],
 ['团队介绍写多长？','先写三句：擅长什么、如何合作、如何联系。'],
 ['选清晰留白还是深色？','默认清晰留白便于阅读；深色方向在画廊中保留供对比。'],
 ['标题层级需要调整吗？','一个页面只有一个主标题，案例与流程使用二级标题。'],
 ['首页首屏放什么？','主张、简短说明与一个联系动作，案例入口紧随其后。'],
 ['段落之间留多少空间？','以内容分组安排间距，相邻说明紧凑，不用多重卡片分隔。'],
 ['图片素材还没准备好怎么办？','使用明确的内容占位说明，不以库存图片冒充项目截图。'],
 ['案例卡需要哪些信息？','名称、解决的问题、交付内容和阅读入口。'],
 ['案例详情先讲背景还是结果？','先概括问题和交付，再展开约束与过程。'],
 ['没有指标怎样展示效果？','展示可核对的功能与决策，不编造增长百分比。'],
 ['合作流程怎么介绍？','需求沟通、方向确认、迭代交付；阶段可因任务调整。'],
 ['如何避免读起来像简历？','围绕客户的问题写案例，把工具名称降为辅助信息。'],
 ['手机导航放在哪里？','放在页头抽屉中，关闭后恢复触发按钮焦点。'],
 ['手机标题会不会太长？','允许自然换行，保持按钮在标题之后，不固定首屏高度。'],
 ['小屏案例卡怎么排？','单列排列，完整保留标题和主要入口。'],
 ['手机表格如何处理？','仅在表格区域横向滚动，页面本身不横向溢出。'],
 ['联系表单暂不开发可以吗？','可以，概念预览只展示联系入口，不声称已发送消息。'],
 ['回到首页要保留滚动吗？','同次浏览恢复案例列表位置，避免重新寻找阅读入口。'],
 ['键盘如何访问案例？','案例入口用可聚焦按钮或链接，提供清晰焦点状态。'],
 ['浅色文字对比不足怎么办？','提升辅助文字对比度，不依赖颜色表达状态。'],
 ['是否需要动效？','仅保留轻微反馈；减少动态效果设置下关闭非必要动画。'],
 ['深色模式的边框怎么处理？','使用主题语义色，避免把浅色背景硬编码到卡片。'],
 ['先停一下，保留当前讨论。','已停止本轮；此前的设计记录与成果保持原样。'],
 ['继续，先汇总已确认项。','已确认目标读者、三页结构、清晰留白方向和手机单列布局。'],
 ['哪些问题仍待确认？','实际案例素材、联系渠道和最终文案负责人。'],
 ['本轮优先做什么？','先交付可浏览的首页与案例，再补充真实素材。'],
 ['文案中哪些词要删？','删除“行业领先”等无证据表述，改写为具体交付内容。'],
 ['首页标题改为“把好想法，做成好产品”。','已记录为下一版首页标题，保持同一网站的版本关系。'],
 ['主按钮改为“聊聊你的项目”。','已记录主按钮文案，其他页面入口不变。'],
 ['案例页标题改为“我们一起完成的作品”。','已记录案例标题，避免与首页主张重复。'],
 ['合作记录页标题怎么写？','使用“从沟通到交付”，解释每次确认和迭代。'],
 ['准备一次交付检查。','检查三页切换、按钮反馈、手机布局与键盘访问；当前仅模拟检查。'],
 ['检查时发现哪些风险？','真实联系渠道尚未接入，不能据此宣称网站可公开上线。'],
 ['分享要固定哪个版本？','固定已交付版本；后续修改不应替换已分享的快照。'],
 ['旧标题还可以查到吗？','可以，从版本入口切回此前版本；批注与版本分别关联。'],
 ['把这次修改整理成说明。','标题与按钮更明确，案例页突出作品；布局与配色保持一致。'],
 ['如果下一轮改风格怎么办？','先确认新方向，再生成关联版本，不覆盖当前成果。'],
 ['再确认一次页面范围。','仍为首页、案例与合作记录，不临时加入商城或账户功能。'],
 ['如何交给开发继续做？','提供页面结构、确认文案、交互约束与未接入项，避免遗漏前提。'],
 ['是否已经部署？','没有。这是本地静态预览，无发布动作或外部环境变更。'],
 ['最后还有什么要用户决定？','确认真实联系渠道、案例授权与上线负责人。'],
 ['总结最终成果。','已形成三页网站预览和两版文案；可打开成果、查看版本并继续提出批注。'],
]
function examples():Record<string,Example>{
 const familyBuild=software('build','warm'),familyV2=software('build','warm')
 familyV2.prompt='按首页批注，把标题改为“今天一起发现小惊喜”，交给我审核。'
 familyV2.review=true
 familyV2.development!.changes={'home.title':'今天一起发现小惊喜'}
 familyV2.answer='已修改首页标题，保留选定方向。旧版与分享快照保持原样。'
 const site=siteDecisions.map(([prompt,answer],index):Turn=>{
  if(index===0)return {...software('brief','clear',false),prompt,answer}
  if(index===10)return {...software('design','clear',false),prompt,answer}
  if(index===20)return {...software('prototype','clear',false),prompt,answer}
  if(index===30)return {...reply(prompt,answer),status:'cancelled'}
  if(index===34)return {...software('build','clear',false),prompt,answer:'首版预览已准备好。以下文案调整会形成下一版。'}
  if(index===49){const turn=software('build','clear',false);turn.development!.changes={'home.title':'把好想法，做成好产品','home.action':'聊聊你的项目','topics.title':'我们一起完成的作品','history.title':'从沟通到交付'};return {...turn,prompt,answer}}
  return reply(prompt,answer)
 })
 return {
 project:completeProject(),
 oauth:{turns:[reply('用生活例子解释 OAuth 登录，不要先讲协议术语。','把它想成酒店给代泊员的一张有限权限卡：你授权某个应用读取指定资料，无需把主账户密码交给它。实际 OAuth 授权的是访问权限，身份登录通常还涉及 OpenID Connect。'),reply('授权后应用能拿到我的密码吗？','正常授权流程中，应用拿到的是访问令牌，不是密码。仍要核对授权页面、权限范围和接收权限的应用。'),reply('撤销授权会怎样？','应用后续访问会受到限制；已复制的数据是否删除取决于服务的处理规则。这个类比不能替代具体实现审查。')]},
 sql:{turns:[reply('用一个小例子解释 GROUP BY 与 WHERE 的区别。','WHERE 先过滤记录，GROUP BY 再按字段归组。例如只统计已付款订单中各渠道的金额。\n\n```sql\nSELECT channel, SUM(amount) AS total\nFROM orders\nWHERE paid = true\nGROUP BY channel;\n```\n\n代码仅展示，未连接数据库执行。'),reply('怎样只保留总额超过 1000 的渠道？','分组后用 HAVING：\n\n```sql\nSELECT channel, SUM(amount) AS total\nFROM orders\nWHERE paid = true\nGROUP BY channel\nHAVING SUM(amount) > 1000;\n```\n\n练习：网页渠道两笔已付款订单为 600 和 500，汇总是 1100，应保留。'),reply('如果把条件放在 WHERE 呢？','WHERE amount > 1000 会逐笔过滤，把 600 和 500 都排除。HAVING SUM(amount) > 1000 检查的是分组总额。')]},
 interview:{turns:[reply('模拟一次产品经理面试，一次只问一个问题。','好的。第一题：请介绍一个你参与的产品决策，说明目标、约束和你负责的部分。'),reply('我们把注册表单从七项缩到三项，但还没有做实验。','你区分了已执行的改动与尚未验证的效果。下一题：你会选择什么指标判断改动是否有效？'),reply('看提交率，也看注册后的有效使用。','这能避免只优化表面注册量。建议补充统计窗口、样本来源和流量变化；没有实验数据时不要声称已经提升转化。')]},
 knowledge:{turns:[{...reply('为一个十人团队比较文档型、数据库型和本地 Markdown 型知识库。','先按协作、结构和迁移成本比较。下面是虚构评估资料，未联网核实产品价格或当前功能。\n\n| 方案 | 优势 | 代价 |\n| --- | --- | --- |\n| 文档型 | 易编辑与评审 | 结构化查询较弱 |\n| 数据库型 | 属性筛选与关联 | 维护规则较多 |\n| 本地 Markdown 型 | 便于版本管理 | 非技术成员上手有门槛 |'),attachments:[file('knowledge-notes','知识库评估资料.md','# 评估范围\n\n十人团队，每周更新五份文档，需要导出与权限管理。三类方案为虚构配置，不对应实时产品报价。')]},reply('我们更重视迁移和非技术同事使用。','优先试用文档型，验证批量导出和权限；用一周真实工作样本比较，不仅看演示界面。结果仍需团队确认。')]},
 market:{turns:[{...reply('根据这三份虚构访谈，调研亲子学习应用的机会。','甲偏好五分钟互动；乙不希望排名；丙需要无屏幕玩法。资料仅三人，不能代表市场规模。建议先验证“线索卡＋家长引导”的需求。'),attachments:[file('market-source','访谈样本.md','# 虚构访谈\n\n甲：晚饭后能玩五分钟就好。\n乙：不希望孩子有排名压力。\n丙：想把玩法带到户外。')]},doc('整理为一页机会评估，标出不能下的结论。','已整理机会、证据与验证问题。','# 亲子互动产品机会\n\n## 样本证据\n三位虚构受访者分别关注时长、压力和使用场所。\n\n## 假设\n短时、无排名、可离屏的线索互动可能有价值。\n\n## 下一步\n访谈不同年龄家庭，测试纸面线索卡。\n\n## 不能得出的结论\n不能据此估计市场规模、付费率或教育效果。')]},
 supplier:{turns:[{...reply('预算不超过 6000 元，需要 100 人场地与投影，比较附件中的供应商。','按虚构报价筛选：甲 5800 元且含投影；乙 6200 元超预算；丙 5400 元但只能容纳 80 人。甲满足已列条件，但需确认日期、税费和取消条款。'),attachments:[file('supplier-table','场地报价.csv','场地,报价,容量,含投影\n甲,5800,100,是\n乙,6200,120,是\n丙,5400,80,否','text/csv')]},doc('生成候选确认单，必须由我确认后再联系。','确认单已准备好，尚未联系或预订任何场地。','# 场地候选确认单\n\n候选：甲。样例报价 5800 元，容量 100 人，含投影。\n\n待确认：日期可用、含税总价、设备、取消条款。\n\n人工确认仅表示认可候选；不代表已预订。',{review:true})]},
 travel:{turns:[{...reply('根据给定资料比较城市漫步和郊野徒步，周末带孩子出行。','样例资料中，城市方案交通更短且有室内备选；郊野方案路程长、雨天体验不确定。先确认孩子年龄、可接受步行时间和交通方式。未查询实时天气或营业情况。'),attachments:[file('travel-notes','路线资料.md','# 虚构路线\n\n城市漫步：公共交通40分钟，步行2公里，可转室内展馆。\n郊野徒步：车程90分钟，步行6公里，无室内备选。')]},reply('孩子六岁，不想走太久。','倾向城市方案：把步行控制在较短路段，中途休息。出发前仍需核对天气、开放时间和预约要求；当前未进行预订。')]},
 requirements:{turns:[{...reply('阅读访谈材料，区分事实、需求与待确认问题。','事实：受访者提到表单长、中断丢失、结果不明。需求推导：分步、草稿、明确反馈。尚不清楚名额系统与候补规则，不能自行补成确定需求。'),attachments:[file('requirements-interviews','报名访谈.md',interviews)]},doc('形成需求文档，并保留待确认项。','需求文档已整理，可在右侧阅读并引用段落继续修改。',requirementDoc)]},
 article:{share:true,turns:[doc('为亲子猜猜写一篇发布文章，不要夸大效果。','先提供概念稿，不声称产品已上线。',articleV1),doc('开头更像家长日常交流，玩法说明再直接一些。','已调整开头与玩法段落，可切换两个版本对照。',articleV2)]},
 email:{turns:[reply('把这封邮件改得更礼貌：“你们材料没给齐，今天赶紧补，不然延期。”','建议：\n\n你好，为保证后续安排，我们还需要附件清单中标出的材料。方便的话，请于今天补充；如时间有困难，也请告知预计提供时间，我们会一起调整计划。谢谢。'),reply('再给英文版，避免施压。','Hello,\n\nTo keep the next steps on track, we still need the items marked in the attached checklist. Could you share them today if possible? If you need more time, please let us know your expected timing so we can adjust the plan together. Thank you.\n\n发送前请确认确实附上了清单。未发送邮件。')]},
 training:{turns:[doc('给新同事编写第一周培训材料，先讲资料查找与求助。','已准备材料初稿，请负责人审核真实链接和联系人。','# 新同事第一周指南\n\n## 第一天\n确认工作范围、资料入口与求助方式。\n\n## 第二—三天\n阅读一个完整案例，记录不清楚的术语。\n\n## 第四—五天\n完成一个小任务，请同伴反馈。\n\n## 发布前核对\n负责人应补充真实文档链接、权限申请方式和联系人。',{review:true}),doc('链接由我补好了，保留审核通过记录。','此预置示例记录为人工已确认；不代表真实组织已完成培训。','# 新同事第一周指南\n\n## 阅读与练习\n先查看团队文档目录，再阅读案例并完成一个小任务。\n\n## 求助\n在当前工作空间说明问题、已尝试步骤与所需帮助。\n\n## 确认范围\n本示例仅演示内容确认记录，无真实账户或外部链接。',{review:true,status:'approved'})]},
 funnel:{turns:[{...reply('根据漏斗样例找出访问到注册的流失环节。','访问 1000、开始注册 400、完成注册 100。两步转化分别为 40% 和 25%；开始到完成流失 300 人，流失率 75%。这不等于表单一定有问题，还需设备与错误日志验证。'),attachments:[file('funnel-csv','注册漏斗.csv','步骤,人数\n访问,1000\n开始注册,400\n完成注册,100','text/csv')]},doc('整理成结论与验证清单。','报告保留了分母与局限，可结合数据预览查看。','# 注册漏斗分析\n\n## 计算\n访问到开始：400÷1000=40%。开始到完成：100÷400=25%。总转化：100÷1000=10%。\n\n## 观察\n开始注册后的损失比例较高。\n\n## 验证\n按设备拆分；检查错误码；确认同一统计窗口与去重口径。\n\n数据为预置样例，没有读取真实访问记录。')]},
 sales:{turns:[{...reply('比较两个月各渠道销售额，解释变化来源。','网页从 10000 到 13000，增长 3000；门店从 20000 到 18000，下降 2000。合计从 30000 到 31000，增长 1000，约 3.33%。销售额变化不能直接归因于投放。'),attachments:[file('sales-csv','渠道销售.csv','渠道,上月,本月\n网页,10000,13000\n门店,20000,18000','text/csv')]},doc('给经营例会写一个简报，标出缺失资料。','已生成简报，缺少的订单量、退款和成本仍列为待补充。','# 渠道销售简报\n\n总销售额环比约增3.33%。网页增长抵消了部分门店下降。\n\n## 待补充\n订单量、客单价、退款、成本与促销日期。\n\n## 建议核查\n对齐月份天数与统计范围，再解释渠道变化。\n\n样例数据，不构成真实经营结论。')]},
 survey:{turns:[{...reply('从调查样例提炼优先问题，不要只给平均分。','五条样例中，三条提到等待，两条提到指引。按主题统计可同时归类，不应把提及次数当作互斥人数。样本太小，先作为访谈线索。'),attachments:[file('survey-csv','满意度调查.csv','编号,评分,意见\n1,2,等待久\n2,3,等待久且指引不清\n3,4,指引不清\n4,2,等待久\n5,5,体验顺畅','text/csv')]},reply('如何安排下一步访谈？','分别找提到等待和指引的人，询问具体环节、时长与预期。保留原句，不把归纳标签冒充用户原话。')]},
 budget:{turns:[{...reply('对照预算与实际支出，找出差异最大的项目。','场地超支 2000，物料节省 500，交通持平。总预算 15000、实际 16500，净超支 1500，即 10%。应先核对含税口径与是否漏记退款。'),attachments:[file('budget-csv','活动预算.csv','项目,预算,实际\n场地,8000,10000\n物料,4000,3500\n交通,3000,3000','text/csv')]},reply('怎样简要说明原因？','目前只能确认差异，不能确认原因。建议回查场地增项单与审批记录，再区分范围变更、价格变化和记账时间差。')]},
 family:{feedback:'resolved',share:true,turns:[{...software('brief','clear'),prompt:'想做亲子猜猜应用，先帮我明确范围。',answer:'先确认孩子年龄、一次玩的时长、是否需要登录。建议本地概念版先包括开始、选主题和游戏记录，不接入账号。'},software('design','clear'),{...software('prototype','warm'),prompt:'选择温暖纸感，进入原型。'},familyBuild,familyV2]},
 site:{turns:site,share:true},
 event:{turns:[reply('设计活动报名页，先别开发，梳理交互。','先确认场次、名额和是否允许取消。当前提供文字交互原型，不伪装成已可运行的页面。'),doc('按信息、场次、确认三步给我原型说明，需要确认。','文字原型已准备好，包含异常与返回路径。','# 活动报名文字原型\n\n## 1. 基本信息\n姓名与联系方式；下一步前校验必填项。\n\n## 2. 选择场次\n展示剩余名额；满员时说明原因，不允许继续。\n\n## 3. 确认提交\n展示信息摘要；提交中禁止重复操作。\n\n## 异常与返回\n失败保留内容；返回上一步不清空字段；服务端确认后才显示成功。\n\n此成果是文字原型，没有独立可操作页面。',{review:true})]},
 login:{turns:[{...reply('手机软键盘打开后登录按钮被挡住，怎么排查？','先核对视觉视口与布局视口，检查固定底部区域和滚动容器。不要只用屏幕高度判断键盘。示例排查未连接真实设备。'),status:'failed'},reply('保留草稿，继续给出修复建议。','模拟检查失败后继续：让表单在可用视口内滚动，聚焦字段时确保其可见，并保留输入。\n\n```ts\nconst viewport = window.visualViewport;\nconst onResize = () => {\n  // 同步当前可用高度，再确认聚焦字段是否可见\n};\nviewport?.addEventListener("resize", onResize);\n// 卸载时移除同一个监听器\nviewport?.removeEventListener("resize", onResize);\n```\n\n这只是排查建议，尚未修改代码或完成真机验证。')]},
 'code-review':{turns:[reply('审查这段逻辑：发请求后页面卸载，但 Promise 仍调用 setState。','风险是请求完成时页面作用域已过期。建议结合请求取消与结果所有权检查；取消异常应与真实失败区分。'),reply('给一个可审阅的 React 示例。','```tsx\nuseEffect(() => {\n  const controller = new AbortController();\n  let active = true;\n  async function load() {\n    try {\n      const response = await fetch(url, { signal: controller.signal });\n      if (!response.ok) throw new Error(`HTTP ${response.status}`);\n      const result = await response.json();\n      if (active) setData(result);\n    } catch (error) {\n      if (active && !controller.signal.aborted) setError(String(error));\n    }\n  }\n  void load();\n  return () => { active = false; controller.abort(); };\n}, [url]);\n```\n\n仍需校验响应结构；示例未执行构建或请求。')]},
 dashboard:{turns:[{...reply('根据销售样例制作看板方案，先确认指标。','看板先展示两月销售总额与渠道变化；当前资料没有订单数，不能生成客单价。可从附件查看样例表格与图形。'),attachments:[file('dashboard-csv','看板数据.csv','渠道,上月,本月\n网页,10000,13000\n门店,20000,18000','text/csv')]},doc('输出布局与交互规格，开发留到下一轮。','已交付看板规格文档，当前没有独立应用预览。','# 销售看板规格\n\n## 指标区\n本月31000，上月30000，环比约3.33%。\n\n## 渠道区\n分组柱状图展示网页与门店；同时提供原始表格。\n\n## 交互\n切换月份重新计算分母；空数据不展示0%增长；未知值与0区分。\n\n## 边界\n预置CSV数据；当前交付为规格与数据预览，不是已开发的看板应用。')]},
 launch:{work:{revision:2,summary:'按依赖推进发布准备，发布前由负责人确认',items:['明确范围与负责人','完成开发、内容与验证','评估风险并人工确认是否发布']},turns:[{...reply('安排两周发布计划，先考虑只有一名开发的情况。','先按串行关键路径拆分：范围确认、开发、测试、发布评估。需要知道负责人和可用测试设备；日程不代表任务已完成。'),status:'cancelled'},doc('继续，把依赖和可延期条件写进计划，交我确认。','已恢复整理，发布前保留人工确认。没有创建日历事件或执行发布。',launchDoc,{review:true})]},
 issues:{turns:[{...reply('根据 Issue 样例整理本周优先级，不要修改远端。','本地连接器资料样例：登录失败影响核心路径优先；导出问题需先复现；图标调整可后排。未访问 GitHub，也未更新任何 Issue。'),attachments:[file('issue-source','Issue导出.md','# GitHub Issue 虚构导出\n\n#41 登录失败：部分手机可复现，影响进入应用。\n#42 CSV导出：列顺序不一致，待确认复现。\n#43 图标间距：不影响操作。')]},reply('给出优先级与验收条件。','| Issue | 优先级 | 验收 |\n| --- | --- | --- |\n| #41 | 高 | 复现条件下可登录，错误反馈明确 |\n| #42 | 中 | 确认复现后核对列顺序 |\n| #43 | 低 | 核对间距且不改变触摸目标 |\n\n优先级为建议，负责人尚未确认。')]},
 handover:{discussion:'我来确认发布窗口；登录问题的复现记录已经补充，先不要宣布可以发布。',turns:[{...reply('请团队协作，汇总项目进展并准备交接。','本地协作分工：Aria 汇总界面待办，Atlas 核对验收边界，我整理依赖。没有调用外部智能体或实时团队服务。'),teamwork:true}, {...reply('@Aria 界面部分有哪些未完成？','活动报名仍为文字原型，登录遮挡需真机复现；不要把设计文档当成已实现页面。'),bot:'designer'}, {...doc('@Atlas 把交接范围整理成文档。','交接文档保留了已完成、待办与待确认边界。','# 项目交接\n\n## 已形成\n报名文字原型、登录问题排查建议与发布计划。\n\n## 待办\n开发报名页；复现并修复登录遮挡；完成真机验收。\n\n## 负责人确认\n李明确认发布窗口；关键缺陷关闭前不发布。\n\n本记录为虚构演示，没有远端任务更新。'),bot:'reviewer'}]},
 }
}


/** Frozen v2/v3 data, used only to recognize untouched old presets and to verify upgrades. */
export function appendLegacyShowcases(data:Snapshot,now:number){return appendExamples(data,now,legacyShowcaseCatalog,examples())}

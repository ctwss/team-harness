/** One coherent fictional project. All outputs are local fixtures, never remote execution. */
import type {ShowcaseExample,ShowcaseTurn} from '../showcase-types'
import {text} from '../i18n'
import {document as doc} from './helpers'
const requirements='# 亲子猜猜 · 需求与验收\n\n## 目标\n家长与4～6岁孩子在晚饭后玩五分钟，通过熟悉的事物自然交流。\n\n## 本版范围\n首页开始、三个主题、轮流猜题、查看本次记录。无需登录，数据仅保留在当前预览。\n\n## 不计入本版\n排行榜、竞争计分、云端账户、教育效果评估。\n\n## 验收\n- 首页可直接开始，主题可切换。\n- 连续完成两题后，两条记录都可查看。\n- 390px宽度下主要操作可见，键盘可以访问按钮。\n- 未接入服务的内容明确说明，不声称已经上线。'
const requirementsV2=requirements+'\n\n## 第二版变更\n猜不出来可以跳过；跳过不计为猜中。结束本轮后显示猜中、跳过与题目明细。\n\n## 新增验收\n猜中一题、跳过一题后，回顾显示猜中1、跳过1；可再玩一轮，旧版保持原样。'
const plan1=['确认使用场景与验收条件','选择设计方向并确认原型','实现第一版与处理验收问题']
const plan2=['保留已确认的三页结构','增加跳过与结束回顾','复核新旧版本并整理交付']
function chapter(title:string,summary:string,revision:number,items:string[]):ShowcaseTurn['milestone']{return {title,summary,plan:{revision,summary,items}}}
function app(stage:'design'|'prototype'|'build',release:1|2|3=1):NonNullable<ShowcaseTurn['development']>{return {stage,name:text('devFamilyName'),direction:'warm',changes:release>1?{'home.title':'今天一起发现小惊喜'}:{},familyRelease:release}}

export function completeProject():ShowcaseExample{return {
 complete:true,share:true,
 work:{revision:3,summary:'第二版已交付；真机验证与真实服务接入留待后续',items:plan2},
 turns:[
 {key:'idea',prompt:'我想做一个亲子猜猜应用，帮我从想法做到可以体验的版本。',answer:'我们先明确使用场景，再形成方案、原型和可体验版本。我负责协调开发，Aria负责交互与视觉，Atlas负责验收。本案例中的协作与执行记录均为本地模拟。',milestone:chapter('01 · 需求访谈','先了解使用者、场景与限制。',1,plan1)},
 {key:'audience',prompt:'面向4～6岁，晚饭后和家长一起玩，每次五分钟，不希望注册。',answer:'已记录：家长陪同、短时使用、无需账号。还需确认题目来源、是否计分，以及猜不出来时怎样结束。'},
 {key:'research',prompt:'这是三位家长的访谈摘要，先按这些内容整理。',answer:'三份摘录共同关注操作简单与自然交流；其中一位希望保留玩过的内容。计分和跳过尚未取得一致，列为待确认项。',attachments:[{id:'project-interviews',name:'亲子访谈.md',type:'text/markdown',size:0,excerpt:'# 家长访谈（虚构样例）\n\n甲：晚上只想玩几分钟，不想注册。\n乙：猜错不要扣分，最好能换一个。\n丙：想看看今天一起猜过什么；不需要排行榜。'}]},
 doc('requirements-v1','需求与验收','请形成需求文档，明确范围和验收条件。','已整理第一版需求。还没有实施页面，先确认范围。',requirements,{milestone:chapter('02 · 范围确认','以五分钟亲子交流为目标，保留可核对的验收条件。',1,plan1)}),
 {key:'scope',prompt:'确认不做排行榜和登录。先做三个主题、本次记录，跳过可以第二版再考虑。',answer:'范围已确认：三主题、开始、猜题和本次记录。将跳过列入后续候选，第一版不以竞争计分评价孩子。',sources:['requirements-v1']},
 {key:'dispatch',prompt:'请你们分工，设计、实现分析和验收条件可以并行准备。',answer:'Aria负责交互与设计方向；我准备数据及状态逻辑；Atlas独立准备验收条件。开发页面依赖原型确认，验收依赖第一版预览。',teamwork:true,milestone:chapter('03 · 并行分析','三项准备工作共用已确认需求，随后汇合到原型决策。',1,plan1)},
 doc('interaction','交互分析','请Aria依据需求说明首页、主题和记录之间的关系。','建议首页保留一个主要动作，主题与记录放在底部导航。猜不出来时暂可换主题；第二版再补充明确的跳过。','# 交互分析\n\n首页 → 猜一题 → 本次记录。主题页可返回首页并保留已有记录。\n\n主动作使用“猜中了，下一题”；没有计分与排行榜。第二版需要区分猜中与跳过。',{bot:'designer',initiator:'developer',startedOffset:72000,duration:24000,dependsOn:['scope','dispatch'],sources:['requirements-v1']}),
 doc('technical','实现说明','同步准备本地数据和状态方案，列出本次不接入的能力。','使用三条固定题目，状态由当前预览持有。记录应累积，切换页面不清空；关闭预览后的持久化和云端同步不在本版范围。','# 实现说明\n\n固定题目：小猫、向日葵、橙子。页面：首页、主题、本次记录。\n\n状态：当前题目索引、已猜中题目。后续追加跳过记录与回顾。\n\n边界：本地交互示例，无模型、账号、云端存储或真实发布。',{startedOffset:74000,duration:22000,dependsOn:['scope','dispatch'],sources:['requirements-v1']}),
 doc('test-plan','验收清单','请Atlas独立准备验收清单，重点检查记录和手机操作。','验收将覆盖连续两题、主题切换、键盘操作与390px布局。是否猜中由用户点击确认，不能把切换题目当成教育效果。','# 验收清单\n\n- 连续完成小猫、向日葵，记录同时包含两项。\n- 切到主题再返回，记录保留。\n- 390px页面无横向溢出，按钮可见。\n- Tab可访问主按钮和底部导航。\n- 第二版需检查跳过不计入猜中。',{bot:'reviewer',initiator:'developer',startedOffset:76000,duration:20000,dependsOn:['scope','dispatch'],sources:['requirements-v1']}),
 {key:'decision',prompt:'同意简化首页，先不要为了五分钟时长做倒计时。',answer:'已确认：以轻松交流为主，无强制倒计时。Aria可以据此给出三种视觉方向。',dependsOn:['interaction','technical','test-plan']},
 {key:'design',prompt:'给我三个设计方向，我想比较后再决定。',answer:'三个方向分别为清晰留白、温暖纸感和安静深色。可打开画廊比较；后续原型采用你选定的方向。',bot:'designer',development:app('design'),deliverable:{key:'design',title:'亲子猜猜 · 设计方向'},dependsOn:['decision'],sources:['interaction'],milestone:chapter('04 · 设计与原型','比较方向，再验证三页之间的操作路径。',1,plan1)},
 {key:'prototype-v1',prompt:'选温暖纸感，先看三页原型。',answer:'已选择温暖纸感。原型展示首页、主题和记录的关系；应用开发将沿用该选择。',bot:'designer',development:app('prototype'),deliverable:{key:'prototype',title:'亲子猜猜 · 交互原型'},dependsOn:['design'],sources:['design']},
 {key:'prototype-v2',annotation:{source:'prototype-v1',content:'标题改为“今天一起发现小惊喜”',anchor:{page:'home',element:'home.title'}},prompt:'首页标题想更亲切一些，改为“今天一起发现小惊喜”，记录页入口保持明显。',answer:'已在原型中调整标题，保留底部记录入口。此改动形成原型第二版，设计方向与应用分别保留自己的版本。',bot:'designer',development:{...app('prototype'),changes:{'home.title':'今天一起发现小惊喜'}},deliverable:{key:'prototype',title:'亲子猜猜 · 交互原型'},dependsOn:['prototype-v1'],sources:['prototype-v1']},
 {key:'implementation',prompt:'原型确认，开始开发第一版，展示任务之间的关系。',answer:'数据与状态准备、页面实现可以分别检查；应用合成依赖确认原型和数据任务；Atlas拿到实际预览后再验收。',dependsOn:['prototype-v2','technical'],teamwork:true,milestone:chapter('05 · 第一版开发','以确认原型和本地状态为输入，形成可体验的应用。',2,['完成题目与状态逻辑','按确认原型实现三页','合成应用并交给Atlas验收'])},
 doc('data-ready','题目与状态说明','按已确认范围准备题目数据，并交给页面任务。','三条固定题目已形成示例数据。先保留第一版实现供验收，记录累积将由连续操作验证。','# 题目与状态说明\n\n| ID | 题目 | 分类 |\n| --- | --- | --- |\n| cat | 小猫 | 动物 |\n| sunflower | 向日葵 | 植物 |\n| orange | 橙子 | 水果 |\n\n```ts\ntype Outcome = "guessed" | "skipped";\n```\n\n本地固定素材，不调用外部生成服务。',{dependsOn:['technical'],sources:['technical']}),
 {key:'app-v1',prompt:'合成第一版预览，交给Atlas检查。',answer:'第一版可体验三页切换、猜题与记录。请打开预览连续完成两题，再查看记录；验收结果将关联这一固定版本。',development:app('build',1),deliverable:{key:'application',title:'亲子猜猜 · 应用'},dependsOn:['prototype-v2','data-ready'],sources:['prototype-v2','data-ready']},
 doc('qa-v1','验收报告','请Atlas检查第一版是否符合记录累积要求。','发现问题：连续完成两题后，记录只保留最后一题。第一版暂不通过验收；已将复现步骤和对应版本交给Nova。','# 第一版验收 · 需修复\n\n## 问题 R-01\n打开应用v1 → 连续点击“猜中了，下一题”两次 → 查看记录。\n\n预期：小猫与向日葵同时保留。实际：只保留向日葵。\n\n影响：无法回看本次全部内容。关联：应用v1、记录状态任务。\n\n主路径其余操作可体验；这是一份本地演示报告，不代表真实设备验收。',{bot:'reviewer',initiator:'developer',dependsOn:['app-v1','test-plan'],sources:['app-v1','test-plan'],milestone:chapter('06 · 验收与修复','保留可复现的旧版，并以修复与复核闭环处理问题。',2,['复现R-01','修复记录累积','由Atlas按原步骤复核'])}),
 {key:'app-fix',prompt:'修复R-01，保留旧版，采用已确认的首页标题。',answer:'已改为累积本次记录，并同步确认过的标题。应用第二个版本用于复核；第一版仍可从版本入口打开并复现原问题。',initiator:'reviewer',development:app('build',2),deliverable:{key:'application',title:'亲子猜猜 · 应用'},dependsOn:['qa-v1'],sources:['qa-v1','prototype-v2']},
 doc('qa-fix','验收报告','请Atlas按原步骤复核修复版本。','R-01已在本地预览复核：两题均保留，主题切换后记录仍可查看。复核结论只针对当前修复版本。','# 修复版复核\n\nR-01：已修复。完成小猫与向日葵后，记录包含两项；切换主题后仍保留。\n\n第一版的原问题仍可复现，未覆盖历史版本。\n\n真实手机键盘、辅助技术及长期存储尚未验收。',{bot:'reviewer',initiator:'developer',dependsOn:['app-fix'],sources:['app-fix','qa-v1']}),
 {key:'experience',prompt:'我体验了修复版，猜不出来只能换主题，还是不够自然。',answer:'这个反馈涉及流程能力。建议第二版加入“跳过这一题”和“结束并回顾”，分别记录猜中与跳过，保持无竞争计分。',dependsOn:['qa-fix'],sources:['app-fix']},
 {key:'iteration-scope',prompt:'按这个方向继续，回顾里要能看到猜中和跳过分别有哪些。',answer:'已确认第二版变更。需要同步需求、交互、状态与验收；当前修复版保持可用，新版本准备完成后再提供。',milestone:chapter('07 · 功能迭代','依据实际体验增加跳过与回顾，计划随范围修订。',3,plan2)},
 doc('requirements-v2','需求与验收','把这次变更写入需求，并列出新增验收条件。','需求第二版已补充跳过、结束回顾和再玩一轮的验收，最初范围仍可查看。',requirementsV2,{dependsOn:['iteration-scope'],sources:['requirements-v1','app-fix']}),
 {key:'prototype-v3',prompt:'请Aria更新交互，把新增操作放得克制一些。',answer:'保留主要动作；下方提供跳过与结束回顾两个次要动作。回顾页分别展示猜中和跳过，再玩一轮会重置本轮记录。',bot:'designer',initiator:'developer',development:app('prototype',3),deliverable:{key:'prototype',title:'亲子猜猜 · 交互原型'},dependsOn:['requirements-v2'],sources:['requirements-v2','prototype-v2']},
 doc('logic-v2','题目与状态说明','请Nova更新本轮记录结构，区分猜中和跳过。','每次操作形成题目与结果记录，跳过不计为猜中。结束回顾从同一记录计算数量，再玩一轮清空当前轮次。','# 第二版题目与状态\n\n```ts\ntype RoundEntry = { itemId: string; outcome: "guessed" | "skipped" };\n```\n\n一次操作追加一项；按outcome计算回顾，不从按钮点击总数推测猜中。\n\n结束进入记录页，再玩一轮清空本轮并回到第一题。旧版仍使用自己的行为。',{dependsOn:['requirements-v2','data-ready'],sources:['requirements-v2']}),
 {key:'app-v2',prompt:'按新原型和状态说明合成第二版，准备验收。',answer:'第二版已提供跳过、结束并回顾、再玩一轮。可以猜中一题、跳过一题，再查看两类记录。此前修复版与第一版保持原样。',development:app('build',3),deliverable:{key:'application',title:'亲子猜猜 · 应用'},dependsOn:['prototype-v3','logic-v2'],sources:['prototype-v3','logic-v2']},
 doc('qa-v2','验收报告','请Atlas检查新增流程及第一版问题是否回归。','本地模拟验收完成：猜中1、跳过1分别展示；重新开始清空本轮；记录累积保持正常。请用户再确认体验。','# 第二版验收\n\n- 猜中小猫、跳过向日葵：回顾显示猜中1、跳过1。\n- 每条记录标明结果，不将跳过计为猜中。\n- 再玩一轮：清空本轮记录，回到第一题。\n- R-01未回归；旧版行为未改变。\n\n结论：本地预览关键路径符合样例验收。真机与真实服务未验收。',{bot:'reviewer',initiator:'developer',dependsOn:['app-v2','qa-fix'],sources:['app-v2','test-plan']}),
 {key:'mobile-check',prompt:'手机上也需要方便操作，390px时新增按钮不能挤在一行。',answer:'次要操作采用可换行布局，保证至少44px触摸高度；记录与结果文字自然换行。手机全屏预览与桌面预览使用同一份固定成果内容。',sources:['app-v2']},
 doc('qa-layout','验收报告','请Atlas补充窄屏与键盘的检查边界。','已补充390px布局与键盘操作的本地验收记录；Web视口模拟不能代替真实手机软键盘与辅助技术验收。','# 第二版补充验收\n\n## 已覆盖的样例路径\n390px布局、主要操作、跳过、回顾、重新开始、版本切换。按钮目标至少44px，页面不横向溢出。\n\n## 交付边界\n本地Web演示；未运行真实模型、远端构建或发布。真机软键盘、读屏与跨设备存储仍待验证。',{bot:'reviewer',initiator:'developer',dependsOn:['mobile-check','app-v2'],sources:['app-v2','qa-v2']}),
 doc('handoff','交付说明','整理交付清单，说明每个成果的用途和版本。','交付清单已关联需求、设计、原型、应用和验收报告。应用三个版本分别保留初版、缺陷修复与功能迭代。','# 亲子猜猜 · 第二版交付\n\n| 成果 | 用途 |\n| --- | --- |\n| 需求与验收v2 | 当前范围及新增验收 |\n| 设计方向 | 三种风格与温暖纸感选择 |\n| 交互原型v3 | 三页与新增操作布局 |\n| 应用v3（产品第二版） | 跳过、结束回顾、再玩一轮 |\n| 验收报告v4 | 窄屏检查与真实验收边界 |\n\n## 版本说明\n应用v1保留R-01；v2修复记录累积；v3对应产品第二版。\n\n## 后续\n真机验证、题目素材授权、是否增加持久化。没有执行发布。',{dependsOn:['qa-layout'],sources:['requirements-v2','design','prototype-v3','app-v2','qa-layout'],milestone:chapter('08 · 交付与交接','汇总实际成果、版本关系与后续边界。',3,plan2)}),
 {key:'share',prompt:'分享要固定版本，后续继续修改不能影响这次交付。',answer:'案例保留首版应用的固定分享快照供对照；打开第二版后也可以创建独立分享。分享、批注和下载都指向选定版本。',sources:['app-v1','app-v2','handoff']},
 {key:'confirm',prompt:'本阶段确认完成。以后再讨论真机验证和内容扩充。',answer:'本阶段交付完成：需求、设计、原型、应用第二版、验收报告与交接说明均可查看。下一步候选为真机验证和内容扩充，尚未开始执行。',sources:['handoff','app-v2'],dependsOn:['handoff']},
 {key:'close',prompt:'最后帮我总结从需求到迭代的关键决策。',answer:'已形成完整项目记录：从五分钟亲子交流出发，取消竞争计分；选择温暖纸感；第一版验收发现记录覆盖并修复；实际体验后增加跳过与回顾；最后交付固定版本及待验证边界。可从阶段标题、任务依赖和成果来源回查每次决策。',sources:['requirements-v2','app-v2','handoff']},
 ]
}}

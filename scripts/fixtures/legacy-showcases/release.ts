import type {ShowcaseExample} from '../../../packages/demo/showcase-types'
import {reply,document,attachment,chapter} from './helpers'
const article='# 亲子猜猜，今天一起发现\n\n每天选一个主题，用线索开启亲子互动。\n\n## 为什么做它\n让家长用身边熟悉的事物，与孩子展开一段短对话。\n\n## 如何开始\n打开主题，读出线索，轮流猜答案。\n\n## 当前范围\n本地概念预览，无需注册；没有上线日期或教育效果数据。'
const article2=article.replace('每天选一个主题，用线索开启亲子互动。','晚饭后留五分钟，选一个孩子感兴趣的主题，一起猜猜答案。').replace('打开主题，读出线索，轮流猜答案。','选主题 → 读线索 → 轮流猜。猜不出来也可以跳过，让聊天自然继续。')
const article3=article2+'\n\n## 体验与反馈\n当前仅邀请小范围体验，入口由负责人补充。请反馈不清楚的操作，不收集孩子姓名或照片。'
const email='# 体验邀请邮件\n\n主题：想邀请你试试亲子猜猜\n\n你好，我们正在准备一个适合饭后五分钟互动的小应用。想邀请你与孩子一起试用，告诉我们哪些操作不清楚。\n\n当前是本地概念预览，没有教育效果结论；体验入口和时间由负责人确认后补充。无需提供孩子姓名或照片。\n\n如果不方便参与，直接忽略即可。谢谢！\n\n## English draft\nWe would like to invite you to a short family guessing activity. This is a concept preview; timing and access details will be confirmed separately. Please do not submit children’s names or photos.'
const training='# 体验支持说明\n\n## 回答范围\n说明选主题、猜题、跳过和查看本次记录。先询问当前页面与操作，不索取孩子个人信息。\n\n## 故障反馈\n记录设备、页面、步骤及预期；截图先去除个人内容。无法确认的问题交给Nova，不承诺上线日期。\n\n## 转交\n内容问题找Aria，交互或状态问题找Nova，发布结论由李明确认。'
const training2=training+'\n\n## 人工确认\n负责人已确认本说明的演示范围与转交角色；真实联系方式与体验入口仍未接入。此记录不代表真实组织培训已完成。'
const schedule='# 亲子猜猜 · 发布准备\n\n| 时间 | 工作 | 依赖 | 负责人 |\n| --- | --- | --- | --- |\n| 第1—2天 | 确认内容与体验范围 | 概念稿 | Aria |\n| 第3—5天 | 准备预览与反馈记录 | 范围确认 | Nova |\n| 第6—8天 | 检查关键交互 | 预览 | Atlas |\n| 第9天 | 确认支持说明与回退 | 检查结论 | 李明 |\n| 第10天 | 决定开始体验或延期 | 人工审核 | 李明 |\n\n关键缺陷未关闭则延期，日期不是自动发布指令。体验入口、设备和名单待负责人确认。'
const schedule2=schedule+'\n\n## 审核交接\n文章v3、邀请邮件v1、支持说明v2已整理。支持说明保留已确认记录，但整体发布准备仍待李明审核。\n\n尚未确认真实体验入口、可用设备和发布窗口；未执行邮件发送、账号连接或部署。\n\n审核通过仅代表这份准备文档被确认，不代表外部发布已经发生。'
export function releaseProject():ShowcaseExample{return {share:'article-v1',complete:false,
 work:{revision:2,summary:'内容准备完成，整体发布准备等待负责人审核',items:['确认真实体验入口与窗口','核对文章、邮件和支持说明','负责人决定体验或延期']},
 messages:[{after:'article-v2',author:'李明',content:'开头现在更自然了。请不要写已经上线；我们还没确定体验入口。'},{after:'training-v2',author:'李明',content:'支持说明的范围我已确认。整体发布计划还需要我单独审核，先不要发送邮件。'}],
 turns:[
 reply('为亲子猜猜准备一次小范围体验发布，从文章到交接都放在这条对话里。','先确认受众和实际可用范围，再准备文章、邀请邮件、支持说明与发布安排。没有得到明确指令前不发送邮件或发布。',{milestone:chapter('01 · 受众与初稿','以实际体验范围约束对外表达。')}),
 reply('面向愿意饭后和孩子玩五分钟的家长，避免宣传教育效果。','语气采用日常邀请，突出短时间互动；不写能力提升、真实用户规模或确定上线日期。'),
 reply('这是编辑约束，入口暂时没有。','已收到：入口用待补充说明，不生成虚构链接；不索取孩子姓名与照片。',{attachments:[attachment('release-brief','编辑要求.md','# 编辑要求\n\n受众：家长。语气：自然邀请。禁止无证据教育效果、用户量和上线宣传。体验入口待负责人确认，不收集孩子姓名或照片。')]}),
 document('article-v1','产品发布文章','Aria，先写一版文章。','初稿说明产品动机、玩法和当前范围，尚未填入体验地址。',article,{bot:'designer'}),
 reply('开头太像介绍，请更像家长日常交流，玩法用短步骤。','会将第一段改为饭后五分钟的邀请，将玩法拆成三步，保留概念预览边界。',{sources:['article-v1']}),
 document('article-v2','产品发布文章','按这两处意见修订，保留初稿供对照。','文章v2已调整开头与玩法；可以打开正文、选择段落，或切换变更查看真实差异。',article2,{bot:'designer',sources:['article-v1'],milestone:chapter('02 · 局部修订','围绕固定文稿修改，不覆盖旧版本。')}),
 reply('李明说不要写已经上线，文章还需要补什么？','补充体验与反馈方式，明确入口待确认，并提醒不提交儿童个人资料。李明的留言保留在同一会话，不另开团队讨论页。'),
 document('article-v3','产品发布文章','补上体验与反馈段落。','文章v3保留日常语气，增加反馈边界；初稿分享仍固定v1。',article3,{bot:'designer',sources:['article-v2']}),
 reply('邀请邮件需要写得更克制，提供中英文，但不要发送。','邮件以自愿参加、可忽略为前提，体验地址和时间待补充。本轮仅起草内容。',{milestone:chapter('03 · 邮件与支持','将同一发布范围转化为不同用途的材料。')}),
 document('email','体验邀请邮件','请输出邮件草稿。','中英文邀请稿已形成，未填写虚构地址，也没有发送邮件。',email,{sources:['article-v3']}),
 reply('邮件和文章会不会相互覆盖版本？','不会。文章v1/v2/v3是一条版本链，邀请邮件是独立成果。来源引用保留各自固定版本，邮件不会变成文章的下一版。',{sources:['article-v3','email']}),
 document('training-v1','体验支持说明','Atlas，编写给支持同事的说明，请负责人审核。','说明包含回答范围、故障收集和转交方式，当前等待范围确认。',training,{bot:'reviewer',review:true,initiator:'developer',sources:['article-v3','email']}),
 reply('支持说明可以确认，但不要写真实联系方式，使用当前角色即可。','该确认只作用于支持说明，不代表整个发布计划通过。将保留确认后的新版本和原版。'),
 document('training-v2','体验支持说明','保留支持说明的确认记录。','支持说明v2记录为人工已确认。文章和整体发布准备仍有各自状态。',training2,{bot:'reviewer',review:true,status:'approved',sources:['training-v1']}),
 reply('请Nova协调两周安排，Atlas列出发布前置检查。','内容、预览检查与支持说明并行准备；发布决定依赖负责人审核，不能以排期到期代替确认。',{key:'dispatch',teamwork:true,milestone:chapter('04 · 准备与审核','把材料、依赖和人工决策汇合到一次交接。')}),
 document('schedule-v1','发布准备','先列出两周安排，暂不要求审核。','安排按依赖推进，最后由李明决定开始体验或延期。此版本只是讨论稿。',schedule,{dependsOn:['dispatch'],sources:['article-v3','email']}),
 document('checks','发布前置清单','Atlas，核对发布准备还有哪些缺口。','真实入口、可用设备、体验名单和窗口未确认。文章没有教育效果宣传；支持说明已有范围确认。','# 发布前置清单\n\n- 真实体验入口：待确认。\n- 测试设备与关键缺陷：待真实检查。\n- 体验名单与窗口：待李明确认。\n- 对外内容：不宣称教育效果。\n- 邮件：仅草稿，未发送。\n\n本案例没有执行外部检查。',{bot:'reviewer',initiator:'developer',dependsOn:['schedule-v1','training-v2'],sources:['schedule-v1','training-v2']}),
 reply('不要把日期到了当作可以发布。先给我最终交接文档审核。','会将缺口列为前置条件，并将整体准备文档标为待审核；不会自动批准或发布。',{dependsOn:['checks']}),
 document('schedule-v2','发布准备','整理第二版交接，明确要求我审核这份发布准备文档。','发布准备v2等待你的审核。可以查看固定文稿、回查来源，确认或继续提出修改；未执行真实发布。',schedule2,{review:true,dependsOn:['checks'],sources:['article-v3','email','training-v2','checks']}),
]}}

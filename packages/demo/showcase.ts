/** Settled, local examples. Importing never schedules runs or changes environment settings. */
import type {Snapshot,Task,Artifact,Message,ConversationWork} from './model'
import type {ChatAttachment} from './attachments'
import {developmentAnswer,developmentTodos,type DevelopmentTurn} from './development'
import {text} from './i18n'

interface Turn {
 prompt:string
 answer:string
 bot?:string
 status?:'succeeded'|'failed'|'cancelled'|'approved'
 document?:string
 development?:DevelopmentTurn
 review?:boolean
 attachments?:ChatAttachment[]
 teamwork?:boolean
}
interface Example {key:string;title:string;turns:Turn[];discussion?:boolean;feedback?:'open'|'resolved';share?:boolean;pausedGoal?:boolean}
const reply=(prompt:string,answer:string):Turn=>({prompt,answer})
const software=(stage:DevelopmentTurn['stage'],direction:DevelopmentTurn['direction']='clear',family=true):Turn=>{
 const development:DevelopmentTurn={stage,direction,name:text(family?'devFamilyName':'devSiteName'),changes:{}}
 return {prompt:'制作'+development.name+'，'+text(({brief:'devBrief',design:'devDesign',prototype:'devPrototype',build:'devBuild'} as const)[stage]),answer:developmentAnswer(development),development}
}
const spec='# 移动端对话体验规范\n\n## 目标\n保持单一输入框，让用户随时找到历史与成果。\n\n## 交互约定\n- 点击成果卡后打开全屏预览。\n- 关闭预览恢复阅读位置和草稿。\n- 轮次列表支持回到最新。\n\n## 验收\n390px 宽度下无横向溢出，操作目标不小于 44px。'
function examples():Example[]{
 const v1=software('build','warm'),v2=software('build','warm')
 v2.prompt='把首页标题改为“今天一起发现小惊喜”，保留温暖纸感。'
 v2.development!.changes={'home.title':'今天一起发现小惊喜'}
 v2.answer='已按页面批注调整首页标题，保留原配色和交互。打开 v2 可对比改动；v1 与分享快照保持原样。'
 return [
  {key:'hello',title:'日常问答 · 轻量回复',turns:[reply('你好，可以帮我做些什么？','可以一起梳理想法、讨论设计、查看文档，也可以从一个具体的软件需求开始。\n\n你可以先描述想解决的问题。')]},
  {key:'explain',title:'概念解释 · 连续追问',turns:[reply('解释一下工作空间与运行环境的关系。','工作空间负责组织对话和成果；运行环境决定 Bot 在哪里执行。一个工作空间可以使用多个运行环境。'),reply('那连接器负责什么？','连接器让 Bot 访问外部应用与资料。它与运行环境独立：前者提供上下文，后者提供执行位置。本演示仅模拟这些连接。'),reply('帮我用一句话总结。','工作空间组织工作，连接器提供资料，运行环境承载执行。')]},
  {key:'table',title:'方案比较 · 表格与列表',turns:[reply('比较侧边栏、底部导航和抽屉，适用于什么场景？','## 导航方式比较\n\n| 方式 | 优点 | 适合场景 |\n| --- | --- | --- |\n| 侧边栏 | 历史随时可见 | 桌面连续工作 |\n| 底部导航 | 单手切换方便 | 少量固定目的地 |\n| 抽屉 | 节省正文空间 | 手机多层内容 |\n\n建议桌面保留侧边栏，手机使用抽屉；成果从正文按需打开。')]},
  {key:'code',title:'技术讨论 · 代码块',turns:[reply('如何取消对话页面离开后的异步请求？','将请求生命周期绑定到页面，用 AbortController 取消尚未完成的请求：\n\n```ts\nconst controller = new AbortController()\nfetch("/api/messages", {signal: controller.signal})\n// 页面离开时调用\ncontroller.abort()\n```\n\n取消后还应避免向已卸载组件写入状态。这是代码展示样例，没有执行网络请求。')]},
  {key:'brief',title:'软件开发 · 需求澄清',turns:[software('brief')]},
  {key:'design-clear',title:'设计选稿 · 清晰留白',turns:[software('design','clear')]},
  {key:'design-warm',title:'设计选稿 · 温暖纸感',turns:[software('design','warm')]},
  {key:'design-night',title:'设计选稿 · 深色方向',turns:[software('design','night')]},
  {key:'prototype',title:'交互原型 · 页面概览',turns:[software('design','warm'),software('prototype','warm')]},
  {key:'family-app',title:'应用预览 · 亲子猜猜',turns:[software('build','warm')]},
  {key:'website',title:'网站预览 · 产品官网',turns:[software('build','clear',false)]},
  {key:'workflow',title:'完整开发 · 从需求到预览',turns:[software('brief'),software('design'),software('prototype','warm'),software('build','warm')]},
  {key:'annotation',title:'页面批注 · 等待修改',turns:[software('build','warm')],feedback:'open'},
  {key:'revision',title:'版本对比 · 批注后修订',turns:[v1,v2],feedback:'resolved',share:true},
  {key:'document',title:'文档交付 · 移动端规范',turns:[{...reply('编写一份移动端对话体验规范文档。','已整理为规范文档，包含目标、交互约定和验收条件。点击文档卡查看正文。'),document:spec}]},
  {key:'review',title:'人工审核 · 待确认交付',turns:[{...reply('生成移动端验收清单，需要人工审核。','验收清单已准备好，等待你检查并确认。'),document:'# 移动端验收清单\n\n- [ ] 抽屉打开与关闭\n- [ ] 草稿恢复\n- [ ] 历史定位\n- [ ] 固定版本批注\n\n此清单是展示样例，未执行真机测试。',review:true}]},
  {key:'approved',title:'已审核 · 文档归档',turns:[{...reply('编写导航交互约定，提交审核。','交互约定已整理。此展示记录保留了人工审核通过状态。'),document:spec,review:true,status:'approved'}]},
  {key:'failure',title:'失败恢复 · 构建检查',turns:[{...reply('修复手机布局并检查构建。','已定位到窄屏按钮换行问题。\n\n模拟构建检查未通过，本轮已停止，尚未交付成果。可以重试，或补充修复要求。'),status:'failed'}]},
  {key:'stopped',title:'主动停止 · 保留已有回复',turns:[{...reply('分析现有导航并整理改进建议。','已检查侧栏与配置入口，发现成果入口重复。\n\n你在整理建议期间停止了本轮；当前保留已生成内容。'),status:'cancelled'}],pausedGoal:true},
  {key:'recovery',title:'继续开发 · 停止后恢复',turns:[{...software('prototype','warm'),status:'cancelled',answer:'原型准备期间已停止，没有替换之前的成果。'},software('build','warm')]},
  {key:'file',title:'附件阅读 · 需求文档',turns:[{...reply('阅读附件，帮我梳理移动端重点。','从需求摘录中整理出三个重点：\n\n1. 唯一主输入框。\n2. 成果主动打开，关闭后恢复草稿。\n3. 历史轮次可快速定位。\n\n附件在上下文的文件列表中可查；这是预置摘录。'),attachments:[{id:'showcase-requirements',name:'移动端需求.md',type:'text/markdown',size:438,excerpt:spec}]}]},
  {key:'data',title:'数据阅读 · CSV 与图像元信息',turns:[{...reply('根据样例数据找出需要关注的页面。','| 页面 | 访问量 | 观察 |\n| --- | --- | --- |\n| 对话 | 1200 | 高频主路径 |\n| 成果 | 420 | 需保持来源入口 |\n| 自定义 | 160 | 适合集中配置 |\n\n这里仅阅读 CSV 摘录；图片只保存文件元信息，没有进行图像识别。'),attachments:[{id:'showcase-csv',name:'页面访问.csv',type:'text/csv',size:96,excerpt:'页面,访问量\n对话,1200\n成果,420\n自定义,160'},{id:'showcase-image',name:'导航草图.png',type:'image/png',size:24832}]}]},
  {key:'team',title:'多人协作 · 人与 Bot 连续讨论',turns:[{...reply('请智能体团队协作，讨论官网导航与移动端显示。','已安排 Aria 梳理信息层级，Atlas 检查交互边界；我汇总实施建议。\n\n建议把配置收进自定义，成果保持独立查找入口。此分工为本地演示。'),teamwork:true},{...reply('@Aria 你如何处理手机导航？','我建议保留抽屉入口，把主阅读区域留给消息；成果采用独立全屏预览，避免窄屏多层标签。'),bot:'designer'},{...reply('@Atlas 请检查这些建议。','需要补充键盘退出、关闭后焦点恢复，以及切换会话时的草稿保存。检查结论已加入本轮讨论。'),bot:'reviewer'}],discussion:true},
  {key:'long',title:'长对话 · 50 轮历史定位',turns:Array.from({length:50},(_,i)=>reply(i===0?'我们分轮讨论对话界面的 50 个细节。':'第 '+(i+1)+' 轮：继续讨论'+['信息层级','草稿保存','成果预览','历史定位','键盘操作'][i%5]+'。','### 第 '+(i+1)+' 轮 · '+['信息层级','草稿保存','成果预览','历史定位','键盘操作'][i%5]+'\n\n'+['优先展示当前问题、回复与必要操作，补充信息通过上下文入口展开。','切换页面保留未发送内容，发送成功后才清空当前草稿。','点击成果卡后打开预览，关闭时恢复原阅读位置。','从轮次入口定位早期讨论，阅读历史时不自动跳回底部。','所有入口可聚焦，弹层关闭后将焦点归还触发按钮。'][i%5]+'\n\n这是第 '+(i+1)+' 轮的预置展示内容，可用刻度条或轮次面板定位。'))},
 ]
}

/** Fill a caller-owned draft; the model persists only after success. Preserve existing samples. */
export function appendShowcaseHistory(data:Snapshot,now:number):number {
 const entries=examples(),existing=new Set([...data.tasks.map(t=>t.id),...data.conversations.map(c=>c.id)])
 let added=0
 for(const [index,example] of entries.entries()){
  const root='showcase-'+example.key
  if(existing.has(root))continue
  const tasks:Task[]=[],artifacts:Artifact[]=[]
  const title='展示 · '+String(index+1).padStart(2,'0')+' '+example.title
  for(const [turnIndex,turn] of example.turns.entries()){
   const bot=data.bots.find(b=>b.id===(turn.bot??'developer'))??data.bots[0]
   const runtime=data.runtimes.find(r=>r.provider===bot?.provider)
   if(!bot||!runtime)throw new Error(text('runtimeMissing'))
   const id=turnIndex?root+'-'+(turnIndex+1):root,started=now-(entries.length-index)*3600000+turnIndex*12000
   const status=turn.status??'succeeded',complete=status==='succeeded'||status==='approved'
   const previous=artifacts.at(-1)
   const task:Task={id,title:turnIndex?turn.prompt:title,prompt:turn.prompt,botId:bot.id,machineId:runtime.machineId,runtimeId:runtime.id,status,started,step:complete?4:2,attempt:1,failFirst:status==='failed',answer:turn.answer,chatOnly:!turn.document&&!turn.development,events:[{status:'queued',at:started},{status:'running',at:started+2000},{status,at:started+8000}],...(turnIndex?{parentTaskId:tasks.at(-1)!.id}:{})}
   if(turn.attachments)task.attachments=turn.attachments
   if(turn.teamwork)task.delegations=data.bots.filter(b=>b.id!==bot.id).map(b=>({botId:b.id,assignment:b.responsibility}))
   if(turn.development)task.development=turn.development
   if(turn.document||turn.development){
    task.output=turn.development?'website':'document';task.reviewRequired=turn.review===true
    if(previous)task.previousArtifactId=previous.id
    if(complete){
     const artifact:Artifact={id:'artifact-'+id,taskId:id,title:turn.development?.name??example.title,kind:task.output,reviewRequired:turn.review===true,version:artifacts.length+1,approved:status==='approved',content:turn.document??turn.answer,created:started+8000,...(previous?{previousArtifactId:previous.id}:{}),...(turn.development?{development:turn.development}:{})}
     task.artifactId=artifact.id;artifacts.push(artifact)
    }
   }
   tasks.push(task)
  }
  data.conversations.push({id:root,title,coordinatorId:tasks[0].botId})
  data.tasks.push(...tasks);data.artifacts.push(...artifacts)
  const last=tasks.at(-1)!,development=last.development
  if(development||example.pausedGoal){
   const work:ConversationWork={rootTaskId:root,goal:{title:development?.name??example.title,status:example.pausedGoal?'paused':development?.stage==='build'?'complete':'active'},plan:{revision:tasks.length,summary:example.title,items:['确认范围与信息层级','确认方向和页面','交付可预览版本']},todos:development?developmentTodos(development.stage,true):[{title:'整理导航改进建议',status:'active'}]}
   data.conversationWork.push(work)
  }
  if(example.discussion){
   const authorRef={id:'member-liming',name:'李明',kind:'human' as const}
   const message:Message={id:root+'-human',conversationId:root,author:'李明',authorRef,content:'我会重点看手机上的阅读体验，配置不要占用太多空间。',created:tasks[0].started+9000}
   data.messages.push(message)
  }
  if(example.feedback&&artifacts.length){
   const feedback={id:root+'-feedback',artifactId:artifacts[0].id,target:'hero' as const,anchor:{page:'home' as const,element:'home.title' as const},content:'标题改为“今天一起发现小惊喜”',status:example.feedback,created:tasks[0].started+10000,...(example.feedback==='resolved'?{revisionTaskId:last.id}:{})}
   data.feedback.push(feedback)
   if(example.feedback==='resolved')last.feedbackIds=[feedback.id]
  }
  if(example.share&&artifacts.length){
   const original=artifacts[0]
   const artifact:Artifact={...original,...(original.development?{development:{...original.development,changes:{...original.development.changes}}}:{})}
   data.shares.push({id:root+'-share',artifact,revoked:false})
  }
  added++
 }
 return added
}

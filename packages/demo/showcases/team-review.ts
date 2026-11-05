import type {ShowcaseExample} from '../showcase-types'

/** 本地记录的协作评审：分工、邀请、集成与工作流确认都是可重放的模拟状态。 */
export const teamReviewConversation:ShowcaseExample={
 turns:[
  {
   key:'plan',startedOffset:0,duration:26000,
   prompt:'我们要给「团队协作评审」做一次完整走查，先帮我把范围和分工列出来。',
   answer:{text:'先按三条线拆：① 交付入口与空态；② 加载、失败与重试；③ 协作与权限提示。分工我列成计划，确认后再派发。'},
   contentStream:{schema:1,items:[
    {id:'team-review:1:thought',type:'thought',text:'需要先确认这次走查是记录型演示还是可以模拟状态，否则边界项无法覆盖。'},
    {id:'team-review:1:plan',type:'tool',tool:'plan',title:'写入评审计划 review-plan.md',status:'succeeded',output:{kind:'plan',title:'评审计划',path:'review-plan.md',status:'accepted',content:'# 团队协作评审计划\n\n## 范围\n- 交付入口与空态\n- 加载、失败与重试\n- 协作与权限提示\n\n## 分工\n- 产品与设计：信息层级、空态文案\n- 前端开发：加载与失败重试\n- 评审：边界清单与回归范围\n'}},
   ]},
  },
  {
   key:'dispatch',startedOffset:90000,duration:34000,teamwork:true,
   prompt:'让多个 Bot 协作：把上面三条线分给团队，并邀请李明加入这次评审。',
   answer:{text:'分工已派发：设计负责信息层级与空态，开发负责加载与失败重试，评审负责边界清单。李明已加入，可以直接在会话里补充关注点。'},
   contentStream:{schema:1,items:[
    {id:'team-review:2:invite',type:'collaboration-invite',inviter:'你',invitee:'李明',inviterIsSelf:true,inviteeKind:'user'},
    {id:'team-review:2:team',type:'tool',tool:'team',title:'派发三条走查线',status:'succeeded',output:{kind:'team',summary:'设计：信息层级与空态；开发：加载与失败重试；评审：边界清单。'}},
   ]},
  },
  {
   key:'review',startedOffset:180000,duration:41000,
   prompt:'评审里最容易被忽略的边界情况有哪些？顺便看下结算集成能不能走通。',
   answer:{text:'三处最容易被漏掉：① 第一次进入且没有任何记录时的空态；② 操作失败后没有重试入口；③ 集成状态是「可用」但用户没有权限时仍然显示可操作按钮。结算集成当前是本地模拟，未连接真实商户。'},
   contentStream:{schema:1,items:[
    {id:'team-review:3:integration',type:'project-integration',integrationId:'stripe-settlement',provider:'stripe',status:'available',owner:true},
    {id:'team-review:3:advice',type:'thought',text:'集成卡片只演示模拟占用；真实支付通道不在本次范围内，避免出现伪造的成功状态。'},
   ]},
  },
  {
   key:'workflow',startedOffset:270000,duration:22000,
   prompt:'把这次走查做成可复用的工作流，需要我确认吗？',
   answer:{text:'需要一个确认：这个工作流会按三条线依次执行 6 次智能体调用。确认后按顺序跑，拒绝就保持当前评审记录。'},
   contentStream:{schema:1,items:[
    {id:'team-review:4:workflow',type:'workflow-confirmation',jobId:'team-review-flow',brief:'按三条走查线依次执行，共 6 次智能体调用',estimatedAgentCalls:6,status:'required',owner:true},
   ]},
  },
  {
   key:'deliverable',startedOffset:330000,duration:38000,dependsOn:['review'],deliverable:{key:'team-review-report',title:'协作评审结论'},
   prompt:'输出评审结论清单，标出必须先修的问题。',
   answer:{text:'结论已写成清单，必须先修的两项是空态缺失和失败无重试；集成权限提示建议同批修掉，其余进入下一轮。'},
   document:'# 协作评审结论\n\n## 必须先修\n- 首次进入的空态缺失，用户无法判断是「没有记录」还是「加载失败」。\n- 失败后没有重试入口，只能刷新页面。\n\n## 建议同批修复\n- 集成状态为「可用」但当前成员无权限时，仍显示可操作按钮。\n\n## 下一轮\n- 移动端窄屏下的操作区换行。\n- 评审记录的重放与导出。\n',
   contentStream:{schema:1,items:[
    {id:'team-review:5:thought',type:'thought',text:'结论要区分「必须先修」和「建议同批」，否则清单会变成无优先级的长列表。'},
   ]},
  },
  {
   key:'checklist',startedOffset:420000,duration:19000,
   prompt:'把结论沉淀成下次评审用的检查表。',
   answer:{text:'检查表已写入 review-checklist.md，共 9 项，覆盖空态、失败重试、权限提示和窄屏布局。'},
   contentStream:{schema:1,items:[
    {id:'team-review:6:write',type:'tool',tool:'file',title:'写入 review-checklist.md',status:'succeeded',output:{kind:'file',operation:'write',path:'review-checklist.md',presentation:'markdown-write',content:'# 协作评审检查表\n\n- [ ] 首次进入是否区分空态与加载态\n- [ ] 失败是否提供重试入口\n- [ ] 权限不足时是否隐藏可操作按钮\n- [ ] 集成状态是否标注为模拟\n- [ ] 窄屏下操作区是否换行\n- [ ] 协作邀请是否可撤销\n- [ ] 工作流确认是否显示调用次数\n- [ ] 结论是否区分优先级\n- [ ] 记录是否可以重放\n'}},
   ]},
  },
 ],
 discussion:'我补充两个关注点：一是失败重试必须在本机可用，不要依赖刷新；二是移动端窄屏下操作区会被截断。',
 messages:[{after:'dispatch',author:'李明',content:'评审清单请把「加载态与失败态」放在最前面，我们上次就是漏了这两个。'}],
 work:{revision:1,summary:'团队协作评审走查',items:['确认范围与分工','邀请成员并派发','边界清单与集成检查','工作流确认','输出结论']},
}

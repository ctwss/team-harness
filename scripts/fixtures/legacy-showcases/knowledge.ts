/** One decision from supplied fictional evidence; no live product/pricing claims. */
import type {ShowcaseExample} from '../../../packages/demo/showcase-types'
import {reply,document,attachment,chapter} from './helpers'
const scope='# 知识库选型约束\n\n20人产品团队，资料散落在个人笔记。首批迁移100篇产品文档。\n\n必需：中文检索、页面权限、Markdown导出。试点预算每月1000元，必须有资料管理员。\n\n本案例所有供应商材料为虚构演示，不代表产品现行规格或价格。'
const evidence='# 供应商资料摘录（虚构演示）\n\nA方案：托管文档，材料称有页面权限、Markdown导出；试点20人每月800元。未说明附件导出。\nB方案：托管知识库，材料称有中文搜索、审计；试点20人每月1200元。未说明Markdown导出。\nC方案：自托管，材料称可导出Markdown；云资源估算每月400元。需团队自行维护权限、备份和升级。\n\n全部数字仅用于本案例，尚未核验实际服务。'
const comparison='# 知识库候选比较\n\n| 候选 | 材料中的费用/月 | 权限 | 导出 | 未确认 |\n| --- | --- | --- | --- | --- |\n| A | 800元 | 页面权限 | Markdown | 附件、中文检索 |\n| B | 1200元 | 待核对细粒度 | 待核对 | 导出与预算例外 |\n| C | 400元资源估算 | 需配置维护 | Markdown | 人力、备份恢复 |\n\n资料来自用户提供的供应商摘录，不是在线测评。费用不含未披露项，不能将C的资源费当总拥有成本。'
const decision='# 知识库试点决定\n\n## 暂定选择\n以A为两周试点候选，不签长期合同。800元/月是材料报价，费用仍需确认。\n\n## 前置检查\n管理员先验证中文检索、页面权限、正文与附件完整导出；任一必需项不满足则暂停迁移。\n\n## 范围\n仅迁移10篇已去敏的样本文档，原100篇目标留待试点通过后。\n\n## 成功条件\n两位成员能检索到指定页面；无权限用户无法打开受限页面；10篇正文与附件均能恢复到独立目录。\n\n## 分工\n李明确认样本与管理员；Aria整理检索任务；Atlas核对权限和导出清单。\n\n本地演示未登录任何供应商，不能宣称已完成测试。'
export function knowledgeProject():ShowcaseExample{return {complete:true,share:'decision',turns:[
 reply('我们20人的产品团队想统一知识库，帮我从需求开始选型。','先梳理资料范围、权限、检索与迁移要求，再比较候选。不会仅按功能数量排名。本案例仅使用你提供的虚构资料。',{key:'start',milestone:chapter('01 · 明确约束','从使用场景确定不可妥协的要求。')}),
 reply('目前100篇产品文档，中文为主，预算每月1000元。','还需确认谁维护资料、是否允许托管、能否导出正文和附件。预算应覆盖20位成员，不能拿单人价格比较。'),
 reply('允许托管，必须控制页面权限、能导出Markdown；暂时没有专职运维。','已将权限与可迁移性列为必需，自托管的维护负担也要计入。请提供候选资料，未核实项保留待确认。',{attachments:[attachment('knowledge-scope','选型需求.md',scope)]}),
 document('scope','选型需求','先把约束写成文档，后面都按它比较。','需求文档已固定。后续新增条件会形成修订，不覆盖本版。',scope,{bot:'designer'}),
 reply('这里有三家供应商的资料，不要联网补齐缺项。','只提取材料明确写出的能力和费用；资料未说明的项目记为待核对，不把宣传当验证结果。',{key:'materials',attachments:[attachment('knowledge-vendors','供应商资料.md',evidence)],fileShares:[{fileId:'knowledge-vendors',origin:'upload',owner:true,teamAccount:true,maxScope:'public',scope:'task',status:'ready',simulated:true}],fileFavorites:[{fileId:'knowledge-vendors',origin:'upload',favorite:false,canChange:true,simulated:true}],fileHistories:[{fileId:'knowledge-vendors',origin:'upload',status:'ready',canRestore:true,changed:false,currentVersionId:'knowledge-v2',simulated:true,versions:[{id:'knowledge-v2',createdAt:1793257200000,author:'成员',file:{...attachment('knowledge-history-v2','供应商资料.md',evidence),reconstructedText:true}},{id:'knowledge-v1',createdAt:1793253600000,author:'成员',file:{...attachment('knowledge-history-v1','供应商资料.md','# 供应商资料摘录（虚构演示）\n\n初稿只记录三家候选，费用与导出能力尚待确认。'),reconstructedText:true}}]}],milestone:chapter('02 · 对比资料','保留来源、不确定性与费用口径。')}),
 document('compare','候选比较','请按要求比较三个候选。','A在材料费用范围内，B超预算，C仅有资源费估算。三者都存在必需项未核实，现阶段不能直接定最终供应商。',comparison,{sources:['scope']}),
 reply('为什么C每月400元，不能直接选它？','400元只是云资源估算，没有值守、升级、权限配置与备份演练的人力。团队没有专职运维，这是一项实际约束，不应把低资源费当最低总成本。',{sources:['compare']}),
 reply('A的中文检索没有说明，这是否是一票否决？','现在是证据缺失，不是已证实不支持。把检索作为试点前置检查；验证失败再淘汰，避免用猜测补齐事实。'),
 reply('请Aria和Atlas分别准备使用测试与风险检查。','Aria负责真实检索任务，Atlas负责权限和可迁移性。两项都以10篇样本为输入，结论汇合后再决定试点。',{key:'dispatch',teamwork:true,contentStream:{schema:1,items:[{id:'knowledge-dispatch-split',type:'chat',text:'先把两份核验范围拆开，两人共用同一批10篇样本文档。'},{id:'knowledge-dispatch-aria',type:'tool',tool:'terminal',title:'给Aria准备检索任务',status:'succeeded'},{id:'knowledge-dispatch-atlas',type:'tool',tool:'terminal',title:'给Atlas准备权限清单',status:'succeeded'}]},milestone:chapter('03 · 分工核验','不同角色围绕同一决策提供证据。')}),
 document('usability','检索任务清单','Aria，给出两位同事可以照着做的检索任务。','准备了按主题、术语和旧标题寻找页面的任务。当前仅列测试方法，尚未在候选产品执行。','# 检索任务\n\n1. 产品同事按“报名失败”找到对应需求。\n2. 设计同事用旧页面标题找回新版。\n3. 两人分别记录找到的页面与耗时。\n\n样本应覆盖中文标题与正文，人工核对是否找到正确页面。',{bot:'designer',initiator:'developer',dependsOn:['dispatch'],sources:['scope']}),
 document('risk','权限与迁移清单','Atlas，列出权限、导出和恢复需要核实什么。','正文导出不等于完整迁移。应同时核对附件、页面层级与无权限用户的访问结果。','# 权限与迁移检查\n\n- 受限页面：管理员可见，未授权账号不可见。\n- 导出：10篇正文、附件清单、内部链接与层级。\n- 恢复：将导出内容放入独立目录，逐项核对。\n- 退出：保留原资料，只对副本操作。\n\n本清单尚未执行。',{bot:'reviewer',initiator:'developer',dependsOn:['dispatch'],sources:['scope']}),
 reply('迁移之前我还需要批准样本文档，暂不上传客户资料。','增加前置条件：李明确认10篇去敏样本后才可试点；当前不进行账号连接、上传或迁移。',{dependsOn:['usability','risk']}),
 reply('如果A的附件无法导出，怎么处理？','停止试点，不迁移剩余90篇。记录缺陷与供应商答复，再评估B的预算例外或其他候选，不以补写说明代替必需能力。'),
 document('decision','试点决定','把暂定选择、前置检查、失败退出和负责人写成试点决定。','建议A作为有条件试点候选，范围收敛到10篇样本。没有执行供应商登录与测试，最终采购仍需真实证据。',decision,{dependsOn:['usability','risk'],sources:['compare','usability','risk'],milestone:chapter('04 · 试点决定','将不确定性变成可检验的下一步。')}),
 reply('试点预算和周期再确认一下。','两周、10篇样本；A的800元/月是资料报价，并非本系统核实的价格。确认实际计费与管理员后才可开始，不预先支付或签约。',{sources:['decision']}),
 reply('到这里先结束，我拿这份决定去和管理员讨论。','已形成需求、候选比较、两份核验清单和试点决定。材料整理已完成，采购与试点尚未执行；下一轮可带回验证结果继续更新判断。',{sources:['decision']}),
]}}

import type {RecordedTraceAction} from '../model'

import type {ProjectCodeWorkspace} from '../conversation/project-code'
import {recordedExpensePlan} from './recorded-expense-plan'

// The full root names were visible in the captured official accessibility snapshot.
export const recordedExpenseTree=['.expo','.gitignore','.manus-starter-init.json','.npmrc','.watchmanconfig','TODO.md','app','app.config.ts','assets','babel.config.js','components','constants','drizzle','drizzle.config.ts','eslint.config.js','expo-env.d.ts','global.css','hooks','lib','metro.config.js','nativewind-env.d.ts','package.json','plan.md','pnpm-lock.yaml','scripts','server','shared','tailwind.config.js','tests','theme.config.d.ts','theme.config.js','tsconfig.json']
/** Reconstructed from the visible v3 Markdown preview and source view; not the original file. */
export const recordedExpenseTodo=[
 '# 交付范围与当前状态','',
 '- [x] 出差行程：在报销中填写、保存、修改并在审批详情展示行程名称、目的地、起止日期与事由；兼容现有本机数据。',
 '- [x] 虚构演示流程：提供明确标注的虚构行程与收据，演示选择示例、相册或拍摄收据，手动核对金额、日期和商户后提交并完成两级本机审批；网页示例流程已验证，原生相机和相册仍待真机验证。',
 '- [x] 相机不可用时明确提示，并提供相册或虚构示例收据作为替代；无权限及其他错误给出相应恢复建议。网页预览中的不可用提示已验证，原生设备情况仍待真机验证。',
 '- [x] 保留现有预算占用、超预算和重复报销规则，不连接真实服务，不发布。','',
 '- [x] 预算占用：区分已通过与待审批金额，提交后占用、退回后释放；按消费月份汇总，草稿不占用，显示可用、超额与金额变化。',
 '- [x] 政策校验：检查缺少凭证、分类额度、相同日期／金额／商户的疑似重复及超预算；在填写、提交和审批详情呈现原因，重要风险需明确确认，编辑自身不应误判重复。',
 '- [x] 会计系统：保留安全、可替换的适配接口，未指定供应商时保持未连接，不发送真实数据或伪造同步成功。','',
 '- [x] 移动工作台与直观导航：在手机上查看示例预算、待办、近期报销，并进入创建与管理流程。',
 '- [ ] 报销：创建、修改和保存草稿，填写金额和费用信息，拍照或选择收据，提供示例政策合规提示、提交、搜索与筛选；当前收据信息需要手动填写，尚未实现 OCR 自动识别。',
 '- [ ] 多级审批：可在本机演示两级流转、查看详情、同意和退回，生成本机消息；真实多人身份、权限及协作后台尚未接入。',
 '- [x] 预算与分析：按消费日期查看本月预算使用、分类和近三个月趋势；示例额度为每月 20,000 元，草稿和已退回记录不计入。',
 '- [ ] 通知、设置和会计系统：提供本机消息、偏好设置和重置确认；会计系统显示未连接，不伪造真实同步，系统推送未接入。',
 '- [x] 本机数据持久化与恢复：本机保存记录和收据小图，展示演示范围、加载、空状态、权限错误、操作反馈，以及存储失败时的重试提示。',
 '- [ ] 响应式、无障碍且精致的移动界面；已配置原生品牌图标并验证 Expo Web 服务和 TypeScript，但相机、权限及原生设备交互尚需真机验证。',
].join('\n')

/** Captured project structure and the explicitly partial/reconstructed files. */
// The ellipsis marks the identifier clipped by the edge of the official screenshot.
const capturedSource=`// 以下仅为官方画面可见的文件片段，并非完整文件。
import type { Expense } from "@/lib/expense-store";

/** 固定演示预算：20,000 元；不代表真实公司的报销政策。 */
export const MONTHLY_BUDGET_CENTS = 2_000_000;

export type BudgetSummary = {
  limitCents: number;
  approvedCents: number;
  pendingCents: number;
  occupiedCents: number;
  availableCents: number;
  overBudgetCents: number;
};

export type PolicyFinding = {
  code: "duplicate" | "over_budget" | "missing_rece…";
  message: string;
};

export type PolicyEvaluation = {
  /** 当前月份已占用的预算，不包含正在评估的记录。 */
  budget: BudgetSummary;
  projectedCents: number;
  duplicateIds: string[];
  findings: PolicyFinding[];
};

/** 本机一致性标记，不是身份认证或密码学签名。 */
export function policyRiskFingerprint(expense: Expen…
  return JSON.stringify([
    expense.date,
    normalizeMerchant(expense.merchant),
    amountInCents(expense.amount),
    evaluation.projectedCents,
    [...evaluation.duplicateIds].sort(),`
const folders=new Set(['.expo','app','assets','components','constants','drizzle','hooks','lib','scripts','server','shared','tests'])
export const recordedExpenseProjectCode:ProjectCodeWorkspace={id:'expense-project',title:'费阅 · 报销与审批',tree:recordedExpenseTree.map(name=>({name,folder:folders.has(name)})),files:[
 {id:'policy',path:'lib/expense-policy.ts',content:capturedSource.replace('// 以下仅为官方画面可见的文件片段，并非完整文件。\n',''),language:'typescript',notice:'本地回放：仅记录官方画面中的代码片段，省略号表示截断，并非完整文件。',embeddedNotice:'官方录屏中 v2 的片段，省略号表示截断，并非当前版本的完整文件。',minVersion:2},
 {id:'plan',path:'plan.md',content:'# 费阅移动应用：实施方案\n\n'+recordedExpensePlan,language:'markdown',notice:'根据官方可见内容转录的实施方案摘录，未取得原文件。'},
 {id:'todo',path:'TODO.md',content:recordedExpenseTodo,language:'markdown',notice:'根据官方可见内容重建的 v3 本地模拟，未取得原文件。',minVersion:3},
],commits:[
 {hash:'790d4fa',message:'Add offline business trip reimbursement demo',author:'manus-agent',created:Date.UTC(2026,9,30,9,4),artifactVersion:3},
 {hash:'9e2fee0',message:'Improve budget occupancy and policy checks',author:'manus-agent',created:Date.UTC(2026,9,30,8,29),artifactVersion:2},
 {hash:'b447674',message:'Build expense reimbursement mobile experience',author:'manus-agent',created:Date.UTC(2026,9,30,8,18),artifactVersion:1},
 {hash:'3f7abe6',message:'Initial project scaffold',author:'manus-agent',created:Date.UTC(2026,9,30,8,9)},
]}
export const recordedExpensePolicyActions:RecordedTraceAction[]=[
 {title:'读取示例策略与预算口径',icon:'file',detail:{kind:'file',path:'lib/expense-policy.ts',content:capturedSource,workspace:recordedExpenseProjectCode,workspaceVersion:2}},
 {title:'读取当前表单、数据与审批界面',icon:'file'},
]

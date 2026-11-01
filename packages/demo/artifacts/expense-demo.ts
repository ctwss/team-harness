/** Local-only, explicitly fictional receipt and approval flow for the expense preview. */
export interface ExpenseDemo {
 schema:1;page:'home'|'receipt'|'edit'|'approval'|'budget'|'settings';status:'draft'|'pending-first'|'pending-second'|'approved'|'rejected'
 receipt:boolean;merchant:string;date:string;amount:string;reviewed:boolean;confirmedRisk:boolean;completed:{merchant:string;date:string;amount:string}[]
}
export type ExpenseAction={type:'page';page:ExpenseDemo['page']}|{type:'sample'}|{type:'edit';field:'merchant'|'date'|'amount';value:string}|{type:'review';value:boolean}|{type:'confirm-risk';value:boolean}|{type:'submit'}|{type:'approve'}|{type:'reject'}
export const expenseDemoInitial=():ExpenseDemo=>({schema:1,page:'home',status:'draft',receipt:false,merchant:'',date:'',amount:'',reviewed:false,confirmedRisk:false,completed:[]})
export function expenseCents(amount:string):number|undefined {
 if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(amount.trim()))return
 const [whole,fraction='']=amount.trim().split('.')
 const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'))
 return cents>0?cents:undefined
}
export function expenseBudget(state:ExpenseDemo){const used=25680+state.completed.reduce((total,item)=>total+(expenseCents(item.amount)??0),0),pending=163600+(['pending-first','pending-second'].includes(state.status)?expenseCents(state.amount)??0:0);return {used,pending,total:used+pending,limit:2000000}}
export function expenseDemoRisk(state:ExpenseDemo){const amount=expenseCents(state.amount);return {overBudget:amount!==undefined&&amount+expenseBudget(state).total>2000000,duplicate:state.completed.some(previous=>previous.merchant.trim()===state.merchant.trim()&&previous.date===state.date&&expenseCents(previous.amount)===amount)}}
function validDate(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const date=new Date(value+'T00:00:00Z');return Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===value}
export function changeExpenseDemo(state:ExpenseDemo,action:ExpenseAction):ExpenseDemo {
 if(action.type==='page')return {...state,page:action.page}
 if(action.type==='sample')return ['pending-first','pending-second'].includes(state.status)?state:{...state,receipt:true,merchant:'星桥商务酒店（虚构）',date:'2026-10-30',amount:'268.00',status:'draft',reviewed:false,confirmedRisk:false,page:'edit'}
 if(action.type==='edit')return (state.status==='draft'||state.status==='rejected')&&action.value.length<=(action.field==='merchant'?100:10)?{...state,[action.field]:action.value,reviewed:false,confirmedRisk:false}:state
 if(action.type==='review')return {...state,reviewed:action.value}
 if(action.type==='confirm-risk')return {...state,confirmedRisk:action.value}
 if(action.type==='submit'){
  const risk=expenseDemoRisk(state)
  if(state.completed.length>=50||!['draft','rejected'].includes(state.status)||!state.receipt||!state.reviewed||!state.merchant.trim()||!validDate(state.date)||expenseCents(state.amount)===undefined||(risk.overBudget||risk.duplicate)&&!state.confirmedRisk)return state
  return {...state,status:'pending-first',page:'approval'}
 }
 if(action.type==='approve')return state.status==='pending-first'?{...state,status:'pending-second'}:state.status==='pending-second'&&state.completed.length<50?{...state,status:'approved',completed:[...state.completed,{merchant:state.merchant,date:state.date,amount:state.amount}]}:state
 return state.status==='pending-first'||state.status==='pending-second'?{...state,status:'rejected',page:'edit',reviewed:false,confirmedRisk:false}:state
}
export const EXPENSE_DEMOS_STORAGE_KEY='team-harness.expense-demo.v1'
function read(storage:Pick<Storage,'getItem'>):Record<string,unknown>{try{const value=JSON.parse(storage.getItem(EXPENSE_DEMOS_STORAGE_KEY)??'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}catch{return {}}}
export function loadExpenseDemo(storage:Pick<Storage,'getItem'>,scope:string):ExpenseDemo {
 const value=read(storage)[scope] as Partial<ExpenseDemo>|undefined
 if(value?.schema===1&&['home','receipt','edit','approval','budget','settings'].includes(value.page??'')&&['draft','pending-first','pending-second','approved','rejected'].includes(value.status??'')&&typeof value.receipt==='boolean'&&typeof value.merchant==='string'&&value.merchant.length<=100&&typeof value.date==='string'&&value.date.length<=10&&typeof value.amount==='string'&&value.amount.length<=10&&typeof value.reviewed==='boolean'&&typeof value.confirmedRisk==='boolean'&&Array.isArray(value.completed)&&value.completed.length<=50&&value.completed.every(item=>item&&typeof item.merchant==='string'&&item.merchant.length<=100&&typeof item.date==='string'&&validDate(item.date)&&typeof item.amount==='string'&&expenseCents(item.amount)!==undefined))return value as ExpenseDemo
 return expenseDemoInitial()
}
export function saveExpenseDemo(storage:Pick<Storage,'getItem'|'setItem'>,scope:string,state:ExpenseDemo){storage.setItem(EXPENSE_DEMOS_STORAGE_KEY,JSON.stringify({...read(storage),[scope]:state}))}

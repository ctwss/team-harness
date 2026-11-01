import {validLocalImageData} from '../local-image'

/** Local display catalog, independent of a particular recorded plan or service availability. */
export const allFeaturePowers = [
 {id:'llm',icon:'sparkles',name:'大语言模型',description:'为网站提供内容理解、生成与适配能力。'},
 {id:'image-generation',icon:'image',name:'图像生成',description:'根据文字或用户输入生成图像。'},
 {id:'stripe',icon:'briefcase',name:'Stripe 集成',description:'通过 Stripe 处理付款与交易。'},
 {id:'maps',icon:'search',name:'地图',description:'提供地点搜索、路线和位置相关功能。'},
 {id:'notification',icon:'mail',name:'通知',description:'按照触发条件发送邮件或站内通知。'},
 {id:'data-api',icon:'activity',name:'数据 API',description:'使用 API 获取和更新网站数据。'},
 {id:'database',icon:'infrastructure',name:'数据库',description:'存储和查询网站的结构化数据。'},
 {id:'file-storage',icon:'folder',name:'文件存储',description:'存储与分发图片、视频和其他文件。'},
 {id:'voice-to-text',icon:'microphone',name:'语音转文字',description:'将语音转换为文字，便于创作与编辑。'},
] as const

/** A recorded mock feature confirmation. No project or external service is changed. */
export interface FeaturePlanEvent {
 id:string;type:'feature-plan';title:string;status:'initiating'|'pending'|'confirmed';readOnly?:boolean;skipped?:boolean
 features:{id:string;text:string}[];styles:{id:string;name:string;description?:string;cover?:string}[];selectedStyleId?:string
 powers:{id:string;name:string;description:string;selected:boolean}[]
 shopify?:{available:boolean;mode?:'connect'|'create';dismissed?:boolean;storeName?:string}
 countdown?:{deadline:number;stopped?:boolean}
}
export type FeaturePlanCommand=
 | {kind:'add';id:string;text:string}|{kind:'edit';id:string;text:string}|{kind:'remove';id:string}
 | {kind:'style';id:string}|{kind:'power';id:string;selected:boolean}|{kind:'shopify';choice:'connect'|'create'|'dismiss'|'remove'}|{kind:'cancel-countdown'}|{kind:'decide';decision:'build'|'skip'}

export function validFeaturePlan(event:FeaturePlanEvent):boolean {
 const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
 const names=(value:unknown,max:number)=>bounded(value,max)&&!!(value as string).trim()
 if(!event||typeof event!=='object'||Object.keys(event).some(key=>!['id','type','title','status','readOnly','skipped','features','styles','selectedStyleId','powers','shopify','countdown'].includes(key))||!names(event.id,200)||event.type!=='feature-plan'||!names(event.title,500)||!['initiating','pending','confirmed'].includes(event.status)||event.readOnly!==undefined&&typeof event.readOnly!=='boolean'||event.skipped!==undefined&&(event.status!=='confirmed'||typeof event.skipped!=='boolean'))return false
 const countdown=event.countdown
 if(countdown!==undefined&&(!countdown||typeof countdown!=='object'||Object.keys(countdown).some(key=>!['deadline','stopped'].includes(key))||!Number.isSafeInteger(countdown.deadline)||countdown.deadline<0||countdown.deadline>8640000000000000||countdown.stopped!==undefined&&typeof countdown.stopped!=='boolean'))return false
 const shopify=event.shopify
 if(shopify!==undefined&&(!shopify||typeof shopify!=='object'||Object.keys(shopify).some(key=>!['available','mode','dismissed','storeName'].includes(key))||typeof shopify.available!=='boolean'||shopify.mode!==undefined&&!['connect','create'].includes(shopify.mode)||shopify.dismissed!==undefined&&typeof shopify.dismissed!=='boolean'||shopify.mode!==undefined&&(!shopify.available||shopify.dismissed===true)||shopify.storeName!==undefined&&(shopify.mode!=='connect'||!names(shopify.storeName,200))))return false
 if(!Array.isArray(event.features)||event.features.length>50||event.features.some(row=>!row||typeof row!=='object'||Object.keys(row).some(key=>!['id','text'].includes(key))||!names(row.id,200)||!names(row.text,500))||new Set(event.features.map(row=>row.id)).size!==event.features.length)return false
 if(!Array.isArray(event.styles)||event.styles.length>20||event.styles.some(row=>!row||typeof row!=='object'||Object.keys(row).some(key=>!['id','name','description','cover'].includes(key))||!names(row.id,200)||!names(row.name,200)||row.description!==undefined&&!bounded(row.description,1000)||row.cover!==undefined&&!validLocalImageData(row.cover))||new Set(event.styles.map(row=>row.id)).size!==event.styles.length||event.selectedStyleId!==undefined&&!event.styles.some(row=>row.id===event.selectedStyleId))return false
 return Array.isArray(event.powers)&&event.powers.length<=30&&!event.powers.some(row=>!row||typeof row!=='object'||Object.keys(row).some(key=>!['id','name','description','selected'].includes(key))||!names(row.id,200)||!names(row.name,200)||!bounded(row.description,1000)||typeof row.selected!=='boolean')&&new Set(event.powers.map(row=>row.id)).size===event.powers.length
}
export function featureCountdownRemaining(event:FeaturePlanEvent,now:number):number{return event.status==='pending'&&!event.readOnly&&event.countdown&&!event.countdown.stopped?Math.max(0,Math.ceil((event.countdown.deadline-now)/1000)):0}
export function applyFeaturePlanCommand(event:FeaturePlanEvent,command:FeaturePlanCommand):void {
 if(event.status!=='pending'||event.readOnly||!command||typeof command!=='object')throw new Error('模拟功能确认不可操作')
 const next:FeaturePlanEvent={...event,features:event.features.map(row=>({...row})),styles:event.styles.map(row=>({...row})),powers:event.powers.map(row=>({...row})),...(event.shopify?{shopify:{...event.shopify}}:{}),...(event.countdown?{countdown:{...event.countdown}}:{})}
 if(command.kind==='cancel-countdown'&&(!next.countdown||next.countdown.stopped||Object.keys(command).length!==1))throw new Error('模拟倒计时不可取消')
 if(next.countdown)next.countdown.stopped=true
 switch(command.kind){
  case 'add':if(Object.keys(command).some(key=>!['kind','id','text'].includes(key))||next.features.some(row=>row.id===command.id))throw new Error('无效的模拟功能');next.features.push({id:command.id,text:command.text});break
  case 'edit':{if(Object.keys(command).some(key=>!['kind','id','text'].includes(key)))throw new Error('无效的模拟功能');const row=next.features.find(row=>row.id===command.id);if(!row)throw new Error('模拟功能不存在');row.text=command.text;break}
  case 'remove':if(Object.keys(command).some(key=>!['kind','id'].includes(key))||!next.features.some(row=>row.id===command.id))throw new Error('模拟功能不存在');next.features=next.features.filter(row=>row.id!==command.id);break
  case 'style':if(Object.keys(command).some(key=>!['kind','id'].includes(key))||!next.styles.some(row=>row.id===command.id))throw new Error('模拟样式不存在');next.selectedStyleId=command.id;break
  case 'power':{if(Object.keys(command).some(key=>!['kind','id','selected'].includes(key))||typeof command.selected!=='boolean')throw new Error('无效的模拟能力');const row=next.powers.find(row=>row.id===command.id);if(!row)throw new Error('模拟能力不存在');row.selected=command.selected;break}
  case 'shopify':{
   if(Object.keys(command).some(key=>!['kind','choice'].includes(key))||!next.shopify?.available||!['connect','create','dismiss','remove'].includes(command.choice)||command.choice==='remove'&&next.shopify.mode!=='create'||command.choice==='dismiss'&&(!!next.shopify.mode||next.shopify.dismissed===true)||(command.choice==='connect'||command.choice==='create')&&(next.shopify.dismissed===true||next.shopify.mode==='connect'))throw new Error('无效的模拟商店选择')
   if(command.choice==='connect'||command.choice==='create'){next.shopify.mode=command.choice;next.shopify.dismissed=false;if(command.choice==='create')delete next.shopify.storeName}
   else{delete next.shopify.mode;delete next.shopify.storeName;next.shopify.dismissed=true}
   break
  }
  case 'cancel-countdown':break
  case 'decide':if(Object.keys(command).some(key=>!['kind','decision'].includes(key))||!['build','skip'].includes(command.decision))throw new Error('无效的模拟确认');next.status='confirmed';next.skipped=command.decision==='skip';break
  default:throw new Error('无效的模拟操作')
 }
 if(!validFeaturePlan(next))throw new Error('无效的模拟功能方案')
 Object.assign(event,next)
}

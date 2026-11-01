/** Foundational configuration and legacy fixtures, independent of model lifecycle. */
import type {Snapshot} from '../../packages/demo/model'
import {text} from '../../packages/demo/i18n'
export function seed():Snapshot {
 const taskId='task-demo'
 return {conversations:[],schema:5,revision:0,theme:'light',notice:'',appConnections:[],
  bots:[
   {id:'designer',name:'Aria',role:'产品与设计',provider:'DSH',color:'#7969d5',enabled:true,defaultMachineId:'workstation',collaborators:['developer','reviewer'],responsibility:'梳理需求、设计信息层级，将确认后的方案交给 Nova。',memory:'记得团队偏好：清晰留白、暖灰配色，先设计再实施。',capabilities:['设计方案','任务交接','成果说明']},
   {id:'developer',name:'Nova',role:'前端开发',provider:'Codex',color:'#487baa',enabled:true,defaultMachineId:'remote',collaborators:['designer','reviewer'],responsibility:'根据设计实现页面，提交可预览版本并处理审核反馈。',memory:'沿用项目组件和样式规范，每轮修改保留成果版本。',capabilities:['代码实施','成果预览','失败重试']},
   {id:'reviewer',name:'Atlas',role:'代码与交付审核',provider:'Claude Code',color:'#38846c',enabled:true,defaultMachineId:'workstation',collaborators:['designer','developer'],responsibility:'检查交互、变更和交付说明，将问题批注交回负责人。',memory:'优先检查关键交互、窄屏布局和成果版本一致性。',capabilities:['检查变更','审核建议','交接']},
  ],
  machines:[
   {id:'workstation',name:'开发工作站',host:'shanghai-dev.local',link:'local',system:'Ubuntu 24.04',location:'本地 · 上海',connected:true,path:'/workspace/starlight',cpu:28,memory:'4.2 / 16 GB',connectionError:false,control:'idle'},
   {id:'remote',name:'远程构建机',host:'hk-dev.example',link:'remote',system:'Linux · ARM64',location:'远程 · 香港',connected:true,path:'/workspaces/starlight',cpu:16,memory:'2.1 / 8 GB',connectionError:false,control:'idle'},
   {id:'sandbox',name:'隔离预览环境',host:'preview.example',link:'remote',system:'Linux · x64',location:'测试环境',connected:false,path:'/preview/starlight',cpu:0,memory:'0 / 4 GB',connectionError:false,control:'idle'},
  ],
  runtimes:[
   {id:'runtime-local-dsh',machineId:'workstation',provider:'DSH',version:'演示环境',state:'ready'},
   {id:'runtime-local-codex',machineId:'workstation',provider:'Codex',version:'演示环境',state:'ready'},
   {id:'runtime-local-claude',machineId:'workstation',provider:'Claude Code',version:'演示环境',state:'ready'},
   {id:'runtime-remote-codex',machineId:'remote',provider:'Codex',version:'演示环境',state:'ready'},
   {id:'runtime-remote-claude',machineId:'remote',provider:'Claude Code',version:'演示环境',state:'login-required'},
   {id:'runtime-sandbox-dsh',machineId:'sandbox',provider:'DSH',version:'未检测到',state:'not-installed'},
   {id:'runtime-sandbox-codex',machineId:'sandbox',provider:'Codex',version:'演示环境',state:'ready'},
  ],
  tasks:[{reviewRequired:true,output:'website',id:taskId,title:'设计并实现星河产品官网',prompt:'设计一页清晰的产品官网，包含价值说明、团队协作和开始使用入口。',botId:'developer',machineId:'workstation',runtimeId:'runtime-local-codex',status:'succeeded',started:0,step:4,attempt:1,failFirst:false,answer:{text:''},events:[{status:'succeeded',at:0}],artifactId:'artifact-demo',contentStream:{schema:1,items:[{id:'task-demo:1:answer',type:'answer'},{id:'task-demo:1:artifact',type:'artifact',artifactId:'artifact-demo'}]}}],
  conversationWork:[{rootTaskId:taskId,goal:{title:'设计并实现星河产品官网',status:'complete'},plan:{revision:1,summary:'围绕产品官网形成可预览成果',items:['整理页面内容与信息层级','实现页面并检查关键交互']},todos:[{title:'交付官网预览',status:'done'}]}],
  artifacts:[{kind:'website',reviewRequired:true,id:'artifact-demo',taskId,title:'星河产品官网',version:1,approved:false,content:'设计与实施说明：导航、价值说明、团队协作与开始使用入口。成果为本地静态演示，不包含真实发布。',created:0,presentation:{headline:'星河产品官网',action:text('previewAction'),summary:text('previewSub')}}],
  resources:[
   {id:'app',name:'starlight-preview',kind:'预览应用',region:'开发环境',status:'ready',load:22},
   {id:'storage',name:'team-artifacts',kind:'对象存储',region:'演示资源',status:'ready',load:14},
   {id:'queue',name:'team-execution',kind:'执行队列',region:'演示资源',status:'ready',load:8},
  ],
  messages:[{id:'message-seed',author:'Aria',content:'官网的设计与实施版本已准备好。@Atlas 请检查交互与交付说明。',created:0},{id:'message-seed-human',author:'李明',authorRef:{id:'member-liming',name:'李明',kind:'human'},content:'先确认整体方向，再细化页面。',created:0}],
  shares:[],feedback:[]}
}

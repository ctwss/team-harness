/** Foundational configuration; conversation examples are added separately. */
import type {Snapshot} from './model'
export function seed():Snapshot {
 return {conversations:[],projects:[{id:'project-starlight',name:'Starlight 官网',websiteFamilyId:'website-project-starlight'},{id:'project-expense',name:'报销助手'}],schema:6,revision:0,theme:'light',notice:'',appConnections:[],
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
  tasks:[],
  conversationWork:[],
  artifacts:[],
  resources:[
   {id:'app',name:'starlight-preview',kind:'预览应用',region:'开发环境',status:'ready',load:22},
   {id:'storage',name:'team-artifacts',kind:'对象存储',region:'演示资源',status:'ready',load:14},
   {id:'queue',name:'team-execution',kind:'执行队列',region:'演示资源',status:'ready',load:8},
  ],
  members:[{id:'member-liming',name:'李明'}],
  messages:[],
  shares:[],feedback:[]}
}

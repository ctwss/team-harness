import { pendingTasks, type FeedbackTarget, type Page, type Snapshot, type ConnectionInput } from './model'
export type ExperienceAction =
 | {kind:'navigate';page:Page;id?:string}
 | {kind:'chooseBot';id:string}
 | {kind:'toggleBot'|'connect'|'failure';id:string}
 | {kind:'addConnection';input:ConnectionInput}
 | {kind:'prepareRuntime'|'launchRuntime';id:string}
 | {kind:'control';id:string;action:'request'|'take'|'release'}
 | {kind:'reply';id:string;content:string}
 | {kind:'feedback';id:string;target:FeedbackTarget;content:string}
 | {kind:'revise';id:string;botId:string}
export function pendingCount(data:Snapshot):number {
 return pendingTasks(data).length+data.machines.filter(m=>m.control==='requested').length
}
export const sampleFiles=[
 {path:'src/App.tsx',content:'export function App() {\n  return <main>\n    <h1>星河，让协作更简单</h1>\n    <button>探索团队工作流</button>\n  </main>\n}'},
 {path:'src/theme.css',content:':root {\n  --background: #ffffff;\n  --text: #34322d;\n  --radius: 12px;\n}'},
 {path:'README.md',content:'# Starlight\n\n设计 → 实施 → 审核 → 分享\n本文件是本地演示样例。'},
]

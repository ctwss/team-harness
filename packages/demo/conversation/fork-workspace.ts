/** Recorded device check for a local demonstration; never reads or creates a Git workspace. */
export type ForkWorkspaceState='checking'|'ready'|'offline'|'missing'|'not-git'|'unsupported'|'error'
export type ForkWorkspaceStrategy='reuse'|'worktree'
export interface ForkWorkspace {deviceName:string;state:ForkWorkspaceState;simulated:true}
export interface ForkWorkspaceChoice {deviceName:string;strategy:ForkWorkspaceStrategy;simulated:true}
const validName=(name:unknown)=>typeof name==='string'&&!!name.trim()&&name.length<=200
export function validForkWorkspace(value:unknown):value is ForkWorkspace {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const item=value as Record<string,unknown>
 return Object.keys(item).every(key=>['deviceName','state','simulated'].includes(key))&&validName(item.deviceName)&&['checking','ready','offline','missing','not-git','unsupported','error'].includes(String(item.state))&&item.simulated===true
}
export function validForkWorkspaceChoice(value:unknown):value is ForkWorkspaceChoice {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const item=value as Record<string,unknown>
 return Object.keys(item).every(key=>['deviceName','strategy','simulated'].includes(key))&&validName(item.deviceName)&&(item.strategy==='reuse'||item.strategy==='worktree')&&item.simulated===true
}
export function canForkWorkspace(workspace:ForkWorkspace,strategy:ForkWorkspaceStrategy):boolean {
 return validForkWorkspace(workspace)&&(strategy==='reuse'?workspace.state!=='offline':strategy==='worktree'&&workspace.state==='ready')
}

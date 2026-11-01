/** Recorded request presentation only: selecting it never accesses a device or folder. */
export interface ExecutionTargetRequest {kind:'device'|'sandbox'|'parent-sandbox';deviceId?:string;deviceName?:string;folderPath?:string;simulated:true}
export function validExecutionTargetRequest(value:unknown):value is ExecutionTargetRequest {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const request=value as Record<string,unknown>,bounded=(v:unknown,max:number)=>typeof v==='string'&&v.trim().length>0&&v.length<=max
 if(Object.keys(request).some(key=>!['kind','deviceId','deviceName','folderPath','simulated'].includes(key))||!['device','sandbox','parent-sandbox'].includes(String(request.kind))||request.simulated!==true)return false
 if(request.kind==='device')return bounded(request.deviceId,240)&&(request.deviceName===undefined||bounded(request.deviceName,200))&&(request.folderPath===undefined||bounded(request.folderPath,1000))
 return request.deviceId===undefined&&request.deviceName===undefined&&request.folderPath===undefined
}

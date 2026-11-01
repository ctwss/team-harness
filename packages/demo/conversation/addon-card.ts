/** Local addon snapshots contain text, never executable plugin code or remote URLs. */
export interface AddonOutput {
 kind:'addon';addonId:string;title:string;placement:'step'|'reply';widget?:{id:string;addonId:string;resourceId?:string};resource?:{id:string;addonId:string;content:string};error?:string;readOnly?:boolean;hidden?:boolean
}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
const allowed=(value:object,keys:string[])=>Object.keys(value).every(key=>keys.includes(key))
export function validAddonOutput(output:AddonOutput):boolean {
 if(!output||typeof output!=='object'||!allowed(output,['kind','addonId','title','placement','widget','resource','error','readOnly','hidden'])||output.kind!=='addon'||!named(output.addonId,200)||!named(output.title,500)||!['step','reply'].includes(output.placement)||output.error!==undefined&&!named(output.error,1000)||output.readOnly!==undefined&&typeof output.readOnly!=='boolean'||output.hidden!==undefined&&typeof output.hidden!=='boolean')return false
 if(output.widget!==undefined&&(!output.widget||typeof output.widget!=='object'||!allowed(output.widget,['id','addonId','resourceId'])||!named(output.widget.id,200)||!named(output.widget.addonId,200)||output.widget.resourceId!==undefined&&!named(output.widget.resourceId,200)))return false
 if(output.resource!==undefined&&(!output.resource||typeof output.resource!=='object'||!allowed(output.resource,['id','addonId','content'])||!named(output.resource.id,200)||!named(output.resource.addonId,200)||!named(output.resource.content,20000)))return false
 return true
}
export function canOpenAddon(item:{status:'running'|'succeeded'|'failed';output?:{kind:string}}):boolean {
 const output=item.output
 if(item.status!=='succeeded'||!output||output.kind!=='addon')return false
 const addon=output as AddonOutput
 return !!addon.widget&&!!addon.resource&&!addon.error&&!addon.hidden&&!addon.readOnly&&addon.widget.addonId===addon.addonId&&addon.resource.addonId===addon.addonId&&(addon.widget.resourceId===undefined||addon.widget.resourceId===addon.resource.id)
}
export function addonCardState(status:'running'|'succeeded'|'failed',error:string|undefined,groupState:'running'|'waiting'|'stopped'|'failed'|'completed'):'loading'|'stopped'|'failed'|'ready' {
 if(status==='failed'||error)return 'failed'
 if(status==='running')return groupState==='running'||groupState==='waiting'?'loading':'stopped'
 return 'ready'
}

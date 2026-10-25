interface Disclosure {process?:boolean;groups:Record<string,boolean>}
const choices=new Map<string,Disclosure>()
/** Ephemeral user choices survive history eviction; attempts use separate delivery keys. */
export function readDisclosure(key?:string):Disclosure{return key?choices.get(key)??{groups:{}}:{groups:{}}}
export function writeDisclosure(key:string|undefined,patch:Partial<Disclosure>){if(!key)return;const value={...readDisclosure(key),...patch};choices.delete(key);choices.set(key,value);if(choices.size>1000)choices.delete(choices.keys().next().value!)}
export function clearDisclosures(){choices.clear()}

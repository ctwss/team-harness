import {computed,ref,watch,type Ref} from 'vue'
import {capabilitySession,capabilitySections,readCapabilitySection,type CapabilitySection} from '../../../packages/demo/capabilities'
import {capabilitySettingsKey,settingsPages} from '../../../packages/demo/settings'
import {isCustomizePage} from '../../../packages/demo/workspace-navigation'
import type {Page} from '../../../packages/demo/model'
import type {Word} from '../../../packages/demo/i18n'

interface Options {page:Ref<Page>;id:Ref<string>;section:Ref<string>;initialOpen:boolean;resourceSection:()=>string|undefined;onOpen:()=>void;onClose:()=>void}
export function useSettingsController(options:Options){
 const cache=ref(capabilitySession()),error=ref(''),selected=ref<Word>('generalSettings'),routeOpen=ref(options.initialOpen)
 const capabilitiesOpen=ref(false),section=ref<CapabilitySection>(readCapabilitySection(localStorage)),objectId=ref('')
 const visible=computed(()=>capabilitiesOpen.value||routeOpen.value)
 function open(next:string,id=''){error.value='';section.value=capabilitySections.find(item=>item.id===next)?.id??'connectors';objectId.value=id;selected.value=capabilitySettingsKey(section.value);capabilitiesOpen.value=true;options.onOpen()}
 function select(key:Word){const page=settingsPages.find(item=>item.key===key);if(!page)throw new Error('Unknown settings view: '+key);selected.value=key;if(page.capability)open(page.capability)}
 function close(){capabilitiesOpen.value=false;routeOpen.value=false;options.onClose()}
 watch([options.page,options.section,options.id],()=>{if(isCustomizePage(options.page.value))open(options.section.value,options.page.value==='infrastructure'||options.resourceSection()==='resources'?'resources':options.id.value)},{immediate:true})
 return {cache,error,selected,routeOpen,visible,capabilitiesOpen,section,objectId,open,select,close}
}

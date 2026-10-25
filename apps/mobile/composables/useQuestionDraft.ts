import {computed,onUnmounted,shallowRef} from 'vue'
import type {TaskQuestion} from '../../../packages/demo/conversation/question'
import {mobileQuestionDrafts} from '../model'
export function useQuestionDraft(question:()=>TaskQuestion|undefined){
 const revision=shallowRef(0),release=mobileQuestionDrafts.subscribe(()=>revision.value++)
 onUnmounted(release)
 return computed(()=>{revision.value;return mobileQuestionDrafts.get(question())})
}

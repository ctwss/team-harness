import type {Word} from './i18n'
import type {IconName} from './icons'
/** Shared starting points only fill a draft; sending remains an explicit user action. */
export const assistantExamples:readonly {id:string;title:Word;hint:Word;prompt:Word;icon:IconName}[]=[
 {id:'build',title:'assistantExampleBuild',hint:'assistantExampleBuildHint',prompt:'assistantExampleBuildPrompt',icon:'build'},
 {id:'research',title:'assistantExampleResearch',hint:'assistantExampleResearchHint',prompt:'assistantExampleResearchPrompt',icon:'tasks'},
 {id:'learn',title:'assistantExampleLearn',hint:'assistantExampleLearnHint',prompt:'assistantExampleLearnPrompt',icon:'sparkles'},
]

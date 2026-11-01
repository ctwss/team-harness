import type {Word} from './i18n'
import type {IconName} from './icons'
/** Shared starting points only fill a draft; sending remains an explicit user action. */
export const assistantExamples:readonly {id:string;title:Word;hint:Word;prompt:Word;icon:IconName}[]=[
 {id:'build',title:'assistantExampleBuild',hint:'assistantExampleBuildHint',prompt:'assistantExampleBuildPrompt',icon:'build'},
 {id:'research',title:'assistantExampleResearch',hint:'assistantExampleResearchHint',prompt:'assistantExampleResearchPrompt',icon:'tasks'},
 {id:'learn',title:'assistantExampleLearn',hint:'assistantExampleLearnHint',prompt:'assistantExampleLearnPrompt',icon:'sparkles'},
 {id:'demo-question',title:'manusQuestionTitle',hint:'manusQuestionHint',prompt:'manusQuestionPrompt',icon:'sparkles'},
 {id:'demo-research',title:'manusResearchTitle',hint:'manusResearchHint',prompt:'manusResearchPrompt',icon:'search'},
 {id:'demo-document',title:'manusDocumentTitle',hint:'manusDocumentHint',prompt:'manusDocumentPrompt',icon:'tasks'},
 {id:'demo-spreadsheet',title:'manusSpreadsheetTitle',hint:'manusSpreadsheetHint',prompt:'manusSpreadsheetPrompt',icon:'tasks'},
 {id:'demo-code',title:'manusCodeTitle',hint:'manusCodeHint',prompt:'manusCodePrompt',icon:'terminal'},
 {id:'demo-website',title:'manusWebsiteTitle',hint:'manusWebsiteHint',prompt:'manusWebsitePrompt',icon:'build'},
 {id:'demo-decision',title:'manusDecisionTitle',hint:'manusDecisionHint',prompt:'manusDecisionPrompt',icon:'tasks'},
]

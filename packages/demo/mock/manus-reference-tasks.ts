import type {Task} from '../model'
import {text} from '../i18n'
import {plainSummary} from '../turn-navigation'

/** Titles observed in the official task list. The prompts still use the local mock. */
export const manusReferenceTasks=[
 {id:'spreadsheet',title:'生成12条虚构任务记录表格并统计状态',prompt:text('manusSpreadsheetPrompt'),icon:'listChecks'},
 {id:'document',title:'编写浏览器存储入门报告并生成文档',prompt:text('manusDocumentPrompt'),icon:'tasks'},
 {id:'code',title:'在临时目录创建并运行 Python 文本统计脚本',prompt:text('manusCodePrompt'),icon:'fileCode'},
 {id:'research',title:'比较三种浏览器本地存储方式及适用场景',prompt:text('manusResearchPrompt'),icon:'bookOpen'},
 {id:'question',title:'解释浏览器本地存储并举例',prompt:text('manusQuestionPrompt'),icon:'activity'},
 {id:'website',title:'制作并验证专注清单网页小程序',prompt:text('manusWebsitePrompt'),icon:'listChecks'},
] as const

/** Recognize only the exact recorded example, never a similar user request. */
export function manusReferenceTask(id:Task['manusScenario'],prompt:string){
 return manusReferenceTasks.find(item=>item.id===id&&item.prompt===prompt)
}

/** Old, untouched auto-generated titles can display the observed title without rewriting history. */
export function defaultManusReferenceTitle(task:Pick<Task,'manusScenario'|'prompt'|'title'>){
 const reference=manusReferenceTask(task.manusScenario,task.prompt)
 return reference&&task.title===plainSummary(task.prompt).slice(0,60)?reference.title:task.title
}

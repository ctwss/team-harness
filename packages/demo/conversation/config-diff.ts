import {contentDiff} from '../artifacts/content'
import type {ConfigSuggestionEvent} from './config-suggestion'
export type ConfigDiffMode='diff'|'before'|'after'
export function configInstructionText(instruction:NonNullable<ConfigSuggestionEvent['instruction']>,mode:ConfigDiffMode):string {
 if(mode==='before')return instruction.before
 if(mode==='after')return instruction.after
 const result=contentDiff(instruction.before,instruction.after)
 return result.lines.map(line=>(line.kind==='add'?'+ ':line.kind==='remove'?'- ':'  ')+line.text).join('\n')+(result.truncated?'\n…':'')
}

import {createHighlighterCore} from 'shiki/core'
import {createJavaScriptRegexEngine} from 'shiki/engine/javascript'
import light from 'shiki/themes/one-light.mjs'
import dark from 'shiki/themes/github-dark.mjs'
import editorLight from 'shiki/themes/github-light.mjs'

const grammars={typescript:()=>import('@shikijs/langs/typescript'),javascript:()=>import('@shikijs/langs/javascript'),tsx:()=>import('@shikijs/langs/tsx'),jsx:()=>import('@shikijs/langs/jsx'),json:()=>import('@shikijs/langs/json'),shellscript:()=>import('@shikijs/langs/shellscript'),python:()=>import('@shikijs/langs/python'),css:()=>import('@shikijs/langs/css'),html:()=>import('@shikijs/langs/html'),sql:()=>import('@shikijs/langs/sql'),go:()=>import('@shikijs/langs/go'),yaml:()=>import('@shikijs/langs/yaml'),rust:()=>import('@shikijs/langs/rust'),markdown:()=>import('@shikijs/langs/markdown')}
const aliases:Record<string,keyof typeof grammars>={ts:'typescript',js:'javascript',bash:'shellscript',sh:'shellscript',shell:'shellscript',py:'python',yml:'yaml',md:'markdown'}
const core=createHighlighterCore({themes:[light,dark,editorLight],langs:[],engine:createJavaScriptRegexEngine()})
const pending=new Map<string,Promise<void>>()
/** Generated HTML comes exclusively from Shiki's escaped code tokens; no source HTML is trusted. */
export async function highlightCode(source:string,hint:string,variant:'chat'|'editor'='chat'):Promise<string|undefined>{
 const name=aliases[hint.toLowerCase()]??hint.toLowerCase()
 if(!Object.hasOwn(grammars,name))return
 const language=name as keyof typeof grammars,highlighter=await core
 if(!pending.has(language)){
  const load=grammars[language]().then(module=>highlighter.loadLanguage(module.default)).catch(error=>{pending.delete(language);throw error})
  pending.set(language,load)
 }
 await pending.get(language)
 return highlighter.codeToHtml(source,{lang:language,themes:{light:variant==='editor'?'github-light':'one-light',dark:'github-dark'},defaultColor:'light',tokenizeTimeLimit:1000})
}

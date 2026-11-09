/** Render a bounded, non-executing LaTeX excerpt as Markdown and math. */
function replaceCommand(source:string,name:string,format:(content:string)=>string):string {
 const token='\\'+name
 let result='',position=0
 while(position<source.length){
  const start=source.indexOf(token,position)
  if(start<0){result+=source.slice(position);break}
  result+=source.slice(position,start)
  let cursor=start+token.length
  if(/[A-Za-z]/.test(source[cursor]??'')){result+=token;position=cursor;continue}
  if(source[cursor]==='*')cursor++
  while(/\s/.test(source[cursor]??''))cursor++
  if(source[cursor]!=='{'){result+=source.slice(start,cursor);position=cursor;continue}
  const begin=++cursor;let depth=1
  for(;cursor<source.length&&depth;cursor++){
   if(source[cursor]==='\\'&&/[{}]/.test(source[cursor+1]??'')){cursor++;continue}
   if(source[cursor]==='{')depth++
   else if(source[cursor]==='}')depth--
  }
  if(depth){result+=source.slice(start);break}
  result+=format(source.slice(begin,cursor-1));position=cursor
 }
 return result
}

export function latexPreviewMarkdown(source:string):string {
 const protectedParts:string[]=[]
 const keep=(value:string)=>'\u0000LATEX'+(protectedParts.push(value)-1)+'\u0000'
 let value=source.replace(/\\begin\{(?:verbatim|lstlisting)\}([\s\S]*?)\\end\{(?:verbatim|lstlisting)\}/g,(_,content:string)=>keep('\n\n```\n'+content.trim()+'\n```\n\n'))
 value=value.replace(/(^|[^\\])%[^\n]*/g,'$1')
 const document=value.indexOf('\\begin{document}')
 if(document>=0)value=value.slice(document+'\\begin{document}'.length).replace(/\\end\{document\}[\s\S]*$/,'')
 value=value.replace(/\\begin\{equation\*?\}([\s\S]*?)\\end\{equation\*?\}/g,(_,content:string)=>keep('\n\n$$\n'+content.trim()+'\n$$\n\n'))
 value=value.replace(/\\begin\{(align\*?|aligned|gather\*?)\}([\s\S]*?)\\end\{\1\}/g,(_, _name:string,content:string)=>keep('\n\n$$\n\\begin{aligned}\n'+content.trim()+'\n\\end{aligned}\n$$\n\n'))
 value=value.replace(/\\\[([\s\S]*?)\\\]/g,(_,content:string)=>keep('\n\n$$\n'+content.trim()+'\n$$\n\n'))
 value=value.replace(/\\\(([\s\S]*?)\\\)/g,(_,content:string)=>keep('$'+content.trim()+'$'))
 value=value.replace(/\$\$[\s\S]*?\$\$|\$(?:\\.|[^$\n])+\$/g,match=>keep(match))
 for(const [_name,prefix] of [['title','#'],['section','##'],['subsection','###'],['subsubsection','####']] as const)value=replaceCommand(value,_name,content=>'\n\n'+prefix+' '+content+'\n\n')
 for(const [name,marker] of [['textbf','**'],['textit','*'],['emph','*'],['texttt','`']] as const)value=replaceCommand(value,name,content=>marker+content+marker)
 value=value.replace(/\\begin\{(?:itemize|enumerate)\}|\\end\{(?:itemize|enumerate)\}/g,'\n').replace(/\\item\b[ \t]*/g,'\n- ').replace(/\\(?:maketitle|tableofcontents|noindent)\b/g,'').replace(/\\([%&#_{}])/g,'$1').replace(/\n{3,}/g,'\n\n').trim()
 return value.replace(/\u0000LATEX(\d+)\u0000/g,(_,index:string)=>protectedParts[Number(index)]??'')
}

import assert from 'node:assert/strict'
import {attachmentReaderKind,isChatTextFile} from '../packages/demo/attachments'
import {latexPreviewMarkdown} from '../packages/demo/conversation/latex-preview'

const source=String.raw`\documentclass{article}
\begin{document}
\section{报销说明}
\textbf{金额}为 \(x+1\)。 % 注释不显示
\begin{equation}a^2+b^2=c^2\end{equation}
\begin{itemize}\item 票据\item 审批\end{itemize}
\begin{verbatim}\section{保留源码} % 内容
\end{document}\end{verbatim}
\end{document}`
const preview=latexPreviewMarkdown(source)
assert.match(preview,/## 报销说明/)
assert.match(preview,/\*\*金额\*\*/)
assert.ok(preview.includes('$x+1$')&&preview.includes('$$\na^2+b^2=c^2\n$$'),'inline and display equations are retained as math')
assert.ok(preview.includes('- 票据')&&preview.includes('- 审批'))
assert.ok(preview.includes('```\n\\section{保留源码} % 内容\n\\end{document}\n```'),'verbatim content is not interpreted as a heading, comment or document boundary')
assert.ok(!preview.includes('documentclass')&&!preview.includes('注释不显示'))
assert.equal(attachmentReaderKind({id:'tex',name:'示例.tex',type:'text/plain',size:1}),'latex')
assert.equal(isChatTextFile('示例.tex'),true)
assert.equal(latexPreviewMarkdown('\\section{未闭合'),'\\section{未闭合','incomplete input remains visible')
console.log('PASS LaTeX excerpt: bounded text, protected formulas and verbatim, source compatibility')

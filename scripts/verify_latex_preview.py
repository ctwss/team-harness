"""Read a recorded LaTeX excerpt in the shared workspace without executing it."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_latex_preview(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        with TemporaryDirectory(prefix='th-latex-') as directory:
            upload=Path(directory)/'公式上传.tex';upload.write_text('\\section{上传测试}\n$x+1$',encoding='utf-8')
            command('upload','input[type=file]',str(upload))
            wait("document.querySelector('[data-chat-attachments]')?.textContent.includes('公式上传.tex')")
        command('fill','[data-primary-editor=true]','本地公式阅读测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        assert evaluate(f"{STORE}.tasks[0].attachments.some(file=>file.name==='公式上传.tex'&&file.excerpt.includes('上传测试'))"),'the actual .tex upload is read as text'
        source='\\section{报销计算}\n金额为 \\(x+1\\)。\n\\begin{equation}a^2+b^2=c^2\\end{equation}'
        file={'id':'local-tex','name':'计算.tex','size':len(source.encode()),'type':'text/plain','excerpt':source}
        events=[{'id':'latex','type':'resource','file':file},{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';button=turn+' [data-testid=content-resource] .th-inline-resource';wait('!!document.querySelector('+json.dumps(button)+')')
        command('click',button);reader='[data-testid=workspace-attachment]';wait('document.querySelector('+json.dumps(reader)+')?.textContent.includes("报销计算")')
        wait("!!document.querySelector('[data-testid=latex-preview] .katex')")
        assert evaluate("document.querySelector('[data-testid=latex-preview] h2')?.textContent==='报销计算'")
        command('click','[data-latex-mode=source]');wait("document.querySelector('[data-testid=latex-source]')?.textContent.includes('section')")
        assert evaluate("document.querySelector('[data-latex-mode=source]').getAttribute('aria-pressed')==='true'")
        command('click','[data-latex-mode=preview]');wait("!!document.querySelector('[data-testid=latex-preview] .katex')")
        assert evaluate("document.querySelector('[data-testid=attachment-reader-body]').textContent.includes('未编译完整 LaTeX 文档')")
        command('press','Escape');wait('!document.querySelector('+json.dumps(reader)+')')
        no_overflow();check(client+' LaTeX excerpt, equation rendering, source toggle and workspace close')

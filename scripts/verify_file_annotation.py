"""A code annotation stays tied to the recorded file, attempt and draft reference."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_file_annotation(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','检查这份脚本');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        code={'id':'annotation-code','name':'report.py','size':80,'type':'text/plain','excerpt':'total = 1\nprint(total)\n'}
        html={'id':'annotation-html','name':'page.html','size':80,'type':'text/html','excerpt':'<main>\n<h1>标题</h1>\n</main>'}
        events=[{'id':'echo-file','type':'resource','file':code},{'id':'echo-html','type':'resource','file':html},{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.attachments="+json.dumps([code,html],ensure_ascii=False)+";task.answer='已收到代码。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        turn='[data-turn-id="'+task+'"]';upload=turn+' [data-testid=message-attachments] [title="report.py"]'
        wait('!!document.querySelector('+json.dumps(upload)+')');command('scrollintoview',upload);command('click',upload)
        wait("!!document.querySelector('[data-testid=file-annotate-toggle]')")
        command('click','[data-testid=file-annotate-toggle]');wait("!!document.querySelector('[data-annotation-line=\"2\"]')")
        line='[data-annotation-line="2"]';command('click',line);editor='[data-testid=file-annotation-editor]'
        wait('!!document.querySelector('+json.dumps(editor+' textarea')+')')
        wait('document.activeElement===document.querySelector('+json.dumps(editor+' textarea')+')')
        command('fill',editor+' textarea','请说明输出');command('click','[data-annotation-save]');wait('!document.querySelector('+json.dumps(editor)+')')
        wait("!!document.querySelector('[data-annotation-mark]')");command('click','[data-annotation-mark]')
        wait('document.querySelector('+json.dumps(editor+' textarea')+')?.value==="请说明输出"');command('fill',editor+' textarea','请解释这一行');command('click','[data-annotation-save]')
        wait('!document.querySelector('+json.dumps(editor)+')');command('click','[data-annotation-mark]');wait('!!document.querySelector('+json.dumps(editor)+')')
        command('press','Escape');wait('!document.querySelector('+json.dumps(editor)+')');assert evaluate("document.activeElement===document.querySelector('[data-annotation-mark]')")
        no_overflow();command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        composer=':is([data-testid=task-composer],.task-composer) [data-testid=context-references]'
        wait('document.querySelector('+json.dumps(composer)+')?.textContent.includes("report.py")')
        assert evaluate('document.querySelector('+json.dumps(composer+' textarea')+')?.value==="请解释这一行"')
        command('reload');wait('!!document.querySelector('+json.dumps(composer+' [data-reference-open]')+')')
        details='[data-testid=composer-context-details]'
        if not evaluate('document.querySelector('+json.dumps(details)+')?.open'):
            command('click',details+' summary');wait('document.querySelector('+json.dumps(details)+')?.open')
        command('click',composer+' [data-reference-open]');wait("!!document.querySelector('[data-testid=workspace-attachment] [data-selected=true]')")
        assert evaluate("document.querySelector('[data-testid=workspace-attachment] [data-selected=true]').textContent.includes('print(total)')"),'reference reopens the exact recorded line'
        command('click','[data-testid=file-annotate-toggle]');wait("!!document.querySelector('[data-annotation-mark]')");command('click','[data-annotation-mark]');wait('!!document.querySelector('+json.dumps(editor)+')')
        command('click','[data-annotation-delete]');wait("!document.querySelector('[data-annotation-mark]')")
        command('click',line);wait('!!document.querySelector('+json.dumps(editor)+')');command('fill',editor+' textarea','保留的批注');command('click','[data-annotation-save]')
        wait('!document.querySelector('+json.dumps(editor)+')');command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        html_upload=turn+' [data-testid=inline-html-card] .th-inline-html-open';command('scrollintoview',html_upload);command('click',html_upload)
        wait("!!document.querySelector('[data-html-frame]')");assert evaluate("!document.querySelector('[data-testid=file-annotate-toggle]')"),'HTML visual preview does not offer source annotation'
        command('click','[data-html-source]');wait("!!document.querySelector('[data-testid=file-annotate-toggle]')");command('click','[data-testid=file-annotate-toggle]')
        wait('!!document.querySelector('+json.dumps(line)+')');command('click',line);wait('!!document.querySelector('+json.dumps(editor)+')');command('fill',editor+' textarea','调整标题');command('click','[data-annotation-save]')
        wait("!!document.querySelector('[data-annotation-mark]')");command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        command('scrollintoview',html_upload);command('click',html_upload);wait("!!document.querySelector('[data-html-frame]')")
        assert evaluate("!document.querySelector('[data-testid=file-annotate-toggle]')"),'reopening the same HTML in visual preview clears source-only availability'
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        if not evaluate('document.querySelector('+json.dumps(details)+')?.open'):
            command('click',details+' summary');wait('document.querySelector('+json.dumps(details)+')?.open')
        html_ref=composer+' [data-reference-open][aria-label^="page.html"]';wait('!!document.querySelector('+json.dumps(html_ref)+')');command('scrollintoview',html_ref);command('click',html_ref)
        wait("document.querySelector('[data-html-source]')?.getAttribute('aria-pressed')==='true' && document.querySelector('[data-testid=workspace-attachment] [data-selected=true]')?.textContent.includes('标题')")
        if not evaluate("document.querySelector('[data-testid=file-annotate-toggle]')?.getAttribute('aria-pressed')==='true'"):
            wait("!!document.querySelector('[data-testid=file-annotate-toggle]')");command('click','[data-testid=file-annotate-toggle]')
        wait("!!document.querySelector('[data-annotation-mark]')");command('click','[data-annotation-mark]');wait('!!document.querySelector('+json.dumps(editor)+')');command('click','[data-annotation-delete]')
        wait("!document.querySelector('[data-annotation-mark]')");command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        command('fill','[data-primary-editor=true]','请根据批注解释');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].parentTaskId==="+json.dumps(task)+f" && {STORE}.tasks[0].status==='succeeded'")
        ref=evaluate(f'{STORE}.tasks[0].references[0]')
        assert ref['kind']=='file' and ref['taskId']==task and ref['origin']=='upload' and ref['summary']=='print(total)' and ref['request']=='保留的批注'
        command('reload');wait(f"{STORE}.tasks[0].references[0].id==="+json.dumps(ref['id']))
        no_overflow();check(client+' '+str(width)+': code line, draft annotation, edit/delete, fixed-source reopen and submitted reference')

        # The source selection must keep exact offsets across lines and exclude the gutter.
        def open_code():
            if client=='desktop':desktop('task/'+task)
            else:mobile('task','?id='+task)
            wait('!!document.querySelector('+json.dumps(upload)+')')
            command('scrollintoview',upload);command('click',upload)
            wait("document.querySelectorAll('[data-testid=workspace-attachment] [data-code-text]').length>=2")
        def select_code():
            evaluate("(()=>{const lines=document.querySelectorAll('[data-testid=workspace-attachment] [data-code-text]'),r=document.createRange(),s=getSelection();r.setStart(lines[0].firstChild,2);r.setEnd(lines[1].firstChild,5);s.removeAllRanges();s.addRange(r);document.dispatchEvent(new Event('selectionchange'));return true})()")
            wait("!!document.querySelector('[data-testid=code-selection-toolbar]:not([hidden])')")
        open_code();select_code();command('click','[data-code-selection-edit]')
        wait("!!document.querySelector('[data-testid=code-selection-toolbar] textarea')")
        assert evaluate("document.querySelector('[data-code-selection-send]').disabled"),'an empty modification cannot be sent'
        command('press','Escape');wait("!document.querySelector('[data-testid=code-selection-toolbar]:not([hidden])')")
        assert evaluate("!!document.querySelector('[data-testid=workspace-attachment]')"),'Escape closes only the selection input'
        select_code();command('click','[data-code-selection-edit]');wait("!!document.querySelector('[data-testid=code-selection-toolbar] textarea')")
        command('fill','[data-testid=code-selection-toolbar] textarea','调整这两行');command('press','Enter')
        wait("!document.querySelector('[data-testid=workspace-attachment]')")
        prior=evaluate(f'{STORE}.tasks[0].id');command('fill','[data-primary-editor=true]','请修改选中代码');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].id!=="+json.dumps(prior)+f" && {STORE}.tasks[0].status==='succeeded'")
        selected=evaluate(f'{STORE}.tasks[0].references[0]')
        assert selected['taskId']==task and selected['origin']=='upload' and selected['summary']=='tal = 1\nprint' and selected['request']=='调整这两行',selected
        open_code();select_code();command('click','[data-code-selection-quote]')
        wait("!document.querySelector('[data-testid=workspace-attachment]')")
        prior=evaluate(f'{STORE}.tasks[0].id');command('fill','[data-primary-editor=true]','请解释选中代码');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].id!=="+json.dumps(prior)+f" && {STORE}.tasks[0].status==='succeeded'")
        quoted=evaluate(f'{STORE}.tasks[0].references[0]')
        assert quoted['taskId']==task and quoted['summary']=='tal = 1\nprint' and not quoted.get('request'),quoted
        no_overflow();check(client+' '+str(width)+': multi-line source selection, cancel, modify and quote')

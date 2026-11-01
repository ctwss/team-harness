"""The answer's all-files control opens a scoped file-management dialog."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import zipfile
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_task_files_dialog(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1416','827'] if client=='desktop' else ['390','844']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        example='[data-testid=assistant-example-demo-code]'
        if client=='desktop':command('click','details:has('+example+') > summary')
        else:command('click','.mobile-examples-toggle')
        command('scrollintoview',example);command('click',example)
        wait("!!document.querySelector('[data-primary-editor=true]')?.dataset.editorSource")
        command('focus','[data-primary-editor=true]');command('press','Enter')
        wait(f"{STORE}.tasks[0].manusScenario==='code' && {STORE}.tasks[0].status==='succeeded'")
        task=evaluate(f'{STORE}.tasks[0].id');trigger='[data-turn-id='+json.dumps(task)+'] [data-testid=answer-all-files]'
        wait('!!document.querySelector('+json.dumps(trigger)+')');command('fill','[data-primary-editor=true]','保留的续聊草稿')
        command('scrollintoview',trigger);command('focus',trigger);command('press','Enter')
        dialog='[data-testid=task-files-dialog]';library=dialog+' [data-testid=conversation-file-library]'
        wait('document.querySelectorAll('+json.dumps(library+' [data-reply-file]')+').length===2')
        assert evaluate('document.querySelector('+json.dumps(library+' [data-file-group="unknown"]')+').querySelectorAll("[data-reply-file]").length===2'),'undated reply files remain in an explicit unknown-date group'
        assert evaluate('(()=>{const d=document.querySelector('+json.dumps(dialog)+').closest("[role=dialog]"),r=d.getBoundingClientRect();return d.getAttribute("aria-modal")==="true"&&r.left>=0&&r.right<=innerWidth+1&&r.height<=innerHeight+1})()'),'the file manager is a contained modal'
        assert evaluate('document.querySelector('+json.dumps(library)+').textContent.includes("text_stats.py") && document.querySelector('+json.dumps(library)+').textContent.includes("example.txt")'),'the dialog lists the actual reply files'
        batch=library+' [data-file-batch-open]';command('scrollintoview',batch);command('click',batch)
        mode=library+' [data-file-download-mode]';wait('!!document.querySelector('+json.dumps(mode)+')')
        items=mode+' [data-batch-entry] input';assert evaluate('document.querySelectorAll('+json.dumps(items)+').length')==2
        first=evaluate('document.querySelector('+json.dumps(mode+' [data-batch-entry]')+').dataset.batchEntry')
        command('click',mode+' [data-batch-entry='+json.dumps(first)+'] input');assert evaluate('document.querySelector('+json.dumps(mode+' [aria-label="全选文件"]')+').indeterminate'),'partial selection is represented correctly'
        command('press','Escape');wait('!document.querySelector('+json.dumps(mode)+')')
        assert evaluate('!!document.querySelector('+json.dumps(dialog)+')'),'cancelling batch selection keeps the file dialog open'
        command('click',batch);wait('!!document.querySelector('+json.dumps(mode)+')');command('click',mode+' [aria-label="全选文件"]')
        download=mode+' [data-download-archive]';wait('!document.querySelector('+json.dumps(download)+').disabled')
        with TemporaryDirectory(prefix='team-harness-task-files-') as directory:
            destination=Path(directory)/'files.zip';command('scrollintoview',download);command('download',download,str(destination))
            with zipfile.ZipFile(destination) as archive:
                names=archive.namelist();assert len(names)==2 and archive.testzip() is None
                assert any('text_stats.py' in name for name in names) and any('example.txt' in name for name in names)
        command('click',mode+' [data-file-batch-cancel]');wait('!document.querySelector('+json.dumps(mode)+')')
        file=library+' [data-reply-file$=":file:0"]';command('scrollintoview',file);command('focus',file);command('press','Enter')
        wait("document.querySelector('[data-testid=attachment-reader-body]')?.textContent.includes('def main(')")
        command('press','Escape');wait("!document.querySelector('[data-testid=attachment-reader-body]')")
        wait('!!document.querySelector('+json.dumps(dialog)+') && document.activeElement===document.querySelector('+json.dumps(file)+')')
        no_overflow();command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(trigger)+')')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留的续聊草稿'"),'opening and closing files keeps the conversation draft'
        check(client+' task-files modal, exact previews, batch selection, ZIP and focus restoration')

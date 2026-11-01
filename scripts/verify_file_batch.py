"""File management switches between browsing and locally available ZIP selection."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import zipfile
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def verify_file_batch(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport','1416','827');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
        if client=='desktop':desktop('task/example-project-32')
        else:command('set','viewport','390','844');mobile('task','?id=example-project-32')
        upload_text='const value = 1;\n';reply_text='本地回复全文\n'
        files=[{'id':'kind-image','name':'界面.png','type':'image/png','size':0},{'id':'kind-slides','name':'方案.pptx','type':'application/vnd.openxmlformats-officedocument.presentationml.presentation','size':0},{'id':'kind-sheet','name':'统计.csv','type':'text/csv','size':0},{'id':'kind-media','name':'录音.mp3','type':'audio/mpeg','size':0},{'id':'kind-code','name':'main.ts','type':'text/plain','size':len(upload_text.encode()),'excerpt':upload_text,'reconstructedText':True}]
        reply={'id':'kind-code','name':'result.txt','type':'text/plain','size':len(reply_text.encode()),'excerpt':reply_text,'reconstructedText':True}
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==='example-project-32');task.attachments="+json.dumps(files,ensure_ascii=False)+";const event={id:'batch-reply-resource',type:'resource',file:"+json.dumps(reply,ensure_ascii=False)+"};if(task.contentStream)task.contentStream.items.push(event);else task.contentStream={schema:1,items:[event,{id:'batch-final',type:'answer'}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait("!!document.querySelector('[aria-label=关联内容]')")
        click('关联内容')
        if client=='desktop':
            target='[role=menuitem]:has([data-related-option="context:files"])'
            command('scrollintoview',target)
            wait("(()=>{const e=document.querySelector('"+target+"'),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
            command('click',target)
        else:click('文件')
        library='[data-testid=conversation-file-library]'
        wait("!!document.querySelector('"+library+" [data-file-batch-open]')")
        assert evaluate("!document.querySelector('"+library+" [data-file-download-mode]') && !document.querySelector('"+library+" [data-download-archive]')"),'browsing has no persistent selection controls'
        for category,file_id in [('slides','kind-slides'),('spreadsheet','kind-sheet'),('image','kind-image'),('media','kind-media'),('code','kind-code')]:
            tab=library+' [data-file-kind='+json.dumps(category)+']';command('scrollintoview',tab);command('click',tab)
            assert evaluate("document.querySelector('"+tab+"').getAttribute('aria-pressed')==='true' && document.querySelector('"+library+" [data-context-file-open="+json.dumps(file_id)+"]') && document.querySelectorAll('"+library+" [data-context-file-open]').length===1"),'category selection filters actual recorded files'
        command('scrollintoview',library+' [data-file-kind=all]');command('click',library+' [data-file-kind=all]')
        search=library+' [aria-label="搜索本次对话的文件"]';command('fill',search,'没有匹配的名称')
        wait("document.querySelector('"+library+"').textContent.includes('没有匹配')")
        command('click',library+' [data-file-batch-open]')
        mode=library+' [data-file-download-mode]';wait("!!document.querySelector('"+mode+"')")
        all_box=mode+' [aria-label="全选文件"]';items=mode+' [data-batch-entry] input'
        count=evaluate("document.querySelectorAll('"+items+"').length")
        assert count>2 and evaluate("document.querySelector('"+mode+"').textContent.includes('摘要及不可用原件不提供下载') && document.querySelectorAll('"+mode+" [data-batch-entry^=upload]').length===1 && document.querySelectorAll('"+mode+" [data-batch-entry^=reply]').length===1"),'batch mode includes complete local text from both origins and excludes summaries'
        assert evaluate("document.querySelector('"+mode+" [data-download-archive]').disabled"),'empty selection cannot download'
        first=evaluate("document.querySelector('"+mode+" [data-resource-family]').dataset.resourceFamily")
        command('click',mode+' [data-resource-family='+json.dumps(first)+'] input')
        assert evaluate("document.querySelector('"+all_box+"').indeterminate"),'a partial selection is indicated'
        command('press','Escape');wait("!document.querySelector('"+mode+"')")
        wait("document.activeElement===document.querySelector('"+library+" [data-file-batch-open]')")
        assert evaluate("document.querySelector('"+search+"').value==='没有匹配的名称'"),'cancelling keeps the browsing filter'
        command('click',library+' [data-file-batch-open]');wait("!!document.querySelector('"+mode+"')")
        assert evaluate("document.querySelectorAll('"+items+":checked').length===0"),'reentering starts with no selection'
        command('click',all_box);wait("!document.querySelector('"+mode+" [data-download-archive]').disabled")
        with TemporaryDirectory(prefix='team-harness-file-batch-') as directory:
            destination=Path(directory)/'selected.zip'
            export=mode+' [data-download-archive]'
            wait("(()=>{const e=document.querySelector('"+export+"'),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
            command('download',export,str(destination))
            with zipfile.ZipFile(destination) as archive:
                assert len(archive.namelist())==count and archive.testzip() is None
                content=[archive.read(name).decode('utf8') for name in archive.namelist()]
                assert upload_text in content and reply_text in content, 'same-id upload and reply both preserve their own full content'
                assert sum(value.startswith('# ') for value in content)==count-2
        last=evaluate("Array.from(document.querySelectorAll('"+mode+" [data-resource-family]')).at(-1).dataset.resourceFamily")
        command('scrollintoview',mode+' [data-resource-family='+json.dumps(last)+']')
        cancel=mode+' [data-file-batch-cancel]'
        wait("(()=>{const e=document.querySelector('"+cancel+"'),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click',cancel);wait("!document.querySelector('"+mode+"')")
        wait("document.activeElement===document.querySelector('"+library+" [data-file-batch-open]')")
        no_overflow();check(client+' file categories, browsing, partial selection, cancellation, focus and recorded-content ZIP')

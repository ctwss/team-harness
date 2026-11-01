"""Recorded user plan files keep their own slot and open the existing file reader."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def verify_user_plan_attachment(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    command('set','viewport','1440','900');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task='example-project-32'
    content='# 本地实施计划\n\n第一步：确认需求。'
    plan={'id':'user-plan','name':'实施计划.md','size':len(content.encode()),'type':'text/markdown','excerpt':content,'reconstructedText':True,'userPlan':{'createdAt':1793420000000}}
    note={'id':'user-note','name':'说明.txt','size':4,'type':'text/plain','excerpt':'note','reconstructedText':True}
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.attachments="+json.dumps([plan,note],ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait('window.__TEAM_APP__?.ready === true')
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        root='[data-turn-id="'+task+'"]';button=root+' [data-user-plan="user-plan"]';bubble=root+' [data-testid=user-bubble]'
        wait('!!document.querySelector('+json.dumps(button)+')')
        assert evaluate('!!(document.querySelector('+json.dumps(button)+').compareDocumentPosition(document.querySelector('+json.dumps(bubble)+'))&Node.DOCUMENT_POSITION_FOLLOWING)'),'plan precedes the user message bubble'
        assert evaluate('document.querySelector('+json.dumps(button)+').textContent.includes("创建于")')
        assert evaluate('!document.querySelector('+json.dumps(root+' [data-testid=message-attachments] [data-message-file="user-plan"]')+') && !!document.querySelector('+json.dumps(root+' [data-testid=message-attachments] [data-message-file="user-note"]')+')'),'dedicated plan is not duplicated and other files remain in the normal grid'
        command('scrollintoview',button);command('focus',button);command('press','Enter')
        wait("document.querySelector('[data-testid=workspace-attachment]')?.textContent.includes('确认需求')")
        assert evaluate("document.querySelector('[data-testid=attachment-download]')?.getAttribute('aria-label')==='下载本地重建副本'")
        with TemporaryDirectory(prefix='team-harness-plan-download-') as directory:
            destination=Path(directory)/'plan.md';command('download','[data-testid=attachment-download]',str(destination));assert destination.read_text()==content,'the reader exports the complete recorded reconstruction'
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        wait('document.activeElement===document.querySelector('+json.dumps(button)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(button)+')')
        no_overflow();check(client+' '+str(width)+': plan slot order, existing file reader, focus and reload')
    desktop('task/'+task)
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+"),file=task.attachments.find(item=>item.id==='user-plan');file.upload={status:'uploading',progress:10};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait('!!document.querySelector('+json.dumps(root+' [data-message-file="user-plan"]')+')')
    assert evaluate('!document.querySelector('+json.dumps(button)+') && document.querySelector('+json.dumps(root+' [data-message-file="user-plan"]')+').textContent.includes("上传中")'),'an unfinished plan remains an upload status, not a completed plan card'
    check('unfinished plan uses existing disabled upload status')

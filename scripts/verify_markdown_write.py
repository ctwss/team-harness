"""Only explicitly recorded Markdown writes receive the dedicated card."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_markdown_write(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地 Markdown 写入组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        write={'id':'markdown-write','type':'tool','tool':'file','title':'写入报告','status':'succeeded','output':{'kind':'file','operation':'write','presentation':'markdown-write','path':'/demo/report.md','before':'旧版内容','content':'# 本地报告\n\n只读示例\n'}}
        ordinary={'id':'ordinary-file','type':'tool','tool':'file','title':'普通文件写入','status':'succeeded','output':{'kind':'file','operation':'write','path':'/demo/ordinary.md','content':'普通内容'}}
        stopped={'id':'markdown-stopped','type':'tool','tool':'file','title':'停止写入','status':'running','output':{'kind':'file','operation':'write','presentation':'markdown-write','path':'/demo/stopped.md','content':''}}
        events=[{'id':'markdown-intro','type':'chat','text':'整理文档。'},write,ordinary,stopped,{'id':'markdown-answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        card=turn+' [data-testid=markdown-write-card][data-step-item-id=markdown-write]';stopped_card=turn+' [data-testid=markdown-write-card][data-step-item-id=markdown-stopped]'
        wait('!!document.querySelector('+json.dumps(card)+') && !!document.querySelector('+json.dumps(stopped_card)+')')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("report.md") && document.querySelector('+json.dumps(card)+').textContent.includes("3 行") && document.querySelector('+json.dumps(stopped_card)+').textContent.includes("写入已停止") && !document.querySelector("[data-testid=markdown-write-card][data-step-item-id=ordinary-file]")')
        launch=card+' button';command('scrollintoview',launch);command('click',launch)
        detail='[data-testid=tool-detail][data-tool-id=markdown-write]';wait('!!document.querySelector('+json.dumps(detail)+')')
        assert evaluate('document.querySelector('+json.dumps(detail)+').textContent.includes("只读示例")')
        click('修改前');wait('document.querySelector('+json.dumps(detail)+').textContent.includes("旧版内容")')
        click('修改后');wait('document.querySelector('+json.dumps(detail)+').textContent.includes("只读示例")')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait('!document.querySelector('+json.dumps(detail)+')');wait('document.activeElement===document.querySelector('+json.dumps(launch)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('!!document.querySelector('+json.dumps(card)+')');no_overflow()
        check(client+' explicit Markdown write, line count, stopped state, workspace and refresh')

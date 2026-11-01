"""Recorded browser-connector suggestions remain local and permission scoped."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_browser_suggestion(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地浏览器连接建议测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def suggestion(ident,status,**extra):return {'id':ident,'type':'browser-suggestion','suggestionId':'suggestion-'+ident,'connectorName':'模拟浏览器','status':status,'domains':['example.test','docs.example.test'],'owner':True,**extra}
        events=[{'id':'answer','type':'answer'},suggestion('missing','not-installed'),suggestion('disabled','not-enabled'),suggestion('ready','ready'),suggestion('other','ready',owner=False),suggestion('readonly','ready',readOnly=True)]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';missing=turn+' [data-browser-suggestion-id=missing]';disabled=turn+' [data-browser-suggestion-id=disabled]';ready=turn+' [data-browser-suggestion-id=ready]';wait('!!document.querySelector('+json.dumps(missing)+')')
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-browser-suggestion-id=other] button')+') && !document.querySelector('+json.dumps(turn+' [data-browser-suggestion-id=readonly] button')+')')
        command('scrollintoview',missing+' summary');command('click',missing+' summary');assert evaluate('document.querySelector('+json.dumps(missing)+').textContent.includes("docs.example.test")')
        button=missing+' [data-browser-suggestion-info]';command('scrollintoview',button);command('click',button);wait('!!document.querySelector(".th-browser-suggestion-dialog[role=dialog]")')
        assert evaluate('document.querySelector(".th-browser-suggestion-dialog").textContent.includes("不会执行安装或连接")')
        command('press','Escape');wait('!document.querySelector(".th-browser-suggestion-dialog[role=dialog]")');wait('document.activeElement===document.querySelector('+json.dumps(button)+')')
        for card in (disabled,ready):
            command('scrollintoview',card+' [data-browser-suggestion-continue]');command('click',card+' [data-browser-suggestion-continue]');wait('!document.querySelector('+json.dumps(card)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(missing)+')');assert evaluate('!document.querySelector('+json.dumps(disabled)+') && !document.querySelector('+json.dumps(ready)+')')
        saved=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items")
        result=next(item for item in saved if item['id']=='disabled');assert result['status']=='not-enabled' and result['decision']=='enable'
        no_overflow();check(client+' local browser connector suggestions, blocked domains and permissions')

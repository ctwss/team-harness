"""Browser selection renders recorded candidates and never connects to them."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_browser_choice(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地浏览器选择测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def browser(ident,**extra):
            return {'id':ident,'type':'browser-choice','requestId':'request-'+ident,'status':'pending','owner':True,'environment':'web','clients':[{'id':'current','name':'当前浏览器','current':True,'allowOtherClient':False},{'id':'other','name':'远端浏览器','current':False,'allowOtherClient':True},{'id':'blocked','name':'受限浏览器','current':False,'allowOtherClient':False}],**extra}
        events=[{'id':'intro','type':'chat','text':'检查浏览器选择'},browser('live'),browser('none',clients=[]),browser('cross',environment='desktop',clients=[{'id':'offline','name':'未授权浏览器','current':False,'allowOtherClient':False}]),browser('nonowner',owner=False),browser('readonly',readOnly=True),browser('error',status='error',message='模拟连接失败'),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        live=turn+' [data-browser-choice-id=live]';none=turn+' [data-browser-choice-id=none]';wait('!!document.querySelector('+json.dumps(live)+')')
        for ident,state in (('none','no-browser'),('cross','cross-device'),('nonowner','owner-required'),('readonly','readonly'),('error','error')):
            assert evaluate('document.querySelector('+json.dumps(turn+' [data-browser-choice-id='+ident+']')+').dataset.browserChoiceState==='+json.dumps(state))
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-browser-choice-id=nonowner] button')+') && !document.querySelector('+json.dumps(turn+' [data-browser-choice-id=readonly] button')+')')
        command('scrollintoview',live+' [data-browser-more]');command('click',live+' [data-browser-more]')
        assert evaluate('!document.querySelector('+json.dumps(live+' [data-browser-client=blocked]')+') && !!document.querySelector('+json.dumps(live+' [data-browser-client=other]')+')')
        command('click',live+' [data-browser-always]');wait('document.querySelector('+json.dumps(live)+').dataset.browserChoiceState==="selected"')
        command('scrollintoview',none+' [data-browser-skip]');command('click',none+' [data-browser-skip]');wait('document.querySelector('+json.dumps(none)+').dataset.browserChoiceState==="skipped"')
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelector('+json.dumps(live)+')?.dataset.browserChoiceState==="selected" && document.querySelector('+json.dumps(none)+')?.dataset.browserChoiceState==="skipped"')
        saved=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='live')")
        assert saved['selectedId']=='current' and saved['always'] is True
        no_overflow();check(client+' mock browser candidates, owner, cross-device limits, skip and refresh')

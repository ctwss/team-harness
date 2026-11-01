"""A recorded authorization failure exposes only local simulated recovery."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_client_auth(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地客户端授权组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        command('fill','[data-primary-editor=true]','设备授权后的普通草稿')
        def auth(ident,status='required',**extra):return {'id':ident,'type':'client-authorization','requestId':'request-'+ident,'message':'设备访问失败（本地示例）','targetDevice':'示例工作站','status':status,'owner':True,'bindingValid':True,**extra}
        events=[auth('other','other-device',sourceDevice='另一台示例设备'),auth('stale'),{'id':'later','type':'chat','text':'已有后续消息'},auth('current')]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='failed';task.answer='';task.answerDeliveryKind='progress';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';current=turn+' [data-client-auth-id=current]';other=turn+' [data-client-auth-id=other]';stale=turn+' [data-client-auth-id=stale]'
        wait('!!document.querySelector('+json.dumps(current)+')')
        assert evaluate('document.querySelector('+json.dumps(other)+').textContent.includes("另一台示例设备") && !document.querySelector('+json.dumps(other+' [data-client-auth-action]')+') && !document.querySelector('+json.dumps(stale+' [data-client-auth-action]')+')')
        action=current+' [data-client-auth-action]';command('scrollintoview',action);command('click',action)
        wait('document.querySelector('+json.dumps(current)+').textContent.includes("已记录模拟操作")');wait('document.activeElement===document.querySelector('+json.dumps(current)+')')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).status==='failed'"),'a simulated authorization never retries the failed task'
        authorized=auth('authorized','authorized')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items.push("+json.dumps(authorized,ensure_ascii=False)+");localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');card=turn+' [data-client-auth-id=authorized]';wait('!!document.querySelector('+json.dumps(card)+')')
        command('scrollintoview',card+' [data-client-auth-action]');command('click',card+' [data-client-auth-action]');wait('document.querySelector('+json.dumps(card)+').textContent.includes("已记录模拟操作")')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).status==='failed' && document.querySelector('[data-primary-editor=true]').dataset.editorSource==='设备授权后的普通草稿'")
        no_overflow();check(client+' simulated client authorization, stale bindings and failed-task recovery boundary')

"""Model advice and upgrade information are simulated without account changes."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_quality_advice(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地模型建议测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def advice(ident,**extra):return {'id':ident,'type':'quality-advice','suggestionId':'suggestion-'+ident,'source':'webdev','status':'pending','owner':True,'entitled':True,**extra}
        events=[{'id':'intro','type':'chat','text':'评估任务复杂度'},advice('available'),advice('upgrade',entitled=False,source='computer-use'),advice('web-upgrade',entitled=False),advice('web-blocked',entitled=False,upgradeBlocked=True),advice('other',owner=False),advice('readonly',readOnly=True),advice('done',status='accepted'),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        available=turn+' [data-quality-id=available]';upgrade=turn+' [data-quality-id=upgrade]';other=turn+' [data-quality-id=other]';wait('!!document.querySelector('+json.dumps(available)+')')
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-quality-id=readonly]')+') && !document.querySelector('+json.dumps(turn+' [data-quality-id=done]')+') && !document.querySelector('+json.dumps(other+' button')+')')
        assert evaluate('document.querySelector('+json.dumps(available)+').textContent.includes("使用 Max 构建") && document.querySelector('+json.dumps(turn+' [data-quality-id=web-blocked] [data-quality-accept]')+').disabled'), 'development advice uses its own actions and the recorded subscription gate'
        web_button=turn+' [data-quality-id=web-upgrade] [data-quality-accept]';command('scrollintoview',web_button);command('click',web_button);wait('!!document.querySelector(".th-quality-dialog[role=dialog]")')
        command('press','Escape');wait('!document.querySelector(".th-quality-dialog[role=dialog]")');wait('document.activeElement===document.querySelector('+json.dumps(web_button)+')')
        button=upgrade+' [data-quality-accept]';command('scrollintoview',button);command('click',button);wait('!!document.querySelector(".th-quality-dialog[role=dialog]")')
        assert evaluate('document.querySelector(".th-quality-dialog").textContent.includes("不会开通或更改订阅")')
        command('press','Escape');wait('!document.querySelector(".th-quality-dialog[role=dialog]")');wait('document.activeElement===document.querySelector('+json.dumps(button)+')')
        command('scrollintoview',upgrade+' [data-quality-decline]');command('click',upgrade+' [data-quality-decline]');wait('!document.querySelector('+json.dumps(upgrade)+')')
        command('scrollintoview',available+' [data-quality-accept]');command('click',available+' [data-quality-accept]');wait('!document.querySelector('+json.dumps(available)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        assert evaluate('!document.querySelector('+json.dumps(available)+') && !document.querySelector('+json.dumps(upgrade)+')')
        saved=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items")
        assert next(item for item in saved if item['id']=='available')['status']=='accepted' and next(item for item in saved if item['id']=='upgrade')['status']=='declined'
        no_overflow();check(client+' model suggestion, mock upgrade dialog, entitlement and decisions')

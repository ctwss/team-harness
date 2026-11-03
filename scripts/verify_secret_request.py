"""Secret requests use placeholders only and never submit or persist secret values."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_secret_request(command,evaluate,wait,desktop,mobile,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    for client in clients:
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地密钥请求组件测试')
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        draft='普通草稿保持不变'+('草'*1050)
        base={'schema':1,'id':'secret-demo','prompt':'请求本地示例密钥','multiple':False,'selectSends':True,'options':[{'id':'allow','label':'模拟保存'},{'id':'deny','label':'取消'}],'secret':{'mode':'add','stage':'request','keys':['DEMO_TOKEN','DEMO_KEY'],'importFrom':'示例连接器'}}
        def inject(question):
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='running';task.started=Date.now();task.pausedAt=Date.now();task.answer.text='';task.answer.deliveryKind='progress';delete task.answer.contents;task.contentStream={schema:1,items:[{id:'secret-demo',type:'question',question:"+json.dumps(question,ensure_ascii=False)+"}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');wait('!!document.querySelector("[data-testid=secret-request]")')
        inject(base)
        card='[data-testid=secret-request]';save=card+' [data-secret-choice=allow]';first=card+' [data-secret-ack=DEMO_TOKEN]';second=card+' [data-secret-ack=DEMO_KEY]'
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("不会读取、保存或提交真实密钥")')
        assert evaluate('!document.querySelector('+json.dumps(card+' input[type=password],'+card+' input[type=text],'+card+' textarea')+')'),'secret values are never collected'
        command('fill','[data-primary-editor=true]',draft)
        wait("document.querySelector('[data-testid=composer-send]')?.matches(':disabled,[disabled=true],[aria-disabled=true]')")
        command('focus','[data-primary-editor=true]');command('press','Enter')
        assert evaluate(f"!{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[0].question.response"),'the ordinary draft cannot submit the request'
        if client=='desktop':
            assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("可在设置中管理所有密钥") && document.querySelector('+json.dumps(card)+').textContent.includes("密钥仅用于当前项目（模拟）")')
            command('scrollintoview',first);command('click',first)
            assert evaluate('document.querySelector('+json.dumps(save)+').disabled'),'one placeholder is insufficient'
            assert evaluate('document.querySelector('+json.dumps(card+' [data-secret-hint]')+').textContent.includes("请填写所有密钥值")'),'partial acknowledgement explains what is missing'
            importButton=card+' [data-secret-import]'
            assert evaluate('document.querySelector('+json.dumps(importButton)+').textContent.includes("示例连接器")'),'connector import is offered when recorded'
            command('click',importButton)
            assert evaluate('document.querySelector('+json.dumps(first)+').checked && document.querySelector('+json.dumps(second)+').checked && !document.querySelector('+json.dumps(save)+').disabled'),'connector import fills every placeholder'
            command('click',second);assert evaluate('document.querySelector('+json.dumps(save)+').disabled')
            command('click',second);assert evaluate('!document.querySelector('+json.dumps(save)+').disabled')
        else:
            command('scrollintoview',first);command('click',first)
            assert evaluate('document.querySelector('+json.dumps(save)+').disabled'),'one placeholder is insufficient'
            command('click',second);assert evaluate('!document.querySelector('+json.dumps(save)+').disabled')
        command('focus',save);command('press','Enter')
        wait('document.querySelector('+json.dumps(card)+')?.dataset.secretStage==="completed"')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[0].question.response.selected.join(',')==='allow,secret-placeholder:DEMO_TOKEN,secret-placeholder:DEMO_KEY'")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==="+json.dumps(draft,ensure_ascii=False))
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.secretStage==="completed"')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("DEMO_TOKEN")'),'the local result and names survive refresh'
        summary=card+' summary';command('focus',summary);command('press','Enter')
        assert evaluate('!document.querySelector('+json.dumps(card+' details')+').open'),'the result list can be collapsed with the keyboard'
        inject(base);deny=card+' [data-secret-choice=deny]';command('scrollintoview',deny);command('click',deny)
        wait('document.querySelector('+json.dumps(card)+')?.dataset.secretStage==="rejected"')
        pending=json.loads(json.dumps(base));pending['secret']['stage']='pending';inject(pending)
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("模拟提交中") && !document.querySelector('+json.dumps(card+' .th-secret-actions')+')')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='cancelled';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.secretStage==="ended"')
        assert evaluate('!document.querySelector('+json.dumps(card+' .th-secret-actions')+')'),'stopping cannot leave an actionable or running request'
        failed=json.loads(json.dumps(base));failed['secret']['result']='failed';failed['response']={'selected':['allow','secret-placeholder:DEMO_TOKEN','secret-placeholder:DEMO_KEY'],'text':'','at':1};inject(failed)
        assert evaluate('document.querySelector('+json.dumps(card)+')?.dataset.secretStage==="failed" && document.querySelector('+json.dumps(card)+').textContent.includes("模拟处理失败")')
        no_overflow()
        check(client+' simulated secret request states, per-key acknowledgement, draft preservation and refresh')

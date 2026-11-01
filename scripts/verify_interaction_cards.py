"""Deployment, hosting and browser interaction choices stay inside the mock."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_interaction_cards(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地交互组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        command('fill','[data-primary-editor=true]','普通草稿应保留')
        def event(ident,kind,**extra):return {'id':ident,'type':'interaction-request','requestId':'request-'+ident,'kind':kind,'owner':True,**extra}
        def append(*events):
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items.push(..."+json.dumps(events,ensure_ascii=False)+");localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload')
        initial=[{'id':'intro','type':'chat','text':'本地模拟部署'},event('deploy','public-deploy')]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(initial,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';deploy=turn+' [data-interaction-id=deploy]';wait('!!document.querySelector('+json.dumps(deploy)+')')
        more=deploy+' [data-interaction=more]';command('scrollintoview',more);command('click',more);command('press','Escape')
        wait('!document.querySelector('+json.dumps(deploy+' details')+').open');wait('document.activeElement===document.querySelector('+json.dumps(more)+')')
        assert evaluate('document.querySelector('+json.dumps(deploy+' [data-primary-allow]')+').dataset.interaction==="allow-task"')
        command('click',more);command('click',deploy+' [data-interaction=allow-all]');wait('document.querySelector('+json.dumps(deploy+' [role=status]')+').textContent.includes("所有任务允许（模拟）")')
        wait('document.activeElement===document.querySelector('+json.dumps(deploy)+')')
        append(event('deploy-default-all','public-deploy',defaultAllow='all'));other=turn+' [data-interaction-id=deploy-default-all]';wait('!!document.querySelector('+json.dumps(other)+')')
        assert evaluate('document.querySelector('+json.dumps(other+' [data-primary-allow]')+').dataset.interaction==="allow-all"'),'the recorded default scope is the primary action'
        command('scrollintoview',other+' [data-interaction=more]');command('click',other+' [data-interaction=more]');command('click',other+' [data-interaction=allow-task]')
        wait('document.querySelector('+json.dumps(other+' [role=status]')+').textContent.includes("本任务允许（模拟）")')
        command('reload');wait('document.querySelector('+json.dumps(other+' [role=status]')+').textContent.includes("本任务允许（模拟）")')
        append(event('hosting','hosting',published=True));hosting=turn+' [data-interaction-id=hosting]';wait('!!document.querySelector('+json.dumps(hosting)+')')
        switch=hosting+' [data-interaction=switch]';command('scrollintoview',switch);command('click',switch);modal='.th-interaction-dialog[role=dialog]';wait('!!document.querySelector('+json.dumps(modal)+')')
        assert evaluate('document.querySelector('+json.dumps(modal)+').textContent.includes("已发布网站")')
        command('press','Escape');wait('!document.querySelector('+json.dumps(modal)+')');wait('document.activeElement===document.querySelector('+json.dumps(switch)+')')
        command('click',switch);command('click',modal+' [data-interaction-confirm-switch]');wait('!document.querySelector('+json.dumps(hosting)+')')
        append(event('takeover','browser-takeover'));take=turn+' [data-interaction-id=takeover]';wait('!!document.querySelector('+json.dumps(take)+')')
        later=take+' [data-interaction=later]';command('scrollintoview',later);command('click',later);wait('!document.querySelector('+json.dumps(take)+')')
        append(event('confirm','browser-confirm'),{'id':'later-chat','type':'chat','text':'后续消息使确认过期'})
        assert evaluate('!document.querySelector("[data-interaction-id=confirm]")'),'a later message suppresses an outdated browser confirmation'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items=task.contentStream.items.filter(item=>item.id!=='later-chat');localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');confirm=turn+' [data-interaction-id=confirm]';wait('!!document.querySelector('+json.dumps(confirm)+')')
        command('scrollintoview',confirm+' [data-interaction=confirm]');command('click',confirm+' [data-interaction=confirm]');wait('!document.querySelector('+json.dumps(confirm)+')')
        saved=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.filter(item=>item.type==='interaction-request').map(item=>item.decision)")
        assert saved==['allow-all','allow-task','switch','later','confirm'] and evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='普通草稿应保留'")
        append(event('readonly','public-deploy',readOnly=True));assert evaluate('!document.querySelector("[data-interaction-id=readonly]")')
        no_overflow();check(client+' simulated deployment menu, hosting dialog, browser takeover and draft preservation')

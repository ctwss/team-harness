"""Project integration cards show recorded states and only simulate claims."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_project_integration(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','项目集成卡测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def item(ident,provider,status,**more):return {'id':ident,'type':'project-integration','integrationId':'integration-'+ident,'provider':provider,'status':status,'owner':True,**more}
        events=[{'id':'intro','type':'chat','text':'检查本地项目集成'},item('stripe-pending','stripe','pending'),item('stripe-error','stripe','error',error='本地模拟错误'),item('stripe-available','stripe','available'),item('stripe-expired','stripe','expired',expiresAt=1700000000000),item('stripe-readonly','stripe','available',readOnly=True),item('stripe-other','stripe','available',owner=False),item('shop-available','shopify','available',shopifySource='development'),item('shop-connected','shopify','connected',shopifySource='oauth'),item('shop-claimed','shopify','claimed',shopifySource='development',claimedAt=1700000000000),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        def card(ident):return turn+' [data-project-integration='+ident+']'
        wait('!!document.querySelector('+json.dumps(card('stripe-pending'))+')')
        for ident,state in [('stripe-pending','pending'),('stripe-error','error'),('stripe-available','available'),('stripe-expired','expired'),('shop-connected','connected'),('shop-claimed','claimed')]:
            assert evaluate('document.querySelector('+json.dumps(card(ident))+').dataset.projectIntegrationState==='+json.dumps(state))
        assert evaluate('!document.querySelector('+json.dumps(card('stripe-readonly')+' button')+') && !document.querySelector('+json.dumps(card('stripe-other')+' [data-project-integration-claim]')+')'), 'available read-only integration has no action'
        view=card('stripe-error')+' [data-project-integration-view]';command('scrollintoview',view);command('focus',view);command('press','Enter')
        detail='[data-testid=project-integration-detail]';wait('!!document.querySelector('+json.dumps(detail)+')')
        assert evaluate('document.querySelector('+json.dumps(detail)+').textContent.includes("不会连接商店")'), 'the workspace detail keeps the local simulation boundary'
        assert evaluate("document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]')?.dataset.resourceTab.startsWith('project-integration:')"), 'details use a distinct workspace tab'
        if client=='desktop':command('click','aside[data-open=true] header [aria-label=关闭]')
        else:command('click','.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        wait('document.activeElement===document.querySelector('+json.dumps(view)+')')
        stripe=card('stripe-available')+' [data-project-integration-view]';command('scrollintoview',stripe);command('click',stripe)
        wait('document.querySelector('+json.dumps(detail)+')?.dataset.projectIntegrationState==="available"')
        command('click',detail+' [data-project-detail-claim]')
        wait('document.querySelector('+json.dumps(detail)+')?.dataset.projectIntegrationState==="simulated-claimed"')
        if client=='desktop':command('click','aside[data-open=true] header [aria-label=关闭]')
        else:command('click','.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        shop=card('shop-available')+' [data-project-integration-claim]';command('scrollintoview',shop);command('click',shop)
        wait('document.querySelector('+json.dumps(card('shop-available'))+')?.dataset.projectIntegrationState==="simulated-claimed"')
        saved=f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items"
        assert evaluate(saved+".find(item=>item.id==='stripe-available').status==='available' && "+saved+".find(item=>item.id==='stripe-available').simulation==='claimed'")
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelector('+json.dumps(card('shop-available'))+')?.dataset.projectIntegrationState==="simulated-claimed"')
        no_overflow();check(client+' project integration states, local claim, details focus, permissions and reload')

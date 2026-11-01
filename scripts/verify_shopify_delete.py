"""Recorded store-delete decisions never connect to or change a real store."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_shopify_delete(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地商店删除确认测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def record(ident,operation,details,**extra):
            return {'id':ident,'type':'shopify-delete','actionId':'action-'+ident,'operation':operation,'title':'模拟删除 '+ident,'account':'本地模拟商店','details':details,'status':'pending',**extra}
        events=[{'id':'intro','type':'chat','text':'检查待删除商品'},record('product','product',[]),record('variants','variants',['蓝色 / 小号','蓝色 / 大号','红色 / 小号','红色 / 大号']),record('readonly','discount',[],readOnly=True),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        product=turn+' [data-store-id=product]';variants=turn+' [data-store-id=variants]';details=variants+' [data-store-details]';modal='.th-store-dialog[role=dialog]'
        wait('!!document.querySelector('+json.dumps(product)+') && !!document.querySelector('+json.dumps(variants)+')')
        assert evaluate('!document.querySelector("[data-store-id=readonly]")'),'read-only deletion event is hidden'
        assert evaluate('!document.querySelector('+json.dumps(variants)+').textContent.includes("红色 / 大号") && document.querySelector('+json.dumps(variants)+').textContent.includes("…")'),'only the first three variants appear before expansion'
        command('scrollintoview',product+' [data-store-decision=reject]');command('click',product+' [data-store-decision=reject]');wait('document.querySelector('+json.dumps(product)+').dataset.storeStatus==="rejected"')
        command('scrollintoview',details);command('click',details);wait('!!document.querySelector('+json.dumps(modal)+')')
        assert evaluate('document.querySelector('+json.dumps(modal)+').textContent.includes("红色 / 大号")')
        command('press','Escape');wait('!document.querySelector('+json.dumps(modal)+')');wait('document.activeElement===document.querySelector('+json.dumps(details)+')')
        command('click',details);wait('!!document.querySelector('+json.dumps(modal)+')');command('click',modal+' [data-store-confirm]')
        wait('!document.querySelector('+json.dumps(modal)+') && document.querySelector('+json.dumps(variants)+').dataset.storeStatus==="accepted"');wait('document.activeElement===document.querySelector('+json.dumps(variants)+')')
        command('scrollintoview',variants+' [data-store-toggle]')
        assert evaluate('document.querySelector('+json.dumps(variants+' [data-store-toggle]')+').getAttribute("aria-label")==="显示更多"')
        command('click',variants+' [data-store-toggle]')
        assert evaluate('document.querySelector('+json.dumps(variants+' [data-store-toggle]')+').getAttribute("aria-label")==="显示更少"')
        assert evaluate('document.querySelector('+json.dumps(variants)+').textContent.includes("红色 / 大号") && !document.querySelector('+json.dumps(variants+' [data-store-decision]')+')')
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelector('+json.dumps(product)+')?.dataset.storeStatus==="rejected" && document.querySelector('+json.dumps(variants)+')?.dataset.storeStatus==="accepted"')
        no_overflow();check(client+' mock store deletion, variant details, decisions, focus and refresh')

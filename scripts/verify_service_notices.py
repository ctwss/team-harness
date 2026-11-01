"""Credit and connector notices use recorded mock data and never call services."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_service_notices(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地服务提示组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        command('fill','[data-primary-editor=true]','服务提示后保留的草稿')
        def credit(ident):return {'id':ident,'type':'service-notice','kind':'credit-confirm','totalCredit':45,'breakdown':[{'apiName':'similarweb/website_analysis_keywords','domains':2,'months':3,'limit':5},{'apiName':'similarweb/keywords_overview','domains':3,'months':1,'limit':4},{'apiName':'similarweb/popular_pages','domains':1,'months':4,'limit':7}]}
        def connector(ident,owner=True,installed=True):return {'id':ident,'type':'service-notice','kind':'connector-expired','connector':{'uid':'local-'+ident,'name':'示例连接器','installed':installed},'owner':owner}
        def append(*events):
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items.push(..."+json.dumps(events,ensure_ascii=False)+");localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload')
        initial=[{'id':'intro','type':'chat','text':'本地模拟数据来源'},credit('credit')]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(initial,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';card=turn+' [data-service-id=credit]';wait('!!document.querySelector('+json.dumps(card)+')')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("域名 3") && document.querySelector('+json.dumps(card)+').textContent.includes("月数 4") && document.querySelector('+json.dumps(card)+').textContent.includes("关键词 9") && document.querySelector('+json.dumps(card)+').textContent.includes("页面 7")')
        more=card+' [data-service-more]';command('scrollintoview',more);command('click',more);command('press','Escape');wait('!document.querySelector('+json.dumps(card+' details')+').open');wait('document.activeElement===document.querySelector('+json.dumps(more)+')')
        command('click',more);command('click',card+' [data-service-action=always]');wait('document.querySelector('+json.dumps(card)+').textContent.includes("已记录模拟选择")')
        wait('document.activeElement===document.querySelector('+json.dumps(card)+')')
        append({'id':'overrun','type':'service-notice','kind':'credit-overrun','totalCredit':80});overrun=turn+' [data-service-id=overrun]';wait('!!document.querySelector('+json.dumps(overrun)+')')
        command('scrollintoview',overrun+' [data-service-action=alternative]');command('click',overrun+' [data-service-action=alternative]');wait('!document.querySelector('+json.dumps(overrun)+')')
        append(connector('foreign',owner=False),connector('account',installed=False));foreign=turn+' [data-service-id=foreign]';account=turn+' [data-service-id=account]'
        wait('!!document.querySelector('+json.dumps(account)+')');assert evaluate('!document.querySelector('+json.dumps(foreign+' [data-service-action]')+') && document.querySelector('+json.dumps(account)+').textContent.includes("尚未启用")')
        command('scrollintoview',account+' [data-service-action=reauth]');command('click',account+' [data-service-action=reauth]');wait('!document.querySelector('+json.dumps(account)+')')
        append(credit('past'),{'id':'later','type':'chat','text':'已有后续内容'},{'id':'running','type':'service-notice','kind':'credit-overrun','totalCredit':1,'running':True})
        past=turn+' [data-service-id=past]';wait('!!document.querySelector('+json.dumps(past)+')')
        assert evaluate('!document.querySelector('+json.dumps(past+' [data-service-action]')+') && !document.querySelector("[data-service-id=running]")')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='服务提示后保留的草稿'")
        no_overflow();check(client+' simulated credit breakdown, overrun, connector state, visibility and draft')

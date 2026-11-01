"""Advertising cards present recorded data and only record local account choices."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_marketing(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地广告结果测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def event(ident,action,**extra):return {'id':ident,'type':'marketing','actionId':'action-'+ident,'action':action,'status':'succeeded','owner':True,'results':[],**extra}
        accounts=[{'id':'a','name':'示例账号 A'},{'id':'b','name':'示例账号 B'},{'id':'c','name':'示例账号 C'}]
        select=lambda ident:event(ident,'get_ad_accounts',selection={'accounts':accounts,'selectedIds':['a'],'confirmed':False})
        events=[{'id':'intro','type':'chat','text':'查看本地模拟广告数据'},select('stale'),
            event('accounts','get_ad_accounts',results=[{'id':'r1','name':'示例账号','currency':'CNY'}]),
            event('campaigns','get_campaigns',name='示例账号',results=[{'id':'r2','name':'活动 A','effectiveStatus':'ACTIVE'}]),
            event('adsets','get_adsets',results=[{'id':'r3','name':'广告组 A','effectiveStatus':'PAUSED'}]),
            event('ads','get_ads',results=[{'id':'r4','name':'广告 A','effectiveStatus':'ACTIVE'}]),
            event('insights','get_insights',results=[{'id':'r5','name':'数据 A','spend':'0','clicks':'12','impressions':'100','ctr':'12%'}]),
            event('object','get_object',objectType='campaign',results=[{'id':'r6','name':'单个活动','status':'ACTIVE'}]),
            event('recommendations','get_recommendations',results=[{'id':'r7','name':'建议','type':'预算','body':'检查预算'}]),
            event('failed','get_ads',status='failed',error='本地记录失败'),event('empty','get_ads'),select('current'),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        stale=turn+' [data-marketing-id=stale]';current=turn+' [data-marketing-id=current]';wait('!!document.querySelector('+json.dumps(current)+')')
        assert evaluate('document.querySelector('+json.dumps(stale+' [data-marketing-account=a]')+').disabled && !document.querySelector('+json.dumps(stale+' [data-marketing-confirm]')+')'),'an older selection is read-only'
        assert evaluate('document.querySelector('+json.dumps(turn+' [data-marketing-id=failed]')+').textContent.includes("本地记录失败") && document.querySelector('+json.dumps(turn+' [data-marketing-id=empty]')+').dataset.marketingState==="empty"')
        for ident,expected in (('accounts','CNY'),('campaigns','ACTIVE'),('adsets','PAUSED'),('ads','ACTIVE'),('insights','点击: 12'),('object','ACTIVE'),('recommendations','检查预算')):
            card=turn+' [data-marketing-id='+ident+']';heading=card+' .th-marketing-heading'
            command('scrollintoview',heading);command('click',heading)
            wait('document.querySelector('+json.dumps(card)+').textContent.includes('+json.dumps(expected,ensure_ascii=False)+')')
        command('scrollintoview',current+' [data-marketing-account=b]');command('click',current+' [data-marketing-account=b]')
        wait('document.querySelector('+json.dumps(current+' [data-marketing-account=b]')+').checked')
        command('scrollintoview',current+' [data-marketing-confirm]');command('click',current+' [data-marketing-confirm]')
        wait('document.querySelector('+json.dumps(current)+').dataset.marketingState==="confirmed"')
        saved=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='current').selection")
        assert saved['confirmed'] and saved['selectedIds']==['a','b']
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelector('+json.dumps(current)+')?.dataset.marketingState==="confirmed"')
        no_overflow();check(client+' marketing result types, stale choice and local account selection')

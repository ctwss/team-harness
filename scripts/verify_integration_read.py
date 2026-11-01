"""Local email and calendar cards open only their recorded result in the workspace."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_integration_read(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地邮件与日历组件测试')
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        def event(event_id,provider,operation,status,results,error=None):
            output={'kind':'integration','provider':provider,'operation':operation,'results':results}
            if error is not None:output['error']=error
            return {'id':event_id,'type':'tool','tool':'integration','title':'本地测试','status':status,'output':output}
        events=[
            event('mail-gmail','gmail','search','succeeded',[{'kind':'mail','id':'mail-a','subject':'虚构邮件 A','from':'示例发件人','body':'仅用于本地查看的正文。'}]),
            event('mail-outlook','outlook-mail','read','succeeded',[{'kind':'mail','id':'mail-b','subject':'虚构邮件 B','to':'示例收件人','body':'第二封本地正文。'}]),
            event('calendar-google','google-calendar','search','succeeded',[{'kind':'calendar','id':'event-a','title':'虚构日程 A','start':'2026-10-30 09:00','end':'2026-10-30 10:00','location':'示例地点'}]),
            event('calendar-outlook','outlook-calendar','read','succeeded',[{'kind':'calendar','id':'event-b','title':'虚构日程 B','description':'虚构日程详情'}]),
            event('mail-running','gmail','read','running',[]),
            event('calendar-empty','google-calendar','read','succeeded',[]),
            event('mail-error','outlook-mail','search','failed',[],'本地模拟检索失败'),
        ]
        stream=[{'id':'integration-intro','type':'chat','text':'准备查看本地模拟数据。'},*events,{'id':'integration-wait','type':'question','question':{'schema':1,'id':'integration-wait','prompt':'请选择下一步','multiple':False,'options':[{'id':'continue','label':'继续'}]}}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.workTrace;delete task.answerContents;task.contentStream={schema:1,items:"+json.dumps(stream,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]'
        wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        cards=turn+' [data-testid=integration-read]'
        wait('document.querySelectorAll('+json.dumps(cards)+').length===7')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(cards)+')).every(node=>node.textContent.includes("本地模拟"))')
        assert evaluate('document.querySelector('+json.dumps(turn+' [data-step-item-id=mail-running]')+').textContent.includes("进行中")')
        assert evaluate('document.querySelector('+json.dumps(turn+' [data-step-item-id=calendar-empty]')+').textContent.includes("0 条结果")')
        assert evaluate('document.querySelector('+json.dumps(turn+' [data-step-item-id=mail-error]')+').textContent.includes("本地模拟检索失败")')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(turn+' [data-step-item-id=mail-running] button,'+turn+' [data-step-item-id=calendar-empty] button,'+turn+' [data-step-item-id=mail-error] button')+')).every(node=>node.disabled)'),'running, empty and failed cards do not offer false detail'
        for event_id,result_id,title,detail in [('mail-gmail','mail-a','虚构邮件 A','仅用于本地查看的正文。'),('mail-outlook','mail-b','虚构邮件 B','第二封本地正文。'),('calendar-google','event-a','虚构日程 A','示例地点'),('calendar-outlook','event-b','虚构日程 B','虚构日程详情')]:
            card=turn+' [data-step-item-id='+event_id+']';heading=card+' .th-integration-heading';result=card+' [data-integration-result='+result_id+']'
            command('scrollintoview',heading);command('focus',heading);command('press','Enter')
            wait('document.querySelector('+json.dumps(heading)+')?.getAttribute("aria-expanded")==="true"')
            command('scrollintoview',result);command('focus',result);command('press','Enter')
            wait('document.querySelector("[data-testid=integration-detail]")?.textContent.includes('+json.dumps(title,ensure_ascii=False)+')')
            assert evaluate('document.querySelector("[data-testid=integration-detail]").textContent.includes('+json.dumps(detail,ensure_ascii=False)+')')
            assert evaluate('!document.querySelector("[data-testid=integration-detail] a")'),'local detail cannot open an external account'
            no_overflow()
            command('click','[data-testid=resource-tabs] .th-resource-tab-close')
            wait('!document.querySelector("[data-testid=integration-detail]")')
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelectorAll('+json.dumps(cards)+').length===7')
        assert evaluate('document.querySelector('+json.dumps(turn+' [data-step-item-id=mail-error]')+').textContent.includes("本地模拟检索失败")'),'refresh preserves the recorded status'
        no_overflow()
        check(client+' local mail and calendar read/search cards, errors, empty state, keyboard expansion, scoped detail and refresh')

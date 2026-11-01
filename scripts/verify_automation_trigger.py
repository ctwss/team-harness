"""Automation cards and their workspace use explicitly recorded mock data."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_automation_trigger(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地自动化触发器组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def trigger(uid,state='ready',placement='reply',owner=True,condition='ready',status='active'):
            output={'kind':'automation','placement':placement,'uid':uid,'title':'记录 '+uid,'state':state,'owner':owner}
            if state=='ready':output['snapshot']={'title':'报销提醒 '+uid,'status':status,'sources':['日历','邮件'],'condition':'收到新的报销记录','conditionState':condition,'description':'整理并提醒负责人','code':'when expense.created\n  notify owner'}
            return {'id':'event-'+uid,'type':'tool','tool':'automation','title':'自动化触发器','status':'succeeded','output':output}
        restricted=trigger('restricted');restricted['presentation']={'source':'workflow','detailAvailable':False}
        events=[{'id':'before','type':'chat','text':'自动化之前'},trigger('reply'),{'id':'after','type':'chat','text':'自动化之后'},trigger('tool',placement='tool'),trigger('loading',state='loading'),trigger('error',condition='error',status='paused'),trigger('deleted',state='deleted'),trigger('deleted-other',state='deleted',owner=False),trigger('non-owner',owner=False),restricted,trigger('expired',status='expired'),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地模拟完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';card=turn+' [data-automation-uid=reply]';wait('!!document.querySelector('+json.dumps(card)+')')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("收到新的报销记录") && document.querySelector('+json.dumps(card)+').textContent.includes("本地模拟")'),'the text view shows only its saved snapshot and mock boundary'
        command('scrollintoview',card+' [data-automation-code]');command('click',card+' [data-automation-code]');wait('document.querySelector('+json.dumps(card)+').dataset.automationView==="code"')
        assert evaluate('document.querySelector('+json.dumps(card+' pre')+').textContent.includes("when expense.created")'),'code view uses the recorded code'
        command('click',card+' [data-automation-text]');wait('document.querySelector('+json.dumps(card)+').dataset.automationView==="text"')
        button=card+' [data-automation-details]';command('scrollintoview',button);command('click',button)
        pane='[data-testid=tool-detail][data-tool-id=event-reply] [data-automation-uid=reply]';wait('!!document.querySelector('+json.dumps(pane)+')')
        assert evaluate('document.querySelector('+json.dumps(pane)+').textContent.includes("整理并提醒负责人") && !document.querySelector('+json.dumps(pane+' [data-automation-details]')+')'),'workspace resolves the same event and cannot recursively reopen itself'
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(pane)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(button)+')')
        error=turn+' [data-automation-uid=error]';command('scrollintoview',error+' [data-automation-retry]');command('click',error+' [data-automation-retry]');wait('document.querySelector('+json.dumps(error)+').textContent.includes("无法重新读取")')
        command('click',error+' [data-automation-code]')
        evaluate("(()=>{const data="+STORE+",item=data.tasks.find(task=>task.id==="+json.dumps(task_id)+").contentStream.items.find(event=>event.id==='event-error');item.output.snapshot.conditionState='ready';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()")
        wait('document.querySelector('+json.dumps(error)+')?.dataset.automationView==="code" && document.querySelector('+json.dumps(error+' pre')+')?.textContent.includes("expense.created")')
        assert evaluate('document.querySelector('+json.dumps(turn+' [data-automation-uid=loading]')+').getAttribute("role")==="status" && document.querySelector('+json.dumps(turn+' [data-automation-uid=deleted]')+').textContent.includes("已删除") && document.querySelector('+json.dumps(turn+' [data-automation-uid=deleted-other]')+').textContent.includes("不可用") && !document.querySelector('+json.dumps(turn+' [data-automation-uid=non-owner] [data-automation-details]')+') && !document.querySelector('+json.dumps(turn+' [data-automation-uid=restricted] [data-automation-details]')+') && document.querySelector('+json.dumps(turn+' [data-automation-uid=expired]')+').textContent.includes("已过期")'),'loading, deleted, unavailable, ownership, recorded restrictions and expiry remain distinct'
        tool=turn+' [data-automation-uid=tool]';wait('!!document.querySelector('+json.dumps(tool)+')');toggle=turn+' [data-test-automation-toggle]'
        evaluate('document.querySelector('+json.dumps(tool)+').closest("[data-testid=turn-activity]").querySelector("[data-testid=progress-toggle]").setAttribute("data-test-automation-toggle","")')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('scrollintoview',toggle);command('click',toggle)
        tool_button=tool+' [data-automation-details]';command('scrollintoview',tool_button)
        hit=evaluate('(()=>{const n=document.querySelector('+json.dumps(tool_button)+'),r=n.getBoundingClientRect(),h=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return {target:n.outerHTML,rect:{x:r.x,y:r.y,width:r.width,height:r.height},hit:h?.outerHTML.slice(0,400),matches:h===n||n.contains(h)}})()')
        assert hit['matches'],'the actual tool card detail button must be reachable: '+str(hit)
        command('click',tool_button)
        toolpane='[data-testid=tool-detail][data-tool-id=event-tool] [data-automation-uid=tool]';wait('!!document.querySelector('+json.dumps(toolpane)+')')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(toolpane)+')')
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.automationView==="text"')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='event-reply').output.snapshot.code==='when expense.created\\n  notify owner'"),'view actions leave the recorded configuration unchanged'
        no_overflow();check(client+' '+str(width)+' local automation card states, views, source identity, workspace and ownership')

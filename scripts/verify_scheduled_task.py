"""A saved mock schedule appears in the recorded position and never runs a scheduler."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_scheduled_task(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地定时任务组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def schedule(ident,placement='reply',status='succeeded',owner=True,readonly=False,snapshot=True):
            output={'kind':'schedule','placement':placement,'uid':'uid-'+ident,'name':'任务 '+ident,'detail':'根据本地记录整理摘要','readOnly':readonly}
            if snapshot:output['snapshot']={'owner':owner,'status':'active','repeat':'每天 09:00','nextRun':'2026-11-01 09:00','timezone':'Asia/Shanghai','autoApprove':False}
            return {'id':ident,'type':'tool','tool':'schedule','title':'创建定时任务','status':status,'output':output}
        events=[{'id':'before','type':'chat','text':'任务之前的过程'},schedule('schedule-reply'),{'id':'after','type':'chat','text':'任务之后的过程'},schedule('schedule-tool','tool'),schedule('schedule-not-owner',owner=False),schedule('schedule-missing',snapshot=False),schedule('schedule-readonly',readonly=True),schedule('schedule-running',status='running'),schedule('schedule-failed',status='failed'),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';reply=turn+' [data-schedule-id=schedule-reply]';compact=turn+' [data-schedule-id=schedule-tool]'
        wait('!!document.querySelector('+json.dumps(reply)+')')
        assert evaluate('!document.querySelector("[data-schedule-id=schedule-readonly], [data-schedule-id=schedule-running], [data-schedule-id=schedule-failed]")'),'readonly and unfinished/failed schedules are not presented as completed cards'
        for ident in ('schedule-not-owner','schedule-missing'):
            card=turn+' [data-schedule-id='+ident+']'
            assert evaluate('document.querySelector('+json.dumps(card+' .th-schedule-title')+').disabled && !document.querySelector('+json.dumps(card+' .th-schedule-menu')+')'),'no ownership or snapshot means no controls'
        title=reply+' .th-schedule-title';command('scrollintoview',title);command('click',title)
        pane='[data-testid=tool-detail][data-tool-id=schedule-reply] [data-schedule-id=schedule-reply]';wait('!!document.querySelector('+json.dumps(pane)+')')
        auto=pane+' [data-schedule-auto]';command('scrollintoview',auto);command('click',auto)
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].output.snapshot.autoApprove===true")
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait('!document.querySelector('+json.dumps(pane)+')');wait('document.activeElement===document.querySelector('+json.dumps(title)+')')
        assert evaluate('document.querySelector('+json.dumps(reply+' [data-schedule-auto]')+').checked'),'inline and workspace share the same event'
        menu=reply+' .th-schedule-menu summary';before_count=evaluate(f'{STORE}.tasks.length');command('scrollintoview',menu);command('click',menu);command('click',reply+' [data-schedule-test]')
        wait('document.querySelector('+json.dumps(reply+' [data-schedule-test-status]')+')?.textContent.includes("未运行真实任务")')
        assert evaluate(f'{STORE}.tasks.length==={before_count}'),'a simulated test request does not start or create a task'
        command('scrollintoview',title);command('click',title);wait('!!document.querySelector('+json.dumps(pane+' [data-schedule-test-status]')+')')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(pane)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(reply+' [data-schedule-test-status]')+')')
        menu=reply+' .th-schedule-menu summary';command('scrollintoview',menu);command('click',menu);command('click',reply+' [data-schedule-edit]')
        modal='.th-schedule-dialog[role=dialog]';wait('!!document.querySelector('+json.dumps(modal)+')')
        command('fill',modal+' [data-schedule-field=name]','每周本地摘要');command('fill',modal+' [data-schedule-field=repeat]','每周一')
        command('click',modal+' [data-schedule-save]');wait('!document.querySelector('+json.dumps(modal)+')')
        wait('document.querySelector('+json.dumps(reply)+').textContent.includes("每周本地摘要")')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].output.snapshot.nextRun===undefined"),'a changed rule cannot claim a computed next run'
        command('scrollintoview',menu);command('click',menu);command('click',reply+' [data-schedule-pause]');wait('document.querySelector('+json.dumps(reply)+').dataset.scheduleStatus==="paused"')
        command('click',menu);command('click',reply+' [data-schedule-pause]');wait('document.querySelector('+json.dumps(reply)+').dataset.scheduleStatus==="active"')
        wait('!!document.querySelector('+json.dumps(compact)+')')
        toggle=turn+' [data-test-schedule-toggle]'
        evaluate('document.querySelector('+json.dumps(compact)+').closest("[data-testid=turn-activity]").querySelector("[data-testid=progress-toggle]").setAttribute("data-test-schedule-toggle","")')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="true"')
        command('scrollintoview',compact+' .th-schedule-title');command('click',compact+' .th-schedule-title')
        toolpane='[data-testid=tool-detail][data-tool-id=schedule-tool] [data-schedule-id=schedule-tool]';wait('!!document.querySelector('+json.dumps(toolpane)+')')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(toolpane)+')')
        command('scrollintoview',menu);command('click',menu);command('click',reply+' [data-schedule-delete]');wait('!!document.querySelector('+json.dumps(modal)+')')
        command('click',modal+' [data-schedule-confirm-delete]');wait('document.querySelector('+json.dumps(reply)+').dataset.scheduleStatus==="deleted"')
        command('reload');wait('document.querySelector('+json.dumps(reply)+')?.dataset.scheduleStatus==="deleted"')
        assert evaluate('!document.querySelector('+json.dumps(reply+' .th-schedule-menu')+')')
        no_overflow();check(client+' local schedules, ordered placement, workspace, ownership, editing and simulated controls')

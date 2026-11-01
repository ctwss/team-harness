"""A marketing mode request pauses its local countdown for a draft and never changes a subscription."""
import json
from verify_helpers import STORE, replace_chat_editor, reset_desktop, role_clicker


def verify_marketing_mode(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','广告模式测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def insert(ident,entitled,age=0):
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='模拟任务已完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream??={schema:1,items:[]};task.contentStream.items=task.contentStream.items.filter(item=>item.type!=='answer');task.contentStream.items.push({id:"+json.dumps(ident)+",type:'marketing-mode',requestId:"+json.dumps('request-'+ident)+",createdAt:Date.now()-"+str(age)+",status:'pending',owner:true,entitled:"+('true' if entitled else 'false')+"},{id:'mode-answer',type:'answer'});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()")
        def card(ident):return '[data-turn-id="'+task_id+'"] [data-marketing-mode='+ident+']'
        def status(ident):return f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==={json.dumps(ident)}).status"
        insert('mode-upgrade',False);first=card('mode-upgrade');wait('!!document.querySelector('+json.dumps(first+' [data-marketing-countdown]')+')')
        replace_chat_editor(command,'[data-primary-editor=true]','保留我的草稿')
        wait('!document.querySelector('+json.dumps(first+' [data-marketing-countdown]')+')')
        wait(status('mode-upgrade').replace('.status','.countdownEnded')+'===true')
        command('reload');wait('!!document.querySelector('+json.dumps(first+' [data-marketing-max]')+')')
        assert evaluate('!document.querySelector('+json.dumps(first+' [data-marketing-countdown]')+')'),'a stopped countdown does not restart after refresh'
        command('scrollintoview',first+' [data-marketing-max]');command('click',first+' [data-marketing-max]');wait('!!document.querySelector("[data-marketing-upgrade-close]")')
        command('click','[data-marketing-upgrade-close]');wait('!document.querySelector("[data-marketing-upgrade-close]")')
        assert evaluate('document.querySelector("[data-primary-editor=true]").textContent.includes("保留我的草稿") && '+status('mode-upgrade')+'==="pending"')
        command('scrollintoview',first+' [data-marketing-speed]');command('click',first+' [data-marketing-speed]');wait(status('mode-upgrade')+'==="speed"')
        insert('mode-max',True);second=card('mode-max');wait('!!document.querySelector('+json.dumps(second+' [data-marketing-max]')+')')
        command('scrollintoview',second+' [data-marketing-max]');command('click',second+' [data-marketing-max]');wait(status('mode-max')+'==="max"')
        replace_chat_editor(command,'[data-primary-editor=true]','');wait('document.querySelector("[data-primary-editor=true]").dataset.editorSource===""')
        insert('mode-auto',True,24000);auto=card('mode-auto');wait('!!document.querySelector('+json.dumps(auto+' [data-marketing-countdown]')+')')
        wait(status('mode-auto')+'==="speed"')
        assert evaluate('!document.querySelector('+json.dumps(auto)+')'),'a decided request leaves the conversation stream'
        no_overflow();check(client+' marketing mode draft pause, entitlement, manual and timed local decisions')

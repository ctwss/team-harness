"""Contact controls record only mock choices and never use real channels."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_touchpoint(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地联系操作测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        for choice in ('allow','deny','always'):
            event_id='touchpoint-'+choice
            request={'kind':'touchpoint','action':'sms' if choice=='always' else 'call','targets':['虚构号码 001','虚构号码 002']}
            question={'schema':1,'id':event_id,'prompt':'确认模拟联系操作','multiple':False,'selectSends':True,'options':[{'id':'allow','label':'模拟允许一次'},{'id':'deny','label':'不允许'},{'id':'always','label':'模拟始终允许'}],'approval':request}
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.question;delete task.workTrace;task.contentStream={schema:1,items:[{id:"+json.dumps(event_id)+",type:'question',question:"+json.dumps(question,ensure_ascii=False)+"}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');card='[data-testid=touchpoint-card]';wait('!!document.querySelector('+json.dumps(card)+')')
            assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("虚构号码 002") && document.querySelector('+json.dumps(card)+').textContent.includes("不更改真实偏好")')
            draft='联系确认后保留的草稿';command('fill','[data-primary-editor=true]',draft)
            wait("document.querySelector('[data-testid=composer-send]')?.matches(':disabled,[disabled=true],[aria-disabled=true]')")
            command('focus','[data-primary-editor=true]');command('press','Enter')
            assert evaluate(f"!{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[0].question.response")
            if choice=='always':
                more=card+' [data-touchpoint=more]';command('scrollintoview',more);command('click',more);wait('document.querySelector(".th-touchpoint-menu")?.open===true')
                command('press','Escape');wait('document.querySelector(".th-touchpoint-menu")?.open===false');wait('document.activeElement===document.querySelector('+json.dumps(more)+')')
                command('click',more);command('click',card+' header');wait('document.querySelector(".th-touchpoint-menu")?.open===false')
                command('click',more);wait('document.querySelector(".th-touchpoint-menu")?.open===true');command('click',card+' [data-touchpoint=always]')
            else:
                button=card+' [data-touchpoint='+choice+']';command('scrollintoview',button);command('click',button)
            wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[0].question.response?.selected[0]==={json.dumps(choice)}")
            wait('!document.querySelector('+json.dumps(card)+')');wait('document.activeElement===document.querySelector("[data-primary-editor=true]")')
            assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==="+json.dumps(draft,ensure_ascii=False))
            command('reload');wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[0].question.response?.selected[0]==={json.dumps(choice)}")
            assert evaluate('!document.querySelector('+json.dumps(card)+')')
            no_overflow()
        check(client+' simulated call/SMS choices, menu dismissal, draft and focus')

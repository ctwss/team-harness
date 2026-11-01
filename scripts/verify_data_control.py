"""Simulated data classification cards and their details never grant permissions."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_data_control(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地数据级别组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        for choice in ('allow','deny'):
            event_id='data-control-'+choice
            request={'kind':'data-control','source':'本地示例连接器','sourceType':'connector','requiredLevel':'公开','currentLevel':'内部','detail':{'type':'file','filename':'example.txt','content':'第一行示例\n第二行示例'}}
            question={'schema':1,'id':event_id,'prompt':'确认数据级别','multiple':False,'selectSends':True,'options':[{'id':'allow','label':'模拟接受'},{'id':'deny','label':'跳过'}],'approval':request}
            events=[{'id':'data-level','type':'data-level-changed','level':'内部','source':'示例触发者'},{'id':event_id,'type':'question','question':question}]
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.question;delete task.workTrace;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');card='[data-testid=data-control-card]';wait('!!document.querySelector('+json.dumps(card)+')')
            assert evaluate('document.querySelector("[data-testid=data-level-changed]").textContent.includes("示例触发者") && document.querySelector('+json.dumps(card)+').textContent.includes("确认数据级别") && document.querySelector('+json.dumps(card)+').textContent.includes("不会更改真实数据权限")')
            draft='确认后仍保留的对话草稿';command('fill','[data-primary-editor=true]',draft)
            wait("document.querySelector('[data-testid=composer-send]')?.matches(':disabled,[disabled=true],[aria-disabled=true]')")
            command('focus','[data-primary-editor=true]');command('press','Enter')
            assert evaluate(f"!{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].question.response")
            button=card+' [data-data-control=details]';command('scrollintoview',button);command('click',button);wait('!!document.querySelector("[data-data-control-content]")')
            assert evaluate('document.querySelector("[data-data-control-content]").textContent.includes("第二行示例")')
            command('press','Escape');wait('!document.querySelector(".th-data-control-dialog[role=dialog]")');wait('document.activeElement===document.querySelector('+json.dumps(button)+')')
            if choice=='allow':
                command('click',button);wait('!!document.querySelector("[data-data-control-modal-allow]")');command('click','[data-data-control-modal-allow]')
            else:
                deny=card+' [data-data-control=deny]';command('scrollintoview',deny);command('click',deny)
            wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].question.response?.selected[0]==={json.dumps(choice)}")
            wait('!document.querySelector('+json.dumps(card)+')')
            wait('document.activeElement===document.querySelector("[data-primary-editor=true]")')
            assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==="+json.dumps(draft,ensure_ascii=False))
            command('reload');wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].question.response?.selected[0]==={json.dumps(choice)}")
            assert evaluate('!document.querySelector('+json.dumps(card)+')'),'resolved requests are hidden; level changes require their own recorded event'
            no_overflow()
        check(client+' simulated data classification details, skip/accept, draft, focus and recorded level')

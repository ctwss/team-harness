"""Queue waiting and limit cards preserve drafts and make only local decisions."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_queue_card(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地队列组件测试')
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        draft='等待期间保留的草稿'+('草'*1050)
        for status,choice in [('waiting','cancel'),('error','lite')]:
            event_id='queue-'+status
            question={'schema':1,'id':event_id,'prompt':'模拟排队状态','multiple':False,'selectSends':True,'options':[{'id':'cancel','label':'取消等待'},{'id':'lite','label':'使用轻量模式'},{'id':'max','label':'使用高质量模式'}],'queue':{'status':status,'waitSeconds':125,'modes':[{'id':'lite','waitSeconds':0},{'id':'max','waitSeconds':300}]}}
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.answerContents;delete task.workTrace;delete task.question;task.contentStream={schema:1,items:[{id:'queue-intro',type:'chat',text:'准备执行'},{id:"+json.dumps(event_id)+",type:'question',question:"+json.dumps(question,ensure_ascii=False)+"}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');card='[data-testid=queue-card][data-question-id="'+event_id+'"]'
            wait('document.querySelector('+json.dumps(card)+')?.dataset.queueStatus==='+json.dumps(status))
            assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("本地模拟")')
            if status=='waiting':
                assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("约 3 分钟") && document.querySelector('+json.dumps(card)+').textContent.includes("无需等待")'),'waiting estimates come from recorded values'
            else:
                assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("模拟队列已满")'),'the queue limit uses a distinct state'
            command('fill','[data-primary-editor=true]',draft)
            wait("document.querySelector('[data-testid=composer-send]')?.matches(':disabled,[disabled=true],[aria-disabled=true]')")
            command('focus','[data-primary-editor=true]');command('press','Enter')
            assert evaluate(f"!{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==={json.dumps(event_id)}).question.response"),'normal draft input cannot choose a queue action'
            action=card+' [data-queue-choice='+choice+']';command('scrollintoview',action);command('focus',action);command('press','Enter')
            wait('!document.querySelector('+json.dumps(card)+')')
            assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==="+json.dumps(draft,ensure_ascii=False)),'queue decisions preserve the ordinary draft'
            assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==={json.dumps(event_id)}).question.response.selected[0]==={json.dumps(choice)}")
            if choice=='cancel':
                assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).status==='cancelled'")
                wait("!!document.querySelector('[data-testid=queue-cancelled]')")
                command('reload');wait("!!document.querySelector('[data-testid=queue-cancelled]')")
                assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==="+json.dumps(draft,ensure_ascii=False))
            no_overflow()
        check(client+' queue waiting, limit, cancel and alternate mode preserve the draft without external operations')

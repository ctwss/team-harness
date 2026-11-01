"""Recorded mock credit notices belong to explicit messages, never inferred costs."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_credit_notice(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','模拟积分提示组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id');turn='[data-turn-id="'+task_id+'"]'
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-credit-notice]')+')'),'ordinary messages never infer an unrecorded billing notice'
        evaluate("""(()=>{const data=STORE,task=data.tasks.find(item=>item.id===TASK);task.creditNotice='campaign';task.answer='这是一条本地模拟回答。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;task.attemptHistory=[{attempt:1,status:'failed',started:task.started,step:task.step,answer:'上次模拟回答',contentStream:{schema:1,items:[{id:'old-credit-process',type:'chat',text:'上次过程',creditNotice:'campaign'},{id:'old-credit-answer',type:'answer',creditNotice:'waived'}]}}];task.attempt=2;task.contentStream={schema:1,items:[{id:'credit-process',type:'chat',text:'正在整理记录',creditNotice:'waived'},{id:'credit-answer',type:'answer',creditNotice:'campaign'}]};data.messages.push({id:'credit-message',author:'成员',authorRef:{kind:'human',id:'member',name:'成员'},taskId:task.id,content:'模拟历史消息',created:Date.now()-10000,creditNotice:'waived'});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE).replace('TASK',json.dumps(task_id)))
        command('reload');wait('!!document.querySelector('+json.dumps(turn+' [data-user-message] [data-credit-notice=campaign]')+')')
        history='[data-message-id=credit-message] [data-credit-notice=waived]';wait('!!document.querySelector('+json.dumps(history)+')')
        answer=turn+' [data-testid=ai-answer] [data-credit-notice=campaign]';wait('!!document.querySelector('+json.dumps(answer)+')')
        toggle=turn+' [data-testid=progress-toggle]';command('scrollintoview',toggle)
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
        process=turn+' [data-step-item-id=credit-process] [data-credit-notice=waived]';wait('!!document.querySelector('+json.dumps(process)+')')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(turn+' [data-credit-notice]')+')).every(node=>node.textContent.includes("模拟记录"))'),'every notice is explicitly labelled as mock data'
        attempts=turn+' [data-testid=attempt-history]';command('scrollintoview',attempts+' > summary');command('click',attempts+' > summary');command('click',attempts+' > [data-attempt-history="1"] > summary')
        old=attempts+' > [data-attempt-history="1"]';wait('!!document.querySelector('+json.dumps(old+' [data-message-role=assistant] [data-credit-notice=waived]')+')')
        command('click',old+' > details > summary');wait('!!document.querySelector('+json.dumps(old+' > details [data-credit-notice=campaign]')+')')
        command('reload');wait('!!document.querySelector('+json.dumps(answer)+') && !!document.querySelector('+json.dumps(history)+')')
        no_overflow();check(client+' '+str(width)+' credit notice follows explicit user, process, answer and archived attempt records without inferring charges')

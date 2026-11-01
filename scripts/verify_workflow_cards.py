"""Workflow confirmations and recorded job links are local and event-scoped."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_workflow_cards(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地工作流组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def confirmation(ident,owner=True,**extra):
            return {'id':ident,'type':'workflow-confirmation','jobId':'job-'+ident,'brief':'整理应用开发需求','estimatedAgentCalls':3,'status':'required','owner':owner,'jobStatus':'pending',**extra}
        def delivery(ident,job,kind='agent'):
            return {'id':ident,'type':'workflow-delivery','jobId':job,'kind':kind,'brief':'已记录的任务结果 '+ident}
        events=[{'id':'job-event','type':'job','jobId':'job-recorded','agent':'示例代理','kind':'agent','title':'需求整理','status':'succeeded','detail':'这是对应的本地子任务。'},confirmation('workflow-a'),confirmation('workflow-b'),confirmation('workflow-other',owner=False),confirmation('workflow-absorbed',absorbed=True),confirmation('workflow-resolved',resolved=True),confirmation('workflow-running',jobStatus='running'),delivery('delivery-recorded','job-recorded'),delivery('delivery-missing','missing','workflow'),delivery('delivery-media','media','media'),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';a=turn+' [data-workflow-id=workflow-a]';b=turn+' [data-workflow-id=workflow-b]';other=turn+' [data-workflow-id=workflow-other]'
        wait('!!document.querySelector('+json.dumps(a)+')')
        assert evaluate('!document.querySelector("[data-workflow-id=workflow-absorbed], [data-workflow-id=workflow-resolved], [data-workflow-id=workflow-running], [data-workflow-id=delivery-media]")'),'resolved, absorbed and media events use their own renderers'
        assert evaluate('document.querySelector('+json.dumps(other)+').textContent.includes("仅会话所有者") && !document.querySelector('+json.dumps(other+' [data-workflow-decision]')+')')
        for card,decision,status in ((a,'approve','approved'),(b,'reject','rejected')):
            button=card+' [data-workflow-decision='+decision+']';command('scrollintoview',button);command('click',button)
            wait('document.querySelector('+json.dumps(card)+').dataset.workflowStatus==='+json.dumps(status));wait('document.activeElement===document.querySelector('+json.dumps(card)+')')
        known=turn+' [data-workflow-id=delivery-recorded]';missing=turn+' [data-workflow-id=delivery-missing]'
        assert evaluate('document.querySelector('+json.dumps(missing)+').tagName==="DIV"'),'missing job details must not link to an invented target'
        command('scrollintoview',known);command('click',known);wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='job-recorded'")
        assert evaluate("document.querySelector('[data-testid=child-detail]').textContent.includes('对应的本地子任务')")
        command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=child-detail]')")
        wait('document.activeElement===document.querySelector('+json.dumps(known)+')')
        command('reload');wait('document.querySelector('+json.dumps(a)+')?.dataset.workflowStatus==="approved" && document.querySelector('+json.dumps(b)+')?.dataset.workflowStatus==="rejected"')
        no_overflow();check(client+' workflow owner decisions, hidden states, scoped child details and refresh')

"""Workflow confirmations and recorded job links are local and event-scoped."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_workflow_cards(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地工作流组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def confirmation(ident,owner=True,**extra):
            return {'id':ident,'type':'workflow-confirmation','jobId':'job-'+ident,'brief':'整理应用开发需求','estimatedAgentCalls':3,'status':'required','owner':owner,'jobStatus':'pending',**extra}
        def delivery(ident,job,kind='agent',**extra):
            return {'id':ident,'type':'workflow-delivery','jobId':job,'kind':kind,'brief':'已记录的任务结果 '+ident,**extra}
        events=[{'id':'job-event','type':'job','jobId':'job-recorded','agent':'示例代理','kind':'agent','title':'需求整理','status':'succeeded','detail':'这是对应的本地子任务。'},{'id':'embedded-job','type':'job','jobId':'job-workflow-absorbed','agent':'本地模拟','kind':'workflow','title':'准备并行工作流','status':'pending','detail':'仅有本地记录'},{'id':'partial-group','type':'job-group','title':'正在加载工作流组','loadState':'loading','jobs':[{'id':'partial-job','type':'job','jobId':'job-workflow-partial','agent':'本地模拟','kind':'workflow','title':'部分加载的工作流','status':'pending','detail':'仅有本地记录'}]},confirmation('workflow-partial',absorbed=True),confirmation('workflow-a'),confirmation('workflow-b'),confirmation('workflow-other',owner=False),confirmation('workflow-absorbed',absorbed=True),confirmation('workflow-orphan',absorbed=True),confirmation('workflow-duplicate-a',jobId='ambiguous-job'),confirmation('workflow-duplicate-b',jobId='ambiguous-job'),confirmation('workflow-resolved',resolved=True),confirmation('workflow-running',jobStatus='running'),delivery('delivery-recorded','job-recorded'),delivery('delivery-readonly','job-recorded',readOnly=True),delivery('delivery-workflow','job-workflow-absorbed','workflow'),delivery('delivery-workflow-agent','job-recorded','workflow'),delivery('delivery-missing','missing','workflow'),delivery('delivery-media','media','media'),{'id':'answer','type':'answer'}]
        events[3:3]=[{'id':'summary-job-'+str(index),'type':'job','jobId':'summary-'+str(index),'agent':'示例代理','kind':'agent','title':'摘要任务 '+str(index),'status':'succeeded','detail':'本地记录'} for index in range(4)]
        events.insert(3,{'id':'process-event','type':'job','jobId':'job-process','agent':'本地模拟','kind':'exec','title':'运行本地检查','status':'succeeded','detail':'python --version','resultPreview':'Python 3'})
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer.text='本地演示完成。';task.answer.deliveryKind='result';delete task.answer.contents;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';a=turn+' [data-workflow-id=workflow-a]';b=turn+' [data-workflow-id=workflow-b]';other=turn+' [data-workflow-id=workflow-other]'
        wait('!!document.querySelector('+json.dumps(a)+')')
        assert evaluate('!document.querySelector("[data-workflow-id=workflow-resolved], [data-workflow-id=workflow-running], [data-workflow-id=delivery-media]")'),'resolved, nonpending and media events use their own renderers'
        assert evaluate('!!document.querySelector("[data-workflow-id=workflow-orphan]:not([data-embedded])")'),'an unmatched absorbed confirmation remains visible'
        partial=turn+' [data-workflow-id=workflow-partial]'
        assert evaluate('document.querySelectorAll('+json.dumps(partial)+').length===1 && !document.querySelector('+json.dumps(partial)+').dataset.embedded && !!document.querySelector('+json.dumps(partial+' [data-workflow-decision=approve]')+')'), 'a partially loaded one-child group keeps its confirmation visible and actionable'
        partial_button=partial+' [data-workflow-decision=approve]';command('scrollintoview',partial_button);command('click',partial_button)
        wait('document.querySelector('+json.dumps(partial)+').dataset.workflowStatus==="approved"')
        assert evaluate('!!document.querySelector("[data-workflow-id=workflow-duplicate-a]") && !document.querySelector("[data-workflow-id=workflow-duplicate-a] [data-workflow-decision]") && !document.querySelector("[data-workflow-id=workflow-duplicate-b] [data-workflow-decision]")'),'ambiguous pending requests are visible but cannot be decided'
        toggle=turn+' [data-testid=progress-toggle]'
        if evaluate('document.querySelector('+json.dumps(toggle)+')?.getAttribute("aria-expanded")==="false"'):command('click',toggle)
        embedded=turn+' [data-step-item-id=embedded-job] [data-workflow-id=workflow-absorbed]'
        wait('!!document.querySelector('+json.dumps(embedded)+')')
        assert evaluate('document.querySelectorAll("[data-workflow-id=workflow-absorbed]").length===1 && document.querySelector('+json.dumps(embedded)+').dataset.embedded==="true" && document.querySelector('+json.dumps(turn+' [data-step-item-id=embedded-job]')+').textContent.includes("等待审批")'),'a matching confirmation appears once inside its pending workflow card'
        embedded_button=embedded+' [data-workflow-decision=approve]';command('scrollintoview',embedded_button);command('click',embedded_button)
        wait('!document.querySelector('+json.dumps(embedded)+')')
        assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='workflow-absorbed').resolved===true"),'the decision resolves the original event'
        wait('document.activeElement===document.querySelector('+json.dumps(turn+' [data-step-item-id=embedded-job] [data-workflow-job-trigger]')+')')
        assert evaluate('document.querySelector('+json.dumps(other)+').textContent.includes("仅会话所有者") && !document.querySelector('+json.dumps(other+' [data-workflow-decision]')+')')
        for card,decision,status in ((a,'approve','approved'),(b,'reject','rejected')):
            button=card+' [data-workflow-decision='+decision+']';command('scrollintoview',button);command('click',button)
            wait('document.querySelector('+json.dumps(card)+').dataset.workflowStatus==='+json.dumps(status));wait('document.activeElement===document.querySelector('+json.dumps(card)+')')
        known=turn+' [data-workflow-id=delivery-recorded]';missing=turn+' [data-workflow-id=delivery-missing]'
        assert evaluate('document.querySelector('+json.dumps(missing)+').tagName==="BUTTON"'),'a workflow without a saved job opens the session list without inventing a detail'
        assert evaluate('document.querySelector('+json.dumps(known)+').closest("[data-testid=job-card]")?.dataset.jobId==="job-recorded" && document.querySelector('+json.dumps(known)+').textContent.includes("需求整理")'),'a matching delivery reuses the recorded job card'
        assert evaluate('document.querySelector("[data-workflow-id=delivery-readonly]").tagName==="DIV" && document.querySelector("[data-workflow-id=delivery-workflow]").tagName==="BUTTON"'),'read-only results stay static while a recorded workflow opens its list'
        command('scrollintoview',known);command('click',known);wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='job-recorded'")
        assert evaluate("document.querySelector('[data-testid=child-detail]').textContent.includes('对应的本地子任务')")
        command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=child-detail]')")
        wait('document.activeElement===document.querySelector('+json.dumps(known)+')')
        matched_agent=turn+' [data-workflow-id=delivery-workflow-agent]';command('scrollintoview',matched_agent);command('click',matched_agent)
        wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='job-recorded'")
        command('click','[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close');wait("!document.querySelector('[data-testid=child-detail]')")
        workflow=turn+' [data-workflow-id=delivery-workflow]';command('scrollintoview',workflow);command('click',workflow)
        wait("!!document.querySelector('[data-testid=job-panel-list]')?.getClientRects().length")
        assert evaluate("document.querySelector('[data-testid=job-panel-list]').textContent.includes('需求整理') && document.querySelector('[data-testid=job-panel-list]').textContent.includes('运行中')"),'list contains recorded jobs grouped by their own state'
        assert evaluate("!document.querySelector('[data-cascade-entry=process-event]')"),'the agent list excludes background processes'
        screenshot('job-panel/'+client+'-agent-list.png')
        if client=='desktop':
            command('click','[data-testid=job-panel-expand]');wait("!!document.querySelector('[data-reader-expanded=true]')")
            command('click','[data-testid=job-panel-expand]');wait("!document.querySelector('[data-reader-expanded=true]') && !!document.querySelector('[data-testid=job-panel-list]')?.getClientRects().length")
        group='[data-cascade-entry=partial-group] [data-testid=job-list-entry]';command('scrollintoview',group);command('click',group)
        wait("!!document.querySelector('[data-cascade-entry=partial-group] [data-job-row=partial-job]')")
        command('click','[data-cascade-entry=partial-group] [data-job-row=partial-job] button');wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='job-workflow-partial'")
        command('click','[aria-label="返回任务列表"]');wait("!!document.querySelector('[data-testid=job-panel-list]')?.getClientRects().length")
        assert evaluate("document.querySelector('[data-cascade-entry=partial-group] [data-testid=job-list-entry]').getAttribute('aria-expanded')==='true'"),'returning preserves the expanded group'
        wait("document.activeElement===document.querySelector('[data-cascade-entry=partial-group] [data-job-row=partial-job] button')")
        entry='[data-cascade-entry=job-event] [data-testid=job-list-entry]';command('scrollintoview',entry);command('click',entry)
        wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='job-recorded'")
        command('click','[aria-label="返回任务列表"]');wait("!!document.querySelector('[data-testid=job-panel-list]')?.getClientRects().length")
        close_panel='[data-testid=job-panel-close]' if client=='desktop' else '.mobile-preview .preview-head [aria-label="关闭"]'
        command('click',close_panel);wait("!document.querySelector('[data-testid=job-panel-list]')")
        command('scrollintoview',missing);command('click',missing);wait("!!document.querySelector('[data-testid=job-panel-list]')?.getClientRects().length")
        command('scrollintoview',entry);command('click',entry);wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='job-recorded'")
        command('click','[aria-label="返回任务列表"]');wait("!!document.querySelector('[data-testid=job-panel-list]')?.getClientRects().length")
        command('reload');wait('document.querySelector('+json.dumps(a)+')?.dataset.workflowStatus==="approved" && document.querySelector('+json.dumps(b)+')?.dataset.workflowStatus==="rejected" && document.querySelector('+json.dumps(partial)+')?.dataset.workflowStatus==="approved"')
        if evaluate('document.querySelector('+json.dumps(toggle)+')?.getAttribute("aria-expanded")==="false"'):command('click',toggle)
        details=turn+' [data-testid=turn-activity]:has([data-step-item-id=embedded-job]) [data-testid=execution-details]'
        command('scrollintoview',details);command('click',details);wait("!!document.querySelector('[data-testid=job-summary-all-agent]')")
        command('click','[data-summary-job=process-event]');wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='job-process'")
        command('click','[aria-label="返回任务列表"]');wait("!!document.querySelector('[data-testid=job-panel-list]')?.getClientRects().length")
        assert evaluate("!!document.querySelector('[data-cascade-entry=process-event]') && !document.querySelector('[data-cascade-entry=job-event]')"),'the process list does not include agents'
        screenshot('job-panel/'+client+'-process-list.png')
        command('click',close_panel);wait("!document.querySelector('[data-testid=job-panel-list]')")
        command('scrollintoview',details);command('click',details);wait("!!document.querySelector('[data-testid=job-summary-all-agent]')")
        command('click','[data-testid=job-summary-all-agent]');wait("!!document.querySelector('[data-testid=job-panel-list]')?.getClientRects().length")
        command('scrollintoview',entry);command('click',entry);wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='job-recorded'")
        command('click','[aria-label="返回任务列表"]');wait("!!document.querySelector('[data-testid=job-panel-list]')?.getClientRects().length")
        no_overflow();check(client+' workflow owner decisions, hidden states, scoped child details and refresh')

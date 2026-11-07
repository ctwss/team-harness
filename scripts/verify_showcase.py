"""The recorded Manus reference set through both compiled product clients."""
from verify_helpers import STORE, reset_both, role_clicker


def verify_showcase(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    root='example-manus-long-expense'
    for client in clients:
        reset_both(desktop,mobile,click,wait)
        phone=client=='mobile'
        command('set','viewport','390' if phone else '1416','844' if phone else '827')
        if phone: mobile('tasks')
        else: desktop()
        # Simulate a previous demo snapshot and its separate preview stores.
        evaluate("""(()=>{const state=JSON.parse(localStorage.getItem('team-harness.demo.v1'));state.schema=4;state.tasks.push({id:'obsolete-demo'});localStorage.setItem('team-harness.demo.v1',JSON.stringify(state));localStorage.setItem('team-harness.expense-demo.v1','old');localStorage.setItem('team-harness.focus-lists.v1','old');localStorage.setItem('th-unrelated-test','keep')})()""")
        command('reload')
        wait(STORE+".schema===6 && !"+STORE+".tasks.some(task=>task.id==='obsolete-demo')")
        assert evaluate("localStorage.getItem('team-harness.expense-demo.v1')==='{}' && localStorage.getItem('team-harness.focus-lists.v1')==='{}' && localStorage.getItem('th-unrelated-test')==='keep'")
        if phone: mobile('tasks')
        else: desktop('tasks')
        wait("document.querySelectorAll('[data-conversation-id]').length===8")
        assert evaluate(STORE+".schema===6 && "+STORE+".tasks.length===45 && "+STORE+".conversations.length===8")
        assert evaluate('["manus-travel-week","manus-customer-email","manus-quarter-review","manus-team-review","manus-launch-settlement","manus-collaboration-auth","manus-parallel-research","manus-long-expense"].every(key=>!!document.querySelector("[data-conversation-id=example-"+key+"]"))')
        assert evaluate("document.querySelector('[data-conversation-id=example-manus-long-expense]')?.textContent.includes('报销')")
        assert evaluate("!document.querySelector('[data-testid=reference-rebuild], [data-testid=expense-replay]')")
        command('click','[data-conversation-id='+root+']')
        wait("document.querySelectorAll('[data-turn-id][data-state]:not([data-state=message])').length===5")
        assert evaluate("!!document.querySelector('[data-turn-id=example-manus-long-expense-5]')")
        assert evaluate(STORE+".artifacts.filter(a=>a.development?.expenseRelease).length===3")
        no_overflow();screenshot('single-expense-reference/'+client+'-conversation.png')
        command('reload')
        wait("!!document.querySelector('[data-turn-id=example-manus-long-expense-5]')")
        assert evaluate(STORE+".tasks.length===45 && "+STORE+".conversations.length===8")
        check(client+' single recorded expense reference: task navigation, five turns, three deliverables and refresh')
        if phone:
            mobile('tasks')
            wait("!!document.querySelector('[data-conversation-id=example-manus-collaboration-auth]')")
            command('click','[data-conversation-id=example-manus-collaboration-auth]')
            wait("!!document.querySelector('[data-turn-id=example-manus-collaboration-auth-2] [data-session-type=mcp-authorization]')")
            assert evaluate("document.querySelector('[data-turn-id=example-manus-collaboration-auth-2] [data-session-type=mcp-authorization]').textContent.includes('请登录后使用此连接器')")
            assert evaluate("document.querySelector('[data-turn-id=example-manus-collaboration-auth-5] [data-session-type=schedule-mode-notice]').textContent.includes('设置定时任务的确认方式')")
            mobile('tasks')
            wait("!!document.querySelector('[data-conversation-id=example-manus-parallel-research]')")
            command('click','[data-conversation-id=example-manus-parallel-research]')
            wait("!!document.querySelector('[data-turn-id=example-manus-parallel-research] [data-testid=wide-research]')")
            assert evaluate("document.querySelector('[data-turn-id=example-manus-parallel-research] [data-wide-limit]')?.textContent.includes('当前并发子任务')")
            assert evaluate("!!document.querySelector('[data-turn-id=example-manus-parallel-research] [data-wide-upgrade]')")
            check('mobile collaboration-auth and parallel-research component showcase')
            continue
        desktop('tasks')
        wait("document.querySelectorAll('[data-conversation-id]').length===8")
        streams={
            'manus-travel-week':{'count':6,'types':['calendar-search','calendar-cards','meeting-record','schedule-mode-notice','new-task-suggestion']},
            'manus-customer-email':{'count':7,'types':['connector-inspection','email-drafts','service-notice','client-authorization','config-suggestion']},
            'manus-quarter-review':{'count':6,'types':['wide-research','quality-advice','artifact','resource-access','data-level-changed','image-generation']},
            'manus-team-review':{'count':6,'types':['collaboration-invite','project-integration','workflow-confirmation','artifact']},
            'manus-launch-settlement':{'count':6,'types':['payment-request','social-search','social-post','shopify-delete','video-offer','video-approval','marketing-mode','memory-update','addon-notice','queue-cancelled']},
            'manus-collaboration-auth':{'count':6,'types':['collaboration-invite','mcp-authorization','schedule-mode-notice']},
            'manus-parallel-research':{'count':3,'types':['wide-research','job-group','job-summary']},
        }
        for key,stream in streams.items():
            desktop('tasks')
            wait("!!document.querySelector('[data-conversation-id=example-"+key+"]')")
            command('click','[data-conversation-id=example-'+key+']')
            wait("document.querySelectorAll('[data-turn-id][data-state]:not([data-state=message])').length==="+str(stream['count']))
            assert evaluate("(()=>{const tasks=JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.filter(task=>task.id==='example-"+key+"'||task.id.startsWith('example-"+key+"-'));const types=new Set(tasks.flatMap(task=>task.contentStream.items.map(item=>item.type)));return tasks.length==="+str(stream['count'])+"&&"+str(stream['types']).replace("'",'"')+".every(type=>types.has(type))})()")
        assert evaluate("(()=>{const data=JSON.parse(localStorage.getItem('team-harness.demo.v1'));return data.tasks.some(task=>task.id.startsWith('example-manus-quarter-review')&&task.contentStream.items.some(item=>item.type==='tool'&&item.skill&&item.skill.name==='quarter-review'))})()"),'the quarterly review records a skill read'
        desktop('tasks')
        wait("!!document.querySelector('[data-conversation-id=example-manus-collaboration-auth]')")
        command('click','[data-conversation-id=example-manus-collaboration-auth]')
        wait("!!document.querySelector('[data-turn-id=example-manus-collaboration-auth-2] [data-session-type=mcp-authorization]')")
        assert evaluate("document.querySelector('[data-turn-id=example-manus-collaboration-auth-2] [data-session-type=mcp-authorization]').textContent.includes('请登录后使用此连接器')")
        assert evaluate("document.querySelector('[data-turn-id=example-manus-collaboration-auth-5] [data-session-type=schedule-mode-notice]').textContent.includes('设置定时任务的确认方式')")
        desktop('tasks')
        wait("!!document.querySelector('[data-conversation-id=example-manus-parallel-research]')")
        command('click','[data-conversation-id=example-manus-parallel-research]')
        wait("!!document.querySelector('[data-turn-id=example-manus-parallel-research] [data-testid=wide-research]')")
        assert evaluate("document.querySelector('[data-turn-id=example-manus-parallel-research] [data-wide-limit]')?.textContent.includes('当前并发子任务')")
        assert evaluate("!!document.querySelector('[data-turn-id=example-manus-parallel-research] [data-wide-upgrade]')")
        # The most novel family keeps its recorded decisions and delivery readable, not only stored.
        desktop('tasks')
        wait("!!document.querySelector('[data-conversation-id=example-manus-team-review]')")
        command('click','[data-conversation-id=example-manus-team-review]')
        wait("!!document.querySelector('[data-turn-id=example-manus-team-review-5]')")
        assert evaluate("!!document.querySelector('[data-testid=workflow-confirmation][data-workflow-status=required]')")
        assert evaluate("document.querySelector('[data-turn-id=example-manus-team-review-5]').textContent.includes('协作评审结论')")
        command('click','[data-preview-open=artifact-example-manus-team-review-5]')
        wait("!!document.querySelector('[data-testid=document-preview]')")
        command('click','aside[data-open=true] header [aria-label=关闭]')
        check('desktop eight recorded references: per-stream event families, session controls, wide-research limit and delivery preview')

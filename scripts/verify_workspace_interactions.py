"""Manus-style question → tool → files → fixed reference, using real UI entries."""
import json
import zipfile
from tempfile import TemporaryDirectory
from pathlib import Path
from verify_helpers import STORE, reset_desktop, role_clicker, open_composer_context


def verify_resource_readers(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    """Recorded fixture data, then real steps, tabs and history controls on both clients."""
    click = role_clicker(command)
    for client in ('desktop', 'mobile'):
        command('set', 'viewport', '1440' if client == 'desktop' else '390', '900' if client == 'desktop' else '844')
        reset_desktop(desktop, click, wait)
        evaluate("""(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),t=d.tasks.find(t=>t.id==='task-demo');
        const oldTrace={schema:1,groups:[{id:'old-records',title:'历史构建',items:[{id:'record-terminal',type:'tool',tool:'terminal',title:'历史构建',status:'failed',output:{kind:'terminal',command:'npm run build',output:'旧记录不会被新尝试覆盖'}}]}]};
        t.attempt=2;t.status='succeeded';t.step=4;t.failFirst=false;delete t.pausedAt;delete t.question;
        t.attemptHistory=[{attempt:1,status:'failed',started:t.started,step:2,answer:'保留的第一次尝试',workTrace:oldTrace}];
        const artifact={id:'workspace-artifact',taskId:t.id,title:'资源工作区说明',version:1,approved:false,kind:'document',content:'# 资源工作区说明\\n\\n'+('这是保留阅读位置的长文档。\\n\\n'.repeat(100)),created:t.started};d.artifacts.push(artifact);t.artifactId=artifact.id;
        t.workTrace={schema:1,groups:[{id:'workspace-records',title:'核对与生成',items:[
        {id:'record-search',type:'tool',tool:'browser',title:'检索工作区交互参考',status:'succeeded',output:{kind:'browser',title:'工作区交互参考',query:'资源页签与阅读位置',summary:'以下为本地验收保存的示例结果。',results:[{title:'资源身份与固定版本',url:'https://example.org/resources',summary:'同一资源复用页签，不同版本独立保存。'},{title:'历史记录与阅读位置',url:'https://example.org/history',summary:'回看历史时保留当前执行状态。'}]}},
        {id:'record-file',type:'tool',tool:'file',title:'更新工作区说明',status:'succeeded',output:{kind:'file',operation:'write',before:'# 修改前\\n\\n原始说明。',content:'# 修改后\\n\\n已补充资源切换和历史定位。'},resources:{artifactIds:[artifact.id]}},
        {id:'record-terminal',type:'tool',tool:'terminal',title:'检查生成结果',status:'succeeded',output:{kind:'terminal',command:'npm run build',output:'当前尝试的构建通过'}}]}]};
        localStorage.setItem('team-harness.demo.v1',JSON.stringify(d))})()""")
        if client == 'desktop':
            desktop('task?id=task-demo')
            command('reload')
            wait('window.__TEAM_APP__?.ready === true')
        else:
            mobile('task', '?id=task-demo')
        wait("!!document.querySelector('[data-turn-id=task-demo] [data-testid=progress-toggle]')")
        progress='[data-turn-id=task-demo] [data-testid=progress-toggle]'
        def expand_progress():
            wait("document.querySelector('[data-turn-id=task-demo] [data-testid=ai-answer]')?.getAttribute('data-display-settled')==='true'")
            if evaluate('document.querySelector('+json.dumps(progress)+').getAttribute("aria-expanded")!=="true"'):
                command('scrollintoview',progress)
                wait("(()=>{const button=document.querySelector("+json.dumps(progress)+");const rect=button.getBoundingClientRect();return button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))})()")
                command('click',progress)
        expand_progress()
        group='[data-turn-id=task-demo] [data-step-group-id=workspace-records]'
        wait('!!document.querySelector('+json.dumps(group)+')')
        if evaluate('document.querySelector('+json.dumps(group+' [data-testid=step-group-toggle]')+')?.getAttribute("aria-expanded")!=="true"'):
            command('click',group+' [data-testid=step-group-toggle]')
        command('scrollintoview',group+' [data-step-item-id=record-search]')
        command('click',group+' [data-step-item-id=record-search]')
        wait("document.querySelectorAll('[data-testid=tool-detail] .th-search-results article').length===2")
        assert evaluate("document.querySelector('[data-testid=tool-history]').textContent.includes('记录 2 / 4')")
        no_overflow()
        screenshot('resource-workspace/'+client+'-search.png')
        click('上一条记录')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('旧记录不会被新尝试覆盖')")
        assert evaluate("document.querySelector('[data-testid=tool-history]').textContent.includes('第 1 次尝试')")
        click('下一条记录')
        click('下一条记录')
        wait("document.querySelector('[data-testid=tool-detail]')?.dataset.toolKind==='file'")
        command('click','[data-testid=tool-detail] [role=button][aria-pressed=false]' if client=='mobile' else '[data-testid=tool-detail] button[aria-pressed=false]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('原始说明')")
        screenshot('resource-workspace/'+client+'-file-before.png')
        command('click','[data-testid=tool-detail] [role=button][aria-pressed=false]' if client=='mobile' else '[data-testid=tool-detail] button[aria-pressed=false]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('已补充资源切换')")
        command('click','[data-testid=tool-detail] [data-resource-artifact=workspace-artifact]')
        wait("Array.from(document.querySelectorAll('[data-testid=resource-tabs] [role=tab]')).filter(node=>!node.closest('[inert],[aria-hidden=true]')).length===2")
        screenshot('resource-workspace/'+client+'-document-tabs.png')
        reader="[data-resource-scroll^='workspace-artifact:']"
        scroll="(()=>{const root=document.querySelector("+json.dumps(reader)+");return [...(root?.querySelectorAll('.uni-scroll-view')??[])].find(node=>['auto','scroll'].includes(getComputedStyle(node).overflowY))??root})()"
        wait(scroll+'.scrollHeight>'+scroll+'.clientHeight+500')
        evaluate(scroll+'.scrollTop=420')
        wait(scroll+'.scrollTop>400')
        command('click','[data-resource-tab=tool]')
        wait("document.querySelector('[data-testid=tool-detail]')?.dataset.toolKind==='file'")
        command('click','[data-testid=tool-detail] [data-resource-artifact=workspace-artifact]')
        assert evaluate("Array.from(document.querySelectorAll('[data-testid=resource-tabs] [role=tab]')).filter(node=>!node.closest('[inert],[aria-hidden=true]')).length===2"), 'reopening a fixed resource deduplicates its tab'
        wait(scroll+'.scrollTop>400')
        command('focus','[data-resource-tab=tool]')
        command('press','Home')
        wait("document.querySelector('[data-resource-tab=tool]')?.getAttribute('aria-selected')==='true'&&document.activeElement?.getAttribute('data-resource-tab')==='tool'")
        click('返回最新记录')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('当前尝试的构建通过')")
        assert evaluate(f"{STORE}.tasks.find(t=>t.id==='task-demo').status==='succeeded'")
        if client == 'mobile':
            command('set','viewport','320','568')
        no_overflow()
        screenshot('resource-workspace/'+client+'-latest.png')
        command('focus','[data-resource-tab=tool]')
        command('press','End')
        wait("document.querySelector('[data-resource-tab^=artifact]')?.getAttribute('aria-selected')==='true'&&document.activeElement?.getAttribute('data-resource-tab')?.startsWith('artifact:')")
        click('关闭资源 · 资源工作区说明')
        wait("Array.from(document.querySelectorAll('[data-testid=resource-tabs] [role=tab]')).filter(node=>!node.closest('[inert],[aria-hidden=true]')).length===1&&document.activeElement?.getAttribute('data-resource-tab')==='tool'")
        evaluate("(()=>{const data="+STORE+";data.theme='dark';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait("!!document.querySelector('[data-turn-id=task-demo] [data-testid=progress-toggle]')")
        expand_progress()
        wait('!!document.querySelector('+json.dumps(group)+')')
        if evaluate('document.querySelector('+json.dumps(group+' [data-testid=step-group-toggle]')+')?.getAttribute("aria-expanded")!=="true"'):
            command('click',group+' [data-testid=step-group-toggle]')
        command('scrollintoview',group+' [data-step-item-id=record-search]')
        command('click',group+' [data-step-item-id=record-search]')
        wait("document.querySelectorAll('[data-testid=tool-detail] .th-search-results article').length===2")
        no_overflow()
        screenshot('resource-workspace/'+client+'-dark-search.png')
        if client=='mobile':
            command('set','viewport','1180','820')
            wait("document.querySelector('.mobile-preview')?.getAttribute('data-docked')==='true'")
            no_overflow()
            screenshot('resource-workspace/mobile-tablet-dark.png')
        check(client+' resource readers: saved search results, exact old attempt, before/after content, fixed document tabs, scroll restoration, deduplication, keyboard switch, close focus and latest record without execution changes; dark theme and mobile tablet')


def verify_question_between_work(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport','1440' if client=='desktop' else '390','900' if client=='desktop' else '844')
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','生成需求文档，请先确认')
        command('press','Enter')
        wait("!!document.querySelector('[data-testid=question-card]')")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        turn='[data-turn-id="'+task_id+'"]'
        evaluate("(()=>{const data="+STORE+";data.tasks[0].workTrace={schema:1,groups:[{id:'before-answer',title:'提问前的示例过程',items:[{id:'before-answer-note',type:'chat',text:'本地演示：先检查材料，再询问用户。'}]}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('!!document.querySelector('+json.dumps(turn+' [data-testid=question-card]')+')')
        command('click',turn+' [data-testid=question-card] .th-question-option:first-child')
        command('click',turn+' [data-testid=question-card] .th-workspace-primary')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        wait('document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')?.getAttribute("data-display-settled")==="true"')
        def assert_order():
            kinds=evaluate('(()=>{const root=document.querySelector('+json.dumps(turn)+');const nodes=[...root.querySelectorAll("[data-content-id]")].filter(n=>!n.parentElement.closest("[data-content-id]"));return nodes.filter(n=>n.querySelector("[data-testid=turn-activity], [data-testid=question-answered]")).map(n=>n.querySelector("[data-testid=question-answered]")?"question":"activity")})()')
            assert kinds==['activity','question','activity'], 'recorded process stays on each side of the answered question: '+str(kinds)
            assert evaluate(f"{STORE}.tasks[0].questionAfterItemId==='before-answer-note'")
        assert_order()
        command('reload')
        wait('document.querySelectorAll('+json.dumps(turn+' [data-testid=progress-toggle]')+').length===2')
        assert_order()
        toggles=turn+' [data-testid=progress-toggle]'
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(toggles)+')).every(node=>node.textContent.includes("执行记录")&&!node.textContent.includes("工作了"))'), 'segment titles do not attribute the whole turn duration to each part'
        for index in (0,1):
            # Each toggle is in its own content wrapper, so use its segment identity.
            button=turn+' [data-content-id$="'+(':before-question' if index==0 else ':after-question')+'"] [data-testid=progress-toggle]'
            command('scrollintoview',button)
            if evaluate('document.querySelector('+json.dumps(button)+').getAttribute("aria-expanded")!=="true"'):command('click',button)
        assert evaluate('document.querySelectorAll('+json.dumps(toggles+'[aria-expanded=true]')+').length===2'), 'the two segments can be expanded independently'
        no_overflow();screenshot('manus-workspace-20261025/'+client+'-question-between-work.png')
        check(client+' recorded work, user answer and resumed work retain order through reload and independent expansion')


def verify_immediate_choice(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    """A recorded single-choice question sends on selection on both clients."""
    click=role_clicker(command)
    root='example-manus-long-expense'
    for client in ('desktop','mobile'):
        # Import through the visible desktop navigation before switching to a phone viewport.
        command('set','viewport','1416','827')
        reset_desktop(desktop,click,wait)
        click('报销回放')
        wait(f"{STORE}.tasks.some(t=>t.id==={json.dumps(root)})")
        # Reconstruct the observed waiting state in this isolated browser profile.
        evaluate("""(()=>{const data="""+STORE+""",task=data.tasks.find(t=>t.id==='example-manus-long-expense');
        const q=task.contentStream.items.find(item=>item.type==='question').question;
        delete q.response;delete q.replyInNextTurn;task.status='running';task.started=Date.now();task.step=1;
        task.events=[{status:'queued',at:task.started},{status:'running',at:task.started+1}];
        data.tasks=data.tasks.filter(t=>!t.id.startsWith('example-manus-long-expense-'));
        localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""")
        if client=='desktop':desktop('task?id='+root);command('reload')
        else:
            command('set','viewport','390','844')
            mobile('task','?id='+root)
        card='[data-turn-id="'+root+'"] [data-testid=question-card]'
        wait('!!document.querySelector('+json.dumps(card)+')')
        command('scrollintoview',card+' [data-testid=question-preview]')
        command('click',card+' [data-testid=question-preview]')
        wait("document.querySelector('[data-testid=question-document]')?.textContent.includes('费阅移动应用：实施方案')")
        assert evaluate("document.querySelector('[data-testid=question-document]').textContent.includes('完整原文件未采集')")
        no_overflow();screenshot('expense-recording/'+client+'-question-document.png')
        wait("(()=>{const n=document.querySelector('[data-testid=resource-tabs] .th-resource-tab-close'),r=n.getBoundingClientRect();return r.width>0&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=question-document]')")
        command('scrollintoview',card+' textarea');command('fill',card+' textarea','先输入的其他想法')
        command('scrollintoview',card+' .th-question-option:first-child')
        command('click',card+' .th-question-option:first-child')
        wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response?.selected[0]==='continue'")
        assert evaluate(f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response.text===''"),'choosing an immediate option does not append an earlier custom answer'
        assert evaluate("document.querySelector('.th-question-reply')?.textContent.trim()==='按方案继续，先预留会计系统接入'"), 'the choice is immediately shown as the user reply'
        command('reload')
        wait("!!document.querySelector('[data-testid=question-answered] .th-question-reply')")
        no_overflow();screenshot('expense-recording/'+client+'-answered.png')
        evaluate("""(()=>{const data="""+STORE+""",task=data.tasks.find(t=>t.id==='example-manus-long-expense');
        const q=task.contentStream.items.find(item=>item.type==='question').question;
        delete q.response;delete q.replyInNextTurn;task.status='running';task.started=Date.now();task.step=1;
        task.events=[{status:'queued',at:task.started},{status:'running',at:task.started+1}];
        data.tasks=data.tasks.filter(t=>!t.id.startsWith('example-manus-long-expense-'));
        localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""")
        command('reload');wait('!!document.querySelector('+json.dumps(card)+')')
        note=card+' textarea';command('scrollintoview',note);command('fill',note,'自定义回答')
        evaluate('(()=>{const input=document.querySelector('+json.dumps(note)+');input.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",isComposing:true,bubbles:true,cancelable:true}))})()')
        assert evaluate(f"!{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response"),'IME composition does not submit the answer'
        command('focus',note);command('press','Shift+Enter')
        assert evaluate('document.querySelector('+json.dumps(note)+').value.includes("\\n")'),'Shift+Enter keeps a newline'
        command('fill',note,'自定义回答\n第二行');command('focus',note);command('press','Enter')
        wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response?.text==='自定义回答\\n第二行'")
        assert evaluate(f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response.selected.length===0"),'the custom answer does not include an option'
        check(client+' immediate choice clears an earlier note; Enter, Shift+Enter and IME keep distinct answer behavior')
        def load_deferred(fixture):
            evaluate("""(()=>{const data="""+STORE+""",task=data.tasks.find(t=>t.id==='example-manus-long-expense');
            const event=task.contentStream.items.find(item=>item.type==='question');event.question="""+json.dumps(fixture,ensure_ascii=False)+""";event.id=event.question.id;
            task.status='running';task.started=Date.now();task.step=1;task.events=[{status:'queued',at:task.started},{status:'running',at:task.started+1}];
            data.tasks=data.tasks.filter(t=>!t.id.startsWith('example-manus-long-expense-'));
            localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""")
            command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.questionMode==="deferred"')
        multi={'schema':1,'id':'deferred-multi-demo','prompt':'请选择**需要的功能**','multiple':True,'presentation':'deferred','options':[{'id':'capture','label':'票据拍摄'},{'id':'approval','label':'审批'}]}
        load_deferred(multi)
        assert evaluate('document.querySelector('+json.dumps(card+' .th-question-prompt strong')+')?.textContent==="需要的功能"'),'the recorded question uses the same Markdown presentation as the assistant body'
        command('scrollintoview',card+' .th-question-option:first-child');command('click',card+' .th-question-option:first-child');command('click',card+' .th-question-option:nth-child(2)')
        note=card+' textarea';command('fill',note,'另外支持预算');assert evaluate('document.querySelectorAll('+json.dumps(card+' [aria-pressed=true]')+').length===2'),'multiple choices remain selected when a note is typed'
        command('focus',note);command('press','Enter')
        response=f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response"
        wait(response+"?.text==='另外支持预算'")
        assert evaluate(response+".selected.join(',')==='capture,approval'"),'the deferred answer retains both ordered options and its text'
        command('click','[data-testid=question-answered] summary');wait("document.querySelector('[data-testid=question-answered] details')?.open")
        assert evaluate("document.querySelector('[data-testid=question-answered] textarea[readonly]')?.value==='另外支持预算'")
        free={'schema':1,'id':'deferred-free-demo','prompt':'还有什么要求？','multiple':False,'presentation':'deferred','options':[]}
        load_deferred(free)
        assert evaluate('document.querySelector('+json.dumps(card+' textarea')+').getAttribute("aria-label")==="你的回答"'),'an optionless deferred question names its answer field'
        command('fill',card+' textarea','仅文字回答');command('focus',card+' textarea');command('press','Enter');wait(response+"?.text==='仅文字回答'")
        assert evaluate("document.querySelector('[data-testid=question-answered] summary').textContent.includes('显示回答')")
        command('click','[data-testid=question-answered] summary');wait("document.querySelector('[data-testid=question-answered] details')?.open")
        assert evaluate("document.querySelector('[data-testid=question-answered] textarea[readonly]')?.value==='仅文字回答'")
        no_overflow();check(client+' deferred multiple-choice and optionless questions submit and reopen their recorded answer')


def verify_recorded_child(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport','1416','827')
        reset_desktop(desktop,click,wait)
        click('报销回放')
        wait(f"{STORE}.tasks.some(t=>t.id==='example-manus-long-expense-4')")
        if client=='desktop':
            desktop('task?id=example-manus-long-expense-4')
        else:
            command('set','viewport','390','844')
            mobile('task','?id=example-manus-long-expense-4')
        budget_card='[data-turn-id="example-manus-long-expense-3"] [data-preview-open]'
        wait('!!document.querySelector('+json.dumps(budget_card)+')')
        command('scrollintoview',budget_card);command('click',budget_card)
        assert evaluate('!document.querySelector('+json.dumps('[data-turn-id="example-manus-long-expense-3"] [data-mobile-project-action]')+')'), 'an earlier view does not expose later project controls'
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='2'")
        if client=='mobile':
            command('click','[data-testid=expense-options-close]')
            wait("!document.querySelector('[data-testid=expense-preview]')")
        turn='[data-turn-id="example-manus-long-expense-4"]'
        toggle=turn+' [data-testid=progress-toggle]'
        wait('!!document.querySelector('+json.dumps(toggle)+')')
        assert evaluate('document.querySelector('+json.dumps(toggle)+').textContent.includes("工作了 9m 58s")'), 'the failed run retains its observed work duration'
        command('scrollintoview',toggle)
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")!=="true"'):command('click',toggle)
        card=turn+' [data-job-id="expense-recording:job:receipt-example"] :is(button,uni-button)'
        command('scrollintoview',card);command('click',card)
        wait("document.querySelector('[data-testid=child-detail]')?.textContent.includes('pnpm check')")
        assert evaluate("document.querySelector('[data-testid=child-detail]').dataset.childStatus==='succeeded'")
        assert evaluate("[...document.querySelectorAll('.th-child-result code')].map(node=>node.textContent).join('|')==='/home/ubuntu/feiyue/components/demo-receipt.tsx|pnpm check'"), 'recorded child result preserves its inline-code formatting'
        assert evaluate("document.querySelectorAll('[data-testid=resource-tabs] [role=tab]').length>=2"), 'the existing application and child keep independent tabs'
        no_overflow();screenshot('expense-recording/'+client+'-recorded-child-collapsed.png')
        command('click','.th-child-more')
        wait("document.querySelector('.th-child-more')?.getAttribute('aria-expanded')==='true' && document.querySelector('.th-child-assignment')?.textContent.includes('isDemoReceipt')")
        command('click','.th-child-steps summary')
        assert evaluate("document.querySelectorAll('.th-child-steps li').length===7 && document.querySelector('.th-child-steps').open")
        no_overflow();screenshot('expense-recording/'+client+'-recorded-child.png')
        command('click','[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=child-detail]')")
        if client=='mobile' and evaluate("!!document.querySelector('[data-testid=expense-preview]')"):
            command('click','[data-testid=expense-options-close]')
            wait("!document.querySelector('[data-testid=expense-preview]')")
        summary=turn+' [data-step-item-id="expense-recording:travel-1"]'
        command('scrollintoview',summary+' [data-testid=recorded-summary-toggle]')
        command('click',summary+' [data-testid=recorded-summary-toggle]')
        action=summary+' [data-testid=recorded-action]:is(button,[role=button])'
        command('scrollintoview',action);command('click',action)
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
        wait("!!document.querySelector('[data-testid=tool-output] .shiki')")
        assert evaluate("document.querySelector('.th-expense-code-file').textContent.includes('并非完整文件')")
        assert evaluate("document.querySelector('[data-testid=tool-output]').textContent.trimStart().startsWith('import type')"), 'the provenance notice must not become a fabricated source line'
        assert evaluate("new Set([...document.querySelectorAll('[data-testid=tool-output] .shiki span[style*=color]')].map(n=>getComputedStyle(n).color)).size>1"), 'the observed TypeScript is displayed with syntax colors'
        assert evaluate("(()=>{const n=document.querySelectorAll('[data-testid=tool-output] .shiki .line');return n.length>1&&Math.abs(n[1].getBoundingClientRect().top-n[0].getBoundingClientRect().top-22)<1})()"), 'syntax highlighting must not insert blank rows between source lines'
        if client=='mobile':
            assert evaluate("document.querySelector('.mobile-preview .preview-head').textContent.includes('费阅') && !document.querySelector('.mobile-preview .preview-head').textContent.includes('正在创建')"), 'a completed file read must not claim an active write'
        no_overflow();screenshot('expense-recording/'+client+'-recorded-tool.png')
        active_tab=evaluate("document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]').dataset.resourceTab")
        tab_count=evaluate("document.querySelectorAll('[data-testid=resource-tabs] [role=tab]').length")
        command('click','[data-testid=tool-detail] .th-expense-code-toolbar button:first-child')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='2'")
        assert evaluate("document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]').dataset.resourceTab") == active_tab, 'the captured file and its preview use the same version tab'
        assert evaluate("document.querySelectorAll('[data-testid=resource-tabs] [role=tab]').length") == tab_count, 'switching views must not create a duplicate application tab'
        command('click','[data-testid=development-toolbar] [aria-label=代码]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
        wait("(()=>{const n=document.querySelector('[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close'),r=n.getBoundingClientRect();return r.width>0&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click','[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]') && ![...document.querySelectorAll('[data-testid=tool-output]')].some(n=>!n.closest('[inert],[aria-hidden=true]'))")
        assert evaluate("!document.activeElement?.closest('[inert],[aria-hidden=true]')"), 'closing the reader must not leave focus in the hidden panel'
        check(client+' recorded child and file excerpt open independently from their original events')


def verify_expense_preview(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    click=role_clicker(command)
    task='example-manus-long-expense-5'
    for client in ('desktop','mobile'):
        command('set','viewport','1416','827')
        reset_desktop(desktop,click,wait)
        click('报销回放')
        wait(f"{STORE}.artifacts.some(a=>a.taskId==={json.dumps(task)} && a.version===3)")
        if client=='desktop':desktop('task?id='+task)
        else:
            command('set','viewport','390','844');mobile('task','?id='+task)
        card='[data-turn-id="'+task+'"] [data-preview-open]'
        wait('!!document.querySelector('+json.dumps(card)+')')
        command('scrollintoview',card);command('click',card)
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        assert evaluate("document.querySelector('[data-testid=expense-preview]').textContent.includes('本地演示')")
        toolbar='[data-testid=development-toolbar]'
        command('click',toolbar+' [aria-label=设置]')
        wait("(()=>{const n=document.querySelector('[data-testid=project-admin]');return n?.dataset.pane==='settings'&&n.getClientRects().length>0})()")
        assert evaluate("document.querySelector('[data-testid=project-admin]').textContent.includes('本地模拟')"), 'settings must identify their local-only scope'
        command('click','[data-testid=project-admin] [data-settings-section=backend]')
        wait("document.querySelector('[data-testid=project-admin]').textContent.includes('未连接后端服务')")
        command('click','[data-testid=project-admin] [data-settings-section=general]')
        wait("!!document.querySelector('[data-testid=project-manage-build]')")
        command('click','[data-testid=project-badge]')
        assert evaluate("document.querySelector('[data-testid=project-badge]').getAttribute('aria-checked')==='true'")
        command('click','[data-testid=project-manage-build]')
        wait("!!document.querySelector('[role=dialog][aria-label=构建与发布]')")
        command('click','[role=dialog][aria-label=构建与发布] [role=tab]:last-child')
        wait("document.querySelector('[role=dialog][aria-label=构建与发布] [role=tab]:last-child').getAttribute('aria-selected')==='true'")
        assert evaluate("document.querySelector('[role=dialog][aria-label=构建与发布]').textContent.includes('未接入应用构建和发布')")
        assert evaluate("(()=>{const n=[...document.querySelectorAll('[role=dialog][aria-label=构建与发布] [data-testid=project-build-action],[role=dialog][aria-label=构建与发布] [data-testid=project-publish-action]')];return n.length===2&&n.every(item=>item.disabled===true||item.getAttribute('disabled')==='true')})()"), 'local mock must not expose real build or publish actions'
        command('press','Escape')
        wait("!document.querySelector('[role=dialog][aria-label=构建与发布]')")
        command('click',toolbar+' [aria-label=数据库]')
        wait("(()=>{const n=document.querySelector('[data-testid=project-admin]');return n?.dataset.pane==='database'&&n.getClientRects().length>0})()")
        assert evaluate("document.querySelector('[data-testid=project-admin]').textContent.includes('未连接数据库')")
        if client=='mobile':
            command('set','viewport','320','844');no_overflow();command('set','viewport','390','844')
        command('click','[data-testid=project-db-columns]')
        wait("!!document.querySelector('[data-testid=project-admin] [data-column=email]')")
        command('click','[data-testid=project-admin] [data-column=email]')
        assert evaluate("document.querySelector('[data-testid=project-admin] [data-column=email]').getAttribute('aria-checked')==='false'")
        command('click','[data-testid=project-page-size]')
        command('click','[data-testid=project-admin] [data-page-size="25"]')
        assert evaluate("document.querySelector('[data-testid=project-page-size]').textContent.includes('25')")
        command('click','[data-testid=project-db-refresh]')
        wait("document.querySelector('[data-testid=project-admin]').textContent.includes('本地模拟数据已刷新')")
        command('click',toolbar+' :is(button,uni-button)[aria-label=预览]')
        wait("(()=>{const n=document.querySelector('[data-testid=expense-preview]');return n?.dataset.expenseRelease==='3'&&n.getClientRects().length>0})()")
        command('click',toolbar+' [aria-label=设置]')
        wait("(()=>{const n=document.querySelector('[data-testid=project-badge]');return n?.getAttribute('aria-checked')==='true'&&n.getClientRects().length>0})()")
        command('click',toolbar+' :is(button,uni-button)[aria-label=预览]')
        wait("(()=>{const n=document.querySelector('[data-testid=expense-preview]');return n?.dataset.expenseRelease==='3'&&n.getClientRects().length>0})()")
        history='[data-testid=development-toolbar] [aria-label=版本历史]'
        dialog='[role=dialog][aria-label=版本历史]'
        command('focus',history);command('press','Enter')
        wait("document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:nth-child(2)')!==null")
        assert evaluate("document.querySelectorAll('[role=dialog][aria-label=版本历史] [data-version-id]').length===3"), 'history must use the actual fixed versions'
        assert evaluate("document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:first-child').getAttribute('aria-pressed')==='true'")
        command('press','Escape')
        wait("!document.querySelector('[role=dialog][aria-label=版本历史]')")
        wait("document.activeElement?.getAttribute('aria-label')==='版本历史'")
        command('click',history)
        wait("!!document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:nth-child(2)')")
        command('focus',dialog+' [data-version-id]:nth-child(2)');command('press','Enter')
        wait("document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:nth-child(2)').getAttribute('aria-pressed')==='true'")
        assert evaluate("document.querySelector('[role=dialog][aria-label=版本历史] [aria-label=所选版本详情]').textContent.includes('v2')"), 'selection must update the actual version detail'
        command('click',dialog+' [aria-label=所选版本详情] :is(button,uni-button)')
        wait("!document.querySelector('[role=dialog][aria-label=版本历史]') && document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='2'")
        wait("document.activeElement?.getAttribute('aria-label')==='版本历史'")
        command('click',history)
        wait("!!document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:first-child')")
        command('click',dialog+' [data-version-id]:first-child')
        command('click',dialog+' [aria-label=所选版本详情] :is(button,uni-button)')
        wait("!document.querySelector('[role=dialog][aria-label=版本历史]') && document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        assert evaluate("(()=>{const n=document.querySelector('[data-testid=development-toolbar]');return !!n&&!n.textContent.includes('全部页面')&&!n.querySelector('[aria-label=选择引用],[aria-label=添加批注],[aria-label=显示选项]')})()"), 'the expense preview must not offer page tools it cannot use'
        assert evaluate("(()=>{const s=getComputedStyle(document.querySelector('.th-expense-quick [type=button]'));return s.borderTopWidth==='0px'&&s.display==='flex'})()"), 'quick actions must use the designed controls on both clients'
        assert evaluate("document.querySelector('[data-testid=expense-options]').getAttribute('aria-expanded')==='false'")
        command('click','[data-testid=expense-options]')
        wait("document.querySelector('[data-testid=expense-options]').getAttribute('aria-expanded')==='true' && !!document.querySelector('[data-testid=artifact-provenance] [aria-label=上一版本]:not([disabled])')")
        command('click','[data-preview-mode] [aria-label=比较上一版]')
        wait("document.querySelector('[data-testid=content-diff]')?.textContent.includes('仅比较已记录的交付说明')")
        assert evaluate("!document.querySelector('[data-testid=content-diff] [aria-label^=引用]')"), 'delivery summaries must not be offered as original source lines'
        command('click','[data-preview-mode] [aria-label=返回成果]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        command('click','[data-testid=artifact-provenance] [aria-label=上一版本]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='2'")
        if evaluate("document.querySelector('[data-testid=expense-options]').getAttribute('aria-expanded')!=='true'"):command('click','[data-testid=expense-options]')
        command('click','[data-testid=artifact-provenance] [aria-label=下一版]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        assert evaluate("document.querySelectorAll('[data-testid=resource-tabs] [data-resource-tab^=expense-app]').length===1"), 'switching fixed versions must reuse the application tab'
        if evaluate("document.querySelector('[data-testid=expense-options]').getAttribute('aria-expanded')==='true'"):command('click','[data-testid=expense-options]')
        no_overflow();screenshot('expense-recording/'+client+'-expense-home.png')
        command('click','[data-testid=development-toolbar] [aria-label=代码]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
        assert evaluate("document.querySelector('.th-expense-code-file').textContent.includes('v2 的片段')"), 'the code view must identify the recorded version and incomplete source'
        if client=='desktop':assert evaluate("(()=>{const tree=document.querySelector('.th-expense-code-tree').getBoundingClientRect(),pane=document.querySelector('[data-testid=development-scroll]').getBoundingClientRect();return Math.abs(tree.width-180)<1&&Math.abs(tree.left-pane.left)<1&&document.querySelector('[data-testid=development-toolbar]').getBoundingClientRect().height===56})()"), 'the recorded desktop tree begins at the workspace edge and preserves the observed dimensions'
        no_overflow();screenshot('expense-recording/'+client+'-expense-code.png')
        todo='[data-testid=expense-todo-file]'
        command('scrollintoview',todo);command('focus',todo);command('press','Enter')
        wait("document.querySelector('[data-testid=expense-todo-preview]')?.textContent.includes('交付范围与当前状态')")
        assert evaluate("document.querySelector('.th-expense-code-file').textContent.includes('未取得原文件')"), 'the v3 preview must identify reconstructed content'
        assert evaluate("document.querySelectorAll('[data-testid=expense-todo-preview] input[type=checkbox]').length===14"), 'the observed checklist remains structured in the preview'
        assert evaluate("getComputedStyle(document.querySelector('[data-testid=expense-todo-preview] li:has(input[type=checkbox])')).listStyleType==='none'"), 'checklist items must not gain extra list bullets'
        assert evaluate("document.querySelector('[aria-label=\"原文件未取得，不能下载\"]').disabled"), 'the unknown original cannot be downloaded'
        if client=='mobile':assert evaluate("[...document.querySelectorAll('.th-expense-file-actions [type=button]')].every(n=>{const r=n.getBoundingClientRect();return r.width>=44&&r.height>=44})"), 'mobile file actions keep a 44px touch target'
        no_overflow();screenshot('expense-recording/'+client+'-expense-todo-preview.png')
        if client=='desktop':
            command('set','viewport','1392','654');no_overflow();screenshot('expense-recording/desktop-expense-todo-preview-1392.png');command('set','viewport','1416','827')
        command('click','[data-testid=expense-todo-toggle]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('交付范围与当前状态')")
        assert evaluate("document.querySelector('[data-testid=expense-todo-toggle]').getAttribute('aria-label')==='显示预览'"), 'the source toggle exposes the inverse action'
        wait("!!document.querySelector('[data-format=markdown] .shiki .line')")
        assert evaluate("getComputedStyle(document.querySelector('[data-format=markdown] .shiki .line')).whiteSpace==='pre-wrap'"), 'the Markdown source wraps long lines like the recorded viewer'
        assert evaluate("(()=>{const n=document.querySelectorAll('[data-format=markdown] .shiki .line');return n.length>1&&n[1].getBoundingClientRect().top-n[0].getBoundingClientRect().bottom<=2})()"), 'source lines must not gain an extra blank row between entries'
        if client=='desktop':
            command('set','viewport','1392','654');no_overflow();screenshot('expense-recording/desktop-expense-todo-source-1392.png');command('set','viewport','1416','827')
        command('click','[data-testid=expense-code-copy]')
        wait("document.querySelector('[data-testid=expense-code-copy]')?.getAttribute('aria-label')==='已复制'")
        no_overflow();screenshot('expense-recording/'+client+'-expense-todo-source.png')
        command('click','[data-testid=development-toolbar] :is(button,uni-button)[aria-label=预览]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        command('click','[data-testid=development-toolbar] [aria-label=代码]')
        wait("document.querySelector('[data-testid=expense-todo-toggle]')?.getAttribute('aria-label')==='显示预览' && document.querySelector('[data-testid=tool-output]')?.textContent.includes('交付范围与当前状态')")
        if client=='mobile':
            command('click','[data-testid=expense-options-close]')
            wait("!document.querySelector('.mobile-preview')")
        else:
            command('click','[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close')
            wait("(()=>{const n=document.querySelector('[data-testid=expense-todo-toggle]'),p=n?.closest('aside');return !n||!!p&&p.getAttribute('aria-hidden')==='true'&&p.hasAttribute('inert')&&p.getBoundingClientRect().width===0})()")
        command('scrollintoview',card);command('click',card)
        wait("document.querySelector('[data-testid=expense-todo-toggle]')?.getAttribute('aria-label')==='显示预览' && document.querySelector('[data-testid=tool-output]')?.textContent.includes('交付范围与当前状态')")
        command('click','[data-testid=expense-todo-toggle]')
        wait("!!document.querySelector('[data-testid=expense-todo-preview]')")
        command('click','[data-testid=expense-policy-file]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
        command('click','[data-testid=development-toolbar] :is(button,uni-button)[aria-label=预览]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        command('click','[data-testid=expense-start]')
        command('click','[data-testid=expense-sample]')
        wait("!!document.querySelector('[data-testid=expense-amount]')")
        assert evaluate("document.querySelector('.th-expense-receipt').textContent.includes('虚构示例')")
        command('fill','[data-testid=expense-amount]','300.00')
        assert evaluate("document.querySelector('.th-expense-receipt').textContent.includes('¥268.00')"), 'the fictional receipt stays independent of form edits'
        command('click','.th-expense-check input')
        command('scrollintoview','[data-testid=expense-submit]')
        wait("(()=>{const n=document.querySelector('[data-testid=expense-submit]'),r=n.getBoundingClientRect();return r.width>0&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click','[data-testid=expense-submit]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseStatus==='pending-first'")
        command('scrollintoview','[data-testid=expense-approve]')
        command('click','[data-testid=expense-approve]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseStatus==='pending-second'")
        command('reload')
        wait('!!document.querySelector('+json.dumps(card)+')')
        command('scrollintoview',card);command('click',card)
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseStatus==='pending-second'")
        command('scrollintoview','[data-testid=expense-approve]')
        command('click','[data-testid=expense-approve]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseStatus==='approved'")
        assert evaluate("document.querySelector('[data-testid=expense-preview]').textContent.includes('两级审批已完成')")
        no_overflow();screenshot('expense-recording/'+client+'-expense-approved.png')
        check(client+' expense preview preserves fictional receipt, edited fields and two approval stages across reload')


def verify_expense_components(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    verify_immediate_choice(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
    verify_recorded_child(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)


def verify_ordered_examples(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    for client in clients:
        command('set','viewport',*(['1416','827'] if client=='desktop' else ['390','844']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        def example(name):
            target='[data-testid=assistant-example-demo-'+name+']'
            if client=='desktop':command('click','details:has('+target+') > summary')
            else:command('click','.mobile-examples-toggle')
            command('scrollintoview',target);command('click',target)
            wait("!!document.querySelector('[data-primary-editor=true]')?.dataset.editorSource")
            command('focus','[data-primary-editor=true]');command('press','Enter')
            wait(f"{STORE}.tasks[0].manusScenario==="+json.dumps(name))
            return evaluate(f'{STORE}.tasks[0].id')
        task_id=example('decision')
        turn='[data-turn-id="'+task_id+'"]'
        card=turn+' [data-testid=question-card]'
        wait('!!document.querySelector('+json.dumps(card)+')')
        first=evaluate('document.querySelector('+json.dumps(card)+').dataset.questionId')
        job_id=None
        for index in (0,1):
            if index:
                wait('document.querySelector('+json.dumps(card)+')?.dataset.questionId!=='+json.dumps(first)+' && !!document.querySelector('+json.dumps(card)+')')
                wait("document.querySelector('[data-testid=child-detail]')?.dataset.childStatus==='succeeded'")
                assert evaluate("document.querySelector('[data-testid=child-detail]').dataset.childId") == job_id, 'the open child reader follows its own status update'
                command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
                wait("!document.querySelector('[data-testid=child-detail]')")
                evaluate("""(()=>{const data="""+STORE+""",task=data.tasks.find(item=>item.id==="""+json.dumps(task_id)+""");
                const excerpt='本地材料内容';task.attachments=[...(task.attachments??[]),{id:'summary-reference',name:'摘要材料.md',type:'text/markdown',size:new TextEncoder().encode(excerpt).length,excerpt,reconstructedText:true}];
                task.contentStream.items.find(item=>item.type==='job-summary').content+=' 查看[本地材料](attachment:summary-reference)。';
                localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""")
                command('reload')
                wait('!!document.querySelector('+json.dumps(card)+')')
                if client=='mobile':
                    command('set','viewport','320','568')
                    wait('!!document.querySelector("[data-testid=task-header-status]")')
                    assert evaluate('(()=>{const n=document.querySelector("[data-testid=task-header-status]"),d=document.querySelector("[data-testid=persistent-demo-label]"),p=n.closest(".task-heading-copy"),r=n.getBoundingClientRect(),q=d.getBoundingClientRect(),b=p.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2),demoHit=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);return n.textContent==="等待回答"&&n.getAttribute("aria-label")==="等待你的回答"&&r.width>0&&r.left>=b.left&&r.right<=b.right&&q.left>=b.left&&q.right<=b.right&&q.bottom<=r.top+1&&r.top>=0&&r.bottom<=56&&n.contains(hit)&&d.contains(demoHit)})()'), 'the compact header shows the complete waiting status without covering the demo label'
                    option=card+' .th-question-option:first-child'
                    command('scrollintoview',option);command('click',option)
                    submit=card+' .th-workspace-primary'
                    wait('!document.querySelector('+json.dumps(submit)+').disabled')
                    command('scrollintoview',submit)
                    wait('(()=>{const n=document.querySelector('+json.dumps(submit)+'),r=n.getBoundingClientRect();return r.width>0&&r.height>0&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()')
                    no_overflow();screenshot('manus-workspace-20261025/mobile-child-header-320.png')
                    command('set','viewport','390','844')
                # Address the second process by its rendered order, independent of DOM wrappers.
                wait('document.querySelectorAll('+json.dumps(turn+' [data-testid=progress-toggle]')+').length>=2')
                second=evaluate('(()=>{const n=document.querySelectorAll('+json.dumps(turn+' [data-testid=progress-toggle]')+')[1];return n.getAttribute("aria-expanded")})()')
                if second=='false':
                    toggle=turn+' [data-content-id]:has([data-testid=job-card]) [data-testid=progress-toggle]'
                    command('scrollintoview',toggle);command('click',toggle)
                job=turn+' [data-testid=job-card]'
                wait('document.querySelector('+json.dumps(job)+')?.dataset.jobStatus==="succeeded"')
                assert evaluate('document.querySelector('+json.dumps(job)+').dataset.jobId')==job_id, 'child status updates retain their recorded identity'
                assert evaluate('document.querySelector('+json.dumps(turn+' [data-testid=job-summary]')+')?.dataset.jobId')==job_id, 'the child summary remains associated after refresh'
                assert evaluate('document.querySelector('+json.dumps(turn+' [data-testid=job-summary] .th-job-summary-body strong')+')?.textContent==="示例提纲"'), 'both clients render the child summary as Markdown, including after reload'
                summary_resource=turn+' [data-testid=job-summary] .th-inline-resource'
                command('scrollintoview',summary_resource);command('click',summary_resource)
                wait("document.querySelector('[data-testid=attachment-reader-body]')?.textContent.includes('本地材料内容')")
                command('press','Escape');wait("!document.querySelector('[data-testid=attachment-reader-body]')")
                author=turn+' [data-testid=job-summary-author]'
                command('scrollintoview',author);command('focus',author);command('press','Enter')
                wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==="+json.dumps(job_id))
                command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
                wait("!document.querySelector('[data-testid=child-detail]')")
                if client=='mobile':
                    # Closing the child tab restores the attachment that was hidden
                    # by Escape; explicitly close it before interacting with chat.
                    wait("!!document.querySelector('.mobile-preview [data-testid=attachment-reader-body]')")
                    assert evaluate("document.querySelector('.mobile-preview [data-testid=attachment-reader-body]').textContent.includes('本地材料内容')")
                    command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
                    wait("!document.querySelector('.mobile-preview')")
                summary=turn+' [data-testid=job-summary]'
                copy=summary+' [data-testid=job-summary-copy]'
                command('scrollintoview',summary);command('hover',summary)
                wait('(()=>{const n=document.querySelector('+json.dumps(copy)+'),r=n.getBoundingClientRect();return r.width>0&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()')
                command('click',copy)
                wait('document.querySelector('+json.dumps(copy)+')?.getAttribute("aria-label")==="已复制"')
                command('scrollintoview',job+' :is(button,uni-button)');command('click',job+' :is(button,uni-button)')
                wait("document.querySelector('[data-testid=child-detail]')?.textContent.includes('没有调用真实 Agent')")
                assert evaluate("document.querySelector('[data-testid=child-detail]').dataset.childId") == job_id
                if client=='mobile':assert evaluate('getComputedStyle(document.querySelector('+json.dumps(turn+' [data-testid=job-summary] .th-job-author')+')).flexDirection==="row"'), 'the mobile child author and icon share a row'
                no_overflow();screenshot('manus-workspace-20261025/'+client+'-child-task.png')
                command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
                wait("!document.querySelector('[data-testid=child-detail]')")
            option=card+' .th-question-option:first-child'
            if not evaluate('document.querySelector('+json.dumps(option)+')?.getAttribute("aria-pressed")==="true"'):
                command('scrollintoview',option);command('click',option)
            command('scrollintoview',card+' .th-workspace-primary');command('click',card+' .th-workspace-primary')
            if not index:
                job=turn+' [data-testid=job-card]'
                wait('document.querySelector('+json.dumps(job)+')?.dataset.jobStatus==="running"')
                job_id=evaluate('document.querySelector('+json.dumps(job)+').dataset.jobId')
                command('scrollintoview',job+' :is(button,uni-button)');command('focus',job+' :is(button,uni-button)');command('press','Enter')
                wait("document.querySelector('[data-testid=child-detail]')?.dataset.childStatus==='running'")
                assert evaluate("document.querySelector('[data-testid=child-detail]').dataset.childId") == job_id, 'the running child detail opens by keyboard'
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).status==='succeeded'")
        wait('document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')?.getAttribute("data-display-settled")==="true"')
        order=evaluate('(()=>{const root=document.querySelector('+json.dumps(turn)+');return [...root.querySelectorAll("[data-content-id]")].filter(n=>!n.parentElement.closest("[data-content-id]")).map(n=>n.querySelector("[data-testid=turn-activity]")?"activity":n.querySelector("[data-testid=question-answered]")?"question":n.querySelector("[data-testid=thought-process]")?"thought":n.querySelector("[data-testid=content-resource]")?"resource":n.querySelector("[data-testid=ai-answer]")?"answer":"other")})()')
        assert order==['activity','question','activity','question','thought','activity','resource','activity','resource','answer'], 'events must keep their recorded order: '+str(order)
        toggles=turn+' [data-testid=progress-toggle]'
        assert evaluate('document.querySelectorAll('+json.dumps(toggles)+').length===4')
        assert evaluate('document.querySelectorAll('+json.dumps(toggles)+')[2].getAttribute("aria-expanded")==="true"'), 'the resource keeps its preceding process open'
        thought=turn+' [data-testid=thought-process] > summary'
        # A real wheel gesture pauses tail-following; a programmatic scroll alone
        # during process animation can be restored as layout movement.
        wait("!document.querySelector('[data-layout-animating]')")
        command('mouse','move','720' if client=='desktop' else '195','300')
        command('mouse','wheel','-160')
        evaluate('document.querySelector('+json.dumps(thought)+').scrollIntoView({block:"center"})')
        wait('(()=>{const n=document.querySelector('+json.dumps(thought)+'),r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()')
        command('click',thought)
        resource=turn+' [data-content-id$=":resource"] [data-testid=content-resource] .th-inline-resource'
        command('scrollintoview',resource);command('click',resource)
        wait("!!document.querySelector('[data-testid=attachment-reader-body]')")
        command('press','Escape');wait("!document.querySelector('[data-testid=attachment-reader-body]')")
        no_overflow();screenshot('manus-workspace-20261025/'+client+'-ordered-events.png')
        check(client+' two questions, child status and summary, independent processes, thought and resources retain their order after reload')

        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        root=example('website')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(root)}).status==='succeeded'")
        website_turn='[data-turn-id="'+root+'"]'
        assert evaluate('document.querySelector('+json.dumps(website_turn+' [data-testid=message-feature]')+')?.textContent.includes("网站")'), 'the recorded website request keeps its selected feature'
        toggle=website_turn+' [data-testid=progress-toggle]'
        command('scrollintoview',toggle)
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
        assert evaluate('document.querySelector('+json.dumps(website_turn+' [data-testid=trace-card-action]')+')?.textContent.includes("初始化专注清单网页项目")'), 'the project initialization precedes the project card'
        def open_artifact(task_id,release):
            target='[data-turn-id="'+task_id+'"] [data-preview-open]'
            wait('!!document.querySelector('+json.dumps(target)+')')
            command('scrollintoview',target);command('click',target)
            wait('document.querySelector(\'[data-testid=focus-preview]\')?.dataset.focusRelease==='+json.dumps(str(release)))
        def close_artifact():
            command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
            wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        def add(title,using_keyboard=False):
            command('fill','[data-testid=focus-input]',title)
            if using_keyboard:command('press','Enter')
            else:command('click','[data-testid=focus-add]')
            wait('Array.from(document.querySelectorAll("[data-focus-item]")).some(n=>n.textContent.includes('+json.dumps(title)+'))')
        open_artifact(root,1)
        add('第一项');add('第二项',using_keyboard=True)
        command('click','[data-focus-item="1"] input[type=checkbox]')
        assert evaluate('document.querySelector("[data-focus-filter=open]").textContent.trim()==="未完成 1"'), 'the recorded initial version already displays the live count'
        assert evaluate('document.querySelector("[data-focus-filter=all]").textContent.trim()==="全部 2"')
        timer='[data-testid=focus-timer-toggle]'
        command('scrollintoview','[data-testid=focus-timer-task]')
        command('select','[data-testid=focus-timer-task]','2')
        command('click',timer)
        wait('document.querySelector('+json.dumps(timer)+').textContent.includes("暂停")')
        close_artifact()
        command('fill','[data-primary-editor=true]','请把未完成筛选的实时数量改为括号形式，例如“未完成（1）”，其余功能和本地数据保持不变，仅在当前任务中预览，不公开发布。');command('press','Enter')
        wait(f"{STORE}.tasks.some(item=>item.parentTaskId==={json.dumps(root)} && item.status==='succeeded')")
        revision=evaluate(f"{STORE}.tasks.find(item=>item.parentTaskId==={json.dumps(root)}).id")
        open_artifact(revision,2)
        wait('document.querySelector("[data-focus-filter=open]").textContent.trim()==="未完成（1）"')
        assert evaluate('(()=>{const button=document.querySelector("[data-testid=focus-add]"),form=button.closest("form");return getComputedStyle(form).display==="flex"&&button.getBoundingClientRect().height>=44&&getComputedStyle(button).backgroundColor==="rgb(62, 89, 70)"})()'), 'native preview controls retain their shared styling and touch size'
        assert evaluate('document.querySelector('+json.dumps(timer)+').textContent.includes("暂停") && document.querySelector("[data-testid=focus-timer-task]").value==="2"'), 'the running timer and its task association survive version change'
        command('scrollintoview',timer);command('click',timer)
        wait('document.querySelector('+json.dumps(timer)+').textContent.includes("开始")')
        paused=evaluate('document.querySelector("[data-testid=focus-timer]").textContent.trim()')
        add('第三项')
        assert evaluate('document.querySelector("[data-focus-filter=open]").textContent.includes("2")')
        command('click','[data-focus-item="2"] button')
        assert evaluate('document.querySelector("[data-focus-filter=open]").textContent.includes("1")')
        assert evaluate('document.querySelector("[data-testid=focus-timer-task]").value===""'), 'deleting the linked task clears the timer association'
        command('reload')
        open_artifact(revision,2)
        assert evaluate('document.querySelector("[data-focus-filter=open]").textContent.includes("1") && document.querySelectorAll("[data-focus-item]").length===2'), 'local list and count survive reload'
        assert evaluate('document.querySelector("[data-testid=focus-timer]").textContent.trim()==='+json.dumps(paused)), 'paused timer survives refresh'
        no_overflow();screenshot('manus-workspace-20261025/'+client+'-focus-revision.png')
        close_artifact()
        check(client+' focus list accepts tasks and completion; follow-up creates a version with a persistent live count')


def verify_recovered_tool_history(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['390','844']))
        reset_desktop(desktop,click,wait)
        evaluate("""(()=>{const data=JSON.parse(localStorage.getItem('team-harness.demo.v1'));
        const task=data.tasks.find(item=>item.id==='task-demo');
        task.status='succeeded';task.answer='本地演示：处理失败后继续执行。';task.answerDeliveryKind='result';
        delete task.contentStream;delete task.question;delete task.pausedAt;
        task.workTrace={schema:1,groups:[{id:'recover-group',title:'执行记录',items:[
        {id:'recover-failed',type:'tool',tool:'terminal',title:'第一次操作失败',status:'failed',output:{kind:'terminal',command:'false',output:'exit 1'}},
        {id:'recover-success',type:'tool',tool:'terminal',title:'调整后完成',status:'succeeded',output:{kind:'terminal',command:'true',output:'exit 0'}}]}]};
        localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""")
        if client=='desktop':desktop('task?id=task-demo');command('reload')
        else:mobile('task','?id=task-demo')
        turn='[data-turn-id=task-demo]'
        wait('document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')?.getAttribute("data-display-settled")==="true"')
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-testid=turn-time-divider]')+')'), 'an unknown seed timestamp is not displayed as a 1970 date'
        progress=turn+' [data-testid=progress-toggle]'
        if evaluate('document.querySelector('+json.dumps(progress)+').getAttribute("aria-expanded")!=="true"'):
            command('scrollintoview',progress);command('click',progress)
        group=turn+' [data-step-group-id=recover-group]'
        batch=group+' [data-testid=step-group-toggle]'
        wait('!!document.querySelector('+json.dumps(batch)+')')
        assert evaluate('document.querySelector('+json.dumps(batch)+').getAttribute("aria-expanded")==="false"'), 'settled tool history starts collapsed'
        assert evaluate('!document.querySelector('+json.dumps(group+' [data-step-item-id=recover-failed]')+')'), 'the old failed action is not presented as the current action'
        command('scrollintoview',batch);command('click',batch)
        wait('document.querySelector('+json.dumps(group+' [data-step-item-id=recover-failed]')+')?.dataset.toolStatus==="failed"')
        assert evaluate('document.querySelector('+json.dumps(group+' [data-step-item-id=recover-success]')+')?.dataset.toolStatus==="succeeded"'), 'expanding history preserves both outcomes'
        no_overflow();screenshot('manus-authority-20261030/'+client+'-recovered-tool-history.png')
        check(client+' a recovered failure stays in collapsed history and is inspectable after a successful delivery')


def verify_workspace_interactions(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    from verify_approval import verify_approval
    verify_approval(command,evaluate,wait,desktop,mobile,no_overflow,check)
    verify_ordered_examples(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
    verify_recovered_tool_history(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
    verify_question_between_work(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
    verify_resource_readers(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    click = role_clicker(command)
    for client in ('desktop', 'mobile'):
        command('set', 'viewport', '1440' if client == 'desktop' else '390', '900' if client == 'desktop' else '844')
        reset_desktop(desktop, click, wait)
        if client == 'mobile':
            mobile()
        with TemporaryDirectory(prefix='th-manus-material-') as temporary:
            material=Path(temporary)/'任务材料.md'
            material.write_text(('# 输入材料\n\n## 阅读边界\n\n请保留本轮结论与关键验证。\n\n'*80)[:3900])
            command('upload', 'input[type=file]', str(material))
        command('fill', '[data-primary-editor=true]', '生成需求文档，请先确认，多选呈现方式')
        command('press', 'Enter')
        wait("!!document.querySelector('[data-testid=question-card]')")
        task_id = evaluate(f'{STORE}.tasks[0].id')
        original_time = evaluate(f'{STORE}.tasks[0].started')
        turn = '[data-turn-id="' + task_id + '"]'
        card = turn + ' [data-testid=question-card]'
        assert evaluate('document.querySelector(' + json.dumps(turn) + ').dataset.state===\'paused\'')
        assert evaluate(f'{STORE}.tasks[0].artifactId===undefined')
        command('reload')
        wait('!!document.querySelector(' + json.dumps(card) + ')')
        command('click', card + ' .th-question-option:nth-child(1)')
        command('click', card + ' .th-question-option:nth-child(2)')
        assert evaluate('document.querySelectorAll(' + json.dumps(card + ' [aria-pressed=true]') + ').length===2')
        command('click', card + ' .th-question-supplement > summary')
        command('fill', card + ' textarea', '请保留验证结论')
        assert evaluate('!!document.querySelector(' + json.dumps(card + ' textarea[aria-label]') + ')')
        if client == 'mobile':
            assert evaluate('getComputedStyle(document.querySelector(' + json.dumps(card + ' textarea') + ')).fontSize===\'16px\'')
        command('reload')
        wait('document.querySelectorAll(' + json.dumps(card + ' [aria-pressed=true]') + ').length===2')
        assert evaluate('document.querySelector(' + json.dumps(card + ' textarea') + ').value') == '请保留验证结论'
        assert evaluate("document.querySelector('[data-primary-editor=true]').textContent") == '请保留验证结论'
        no_overflow()
        screenshot('manus-workspace-20261025/' + client + '-question.png')
        # A controlled connection failure exercises the real submit/error path.
        evaluate("(()=>{const data=" + STORE + ";data.machines.find(machine=>machine.id===data.tasks[0].machineId).connected=false;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('click', card + ' .th-workspace-primary')
        wait("document.body.textContent.includes('执行连接已断开，请先重新连接。')")
        assert evaluate(f'{STORE}.tasks[0].question.response===undefined')
        assert evaluate('!!document.querySelector(' + json.dumps(card) + ')')
        assert evaluate("!document.body.textContent.includes('这个问题已结束，请回到当前对话继续。')")
        evaluate("(()=>{const data=" + STORE + ";data.machines.find(machine=>machine.id===data.tasks[0].machineId).connected=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('click', '[data-testid=composer-send]')
        wait('!!document.querySelector(' + json.dumps(turn + ' [data-testid=question-answered]') + ')')
        wait('document.activeElement===document.querySelector(' + json.dumps(turn + ' [data-testid=question-answered]') + ')')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        wait('document.querySelector(' + json.dumps(turn + ' [data-testid=ai-answer]') + ')?.getAttribute(\'data-display-settled\')===\'true\'')
        assert evaluate('(()=>{const turn=document.querySelector('+json.dumps(turn)+'),question=turn.querySelector("[data-testid=question-answered]"),activity=turn.querySelector("[data-testid=turn-activity]");return !!question&&!!activity&&!!(question.compareDocumentPosition(activity)&Node.DOCUMENT_POSITION_FOLLOWING)})()'), 'a question answered before work remains before the resulting process'
        assert evaluate(f'{STORE}.tasks[0].started') == original_time
        assert evaluate(f'{STORE}.tasks[0].question.response.selected.length===2')
        assert evaluate(f'{STORE}.artifacts.filter(item=>item.taskId==={json.dumps(task_id)}).length===1')
        assert evaluate(f'({STORE}.queuedTurns??[]).length===0')
        check(client + ' persisted multiple-choice question resumes once and preserves original message order')
        command('fill', '[data-primary-editor=true]', '保留的续聊草稿')
        command('scrollintoview', turn + ' [data-testid=progress-toggle]')
        command('focus', turn + ' [data-testid=progress-toggle]')
        command('press', 'Enter')
        command('click', turn + ' [data-step-group-id]:first-child [data-testid=step-group-toggle]')
        tool = turn + ' [data-step-group-id]:first-child [data-step-item-id][data-tool-status]'
        wait("document.getAnimations().every(animation=>animation.effect?.getTiming().iterations===Infinity||animation.playState!=='running')")
        command('click', tool)
        wait("!!document.querySelector('[data-testid=tool-detail]')")
        assert evaluate("document.querySelectorAll('[data-testid=tool-detail] [data-context-file-open]').length===1")
        assert evaluate("document.querySelectorAll('[data-testid=tool-detail] [data-resource-artifact]').length===0")
        screenshot('manus-workspace-20261025/' + client + '-tool.png')
        command('click', '[data-testid=tool-detail] [data-context-file-open]')
        wait("!!document.querySelector('[data-testid=attachment-reader-body]')")
        assert evaluate("!!document.querySelector('[data-testid=workspace-attachment]')"), 'tool files use the workspace reader'
        assert evaluate("document.querySelector('[data-testid=attachment-reader-body]').textContent.length>0")
        assert evaluate("(()=>{let node=document.querySelector('[data-testid=attachment-reader-body]');while(node){const style=getComputedStyle(node);if(node.scrollHeight>node.clientHeight&&['auto','scroll'].includes(style.overflowY)){node.scrollTop=node.scrollHeight;return node.scrollTop>0}node=node.parentElement}return false})()"), 'the actual workspace reader scrolls through the long file'
        assert evaluate("(()=>{const close=document.querySelector('aside[data-open=true] header [aria-label=关闭],.mobile-preview .preview-head [aria-label=关闭]').getBoundingClientRect();return close.top>=0&&close.bottom<=innerHeight})()")
        screenshot('manus-refinement-20261025/'+client+'-material-scrolled.png')
        command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=attachment-reader-body]')")
        wait("!!document.querySelector('[data-testid=tool-detail]')")
        wait("document.activeElement?.matches('[data-testid=resource-tabs] [role=tab][aria-selected=true]')")
        artifact_id = evaluate(f'{STORE}.tasks[0].artifactId')
        click('关联内容')
        if client == 'desktop':
            command('click', '[data-related-option="context:files"]')
        else:
            click('文件')
        wait("!!document.querySelector('[data-testid=conversation-file-library] [data-resource-artifact]')")
        command('click', '[data-testid=conversation-file-library] [data-resource-artifact]')
        wait("!document.querySelector('[data-testid=tool-detail]')")
        wait("!!document.querySelector('aside[data-open=true],.mobile-preview')")
        if client == 'desktop':
            command('click', 'aside[data-open=true] header [aria-label=关闭]')
        else:
            command('click', '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        # Re-enter the shared session library through the related-content menu.
        click('关联内容')
        if client == 'desktop':
            command('click', '[data-related-option="context:files"]')
        else:
            click('文件')
        wait("!!document.querySelector('[data-testid=conversation-file-library]')")
        library = '[data-testid=conversation-file-library]'
        assert evaluate('!!document.querySelector(' + json.dumps(library + ' input[aria-label="搜索本次对话的文件"]') + ')')
        command('fill', library + ' input', '不存在的名字')
        if client == 'mobile':
            assert evaluate('getComputedStyle(document.querySelector(' + json.dumps(library + ' input') + ')).outlineStyle===\'none\'')
            assert evaluate('getComputedStyle(document.querySelector(' + json.dumps(library + ' input') + ')).fontSize===\'16px\'')
        wait('document.querySelectorAll(' + json.dumps(library + ' [data-resource-artifact]') + ').length===0')
        assert evaluate('document.querySelector(' + json.dumps(library) + ').textContent.includes(\'没有匹配\')')
        command('focus', library + ' input')
        command('press', 'Control+A')
        command('press', 'Backspace')
        wait('document.querySelectorAll(' + json.dumps(library + ' [data-resource-artifact]') + ').length===1')
        if client == 'mobile':
            # Rotate and split-screen while retaining the file surface and draft.
            for width, height in [(834,1194),(1180,820),(1024,768),(320,568),(390,844)]:
                command('set', 'viewport', str(width), str(height))
                wait("document.querySelector('.mobile-preview').getAttribute('data-docked')===" + ("'true'" if width >= 1024 else "'false'"))
                if width >= 1024:
                    initial_width = evaluate("document.querySelector('.mobile-preview').getBoundingClientRect().width")
                    command('focus','.tablet-divider')
                    command('press','ArrowLeft')
                    wait("document.querySelector('.mobile-preview').getBoundingClientRect().width>"+str(initial_width))
                    click('展开阅读')
                    wait("document.querySelector('.mobile-preview').getBoundingClientRect().width>window.innerWidth-5")
                    click('恢复分栏')
                    wait("!!document.querySelector('.tablet-divider')")
                no_overflow()
                assert evaluate("document.querySelector('.mobile-preview').getAttribute('role')===" + ("'region'" if width >= 1024 else "'dialog'"))
                assert evaluate("!!document.querySelector('[data-primary-editor=true]').closest('[inert]')") == (width < 1024)
                assert evaluate("Array.from(document.querySelectorAll('.mobile-preview .th-resource-action')).every(node=>node.getBoundingClientRect().width>=44&&node.getBoundingClientRect().height>=44)")
                assert evaluate('!!document.querySelector(' + json.dumps(library) + ')')
                command('focus', library + ' input')
                assert evaluate("getComputedStyle(document.querySelector('.mobile-preview')).outlineStyle==='none'")
                assert evaluate('getComputedStyle(document.querySelector(' + json.dumps(library + ' .th-resource-search') + ')).outlineOffset===\'-2px\'')
                screenshot('manus-workspace-20261025/mobile-files-' + str(width) + '.png')
        command('click', library + ' [aria-label^="引用到对话"]')
        wait("!document.querySelector('[data-testid=conversation-file-library]')")
        wait("document.activeElement===document.querySelector('[data-primary-editor=true]')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留的续聊草稿'")
        open_composer_context(command,evaluate)
        assert evaluate("!!document.querySelector('[data-testid=composer-context-details]')")
        assert evaluate("document.querySelector('[data-testid=composer-context-details]').textContent.includes('v1')")
        command('press', 'Escape')
        command('fill', '[data-primary-editor=true]', '请根据引用完善这份文档')
        command('press', 'Enter')
        wait(f'{STORE}.tasks[0].id!=={json.dumps(task_id)}')
        assert evaluate(f'{STORE}.tasks[0].references.some(ref=>ref.artifactId==={json.dumps(artifact_id)}&&ref.version===1)')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        check(client + ' tool detail → uploaded reader → result preview → searchable library → fixed reference → continued conversation')
        assert evaluate(f'{STORE}.artifacts.some(item=>item.previousArtifactId==={json.dumps(artifact_id)}&&item.version===2)')
        click('关联内容')
        if client == 'desktop':
            command('click', '[data-related-option="context:files"]')
        else:
            click('文件')
        wait('!!document.querySelector(' + json.dumps(library + ' .th-resource-versions') + ')')
        assert evaluate('document.querySelectorAll(' + json.dumps(library + ' [data-resource-family]') + ').length===1')
        command('fill', library + ' input[type=search]', '需求')
        command('click', library + ' .th-resource-versions > summary')
        screenshot('manus-workspace-20261025/' + client + '-file-versions.png')
        command('click', library + ' [data-resource-artifact="' + artifact_id + '"]')
        wait("!!document.querySelector('aside[data-open=true],.mobile-preview')")
        assert evaluate("document.querySelector('aside[data-open=true] header,.mobile-preview .preview-head').textContent.includes('v1')")
        command('click', 'aside[data-open=true] header [aria-label=关闭]' if client == 'desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        click('关联内容')
        if client == 'desktop':
            command('click', '[data-related-option="context:files"]')
        else:
            click('文件')
        wait('!!document.querySelector(' + json.dumps(library + ' .th-resource-versions[open]') + ')')
        assert evaluate('document.querySelector(' + json.dumps(library + ' input[type=search]') + ').value') == '需求'
        command('click', 'aside[data-open=true] header [aria-label=关闭]' if client == 'desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        check(client + ' file library groups revisions and opens the selected historical version')
        revised_id = evaluate(f'{STORE}.tasks[0].id')
        revised_turn = '[data-turn-id="' + revised_id + '"]'
        command('scrollintoview', revised_turn + ' [data-testid=progress-toggle]')
        command('focus', revised_turn + ' [data-testid=progress-toggle]')
        command('press', 'Enter')
        command('click', revised_turn + ' [data-step-group-id]:first-child [data-testid=step-group-toggle]')
        wait("document.getAnimations().every(animation=>animation.effect?.getTiming().iterations===Infinity||animation.playState!=='running')")
        command('click', revised_turn + ' [data-step-group-id]:first-child [data-step-item-id][data-tool-status]')
        wait('document.querySelector(\'[data-testid=tool-detail]\')?.getAttribute(\'data-tool-id\')?.startsWith(' + json.dumps(revised_id + ':') + ')')
        command('click', 'aside[data-open=true] header [aria-label=关闭]' if client == 'desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        # Sidebar actions target another conversation without navigating away.
        command('fill', '[data-primary-editor=true]', '侧栏操作保留草稿')
        if client == 'mobile':
            click('主导航')
            wait("document.querySelector('.mask.is-modal')?.getAnimations({subtree:true}).every(animation=>animation.playState==='finished')")
        row = '[data-recent-conversation-id="example-project"]'
        if client == 'desktop' and not evaluate('document.querySelector(' + json.dumps(row) + ')?.getClientRects().length>0'):
            click('展开或收起导航')
        wait('!!document.querySelector(' + json.dumps(row) + ')')
        if client == 'desktop':
            command('hover',row)
        actions = row + ' + div button' if client == 'desktop' else '.drawer-history-row:has(' + row + ') .drawer-history-actions [role=button]'
        command('click', actions)
        if client == 'desktop':
            command('find','role','menuitem','click','--name','重命名任务','--exact')
        else:
            click('重命名任务')
        command('fill', '[aria-label=任务标题]' if client == 'mobile' else '[role=dialog] input', '侧栏独立重命名')
        click('保存')
        wait(f'{STORE}.conversations.some(item=>item.title===\'侧栏独立重命名\')')
        assert evaluate(f'{STORE}.tasks[0].id!==\'task-demo\'')
        if client == 'mobile':
            command('press', 'Escape')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='侧栏操作保留草稿'")
        no_overflow()
        screenshot('manus-workspace-20261025/' + client + '-sidebar.png')
        check(client + ' sidebar menu renames its own target and preserves the current conversation draft')

        # Theme and reduced motion retain the same answer/stop controls.
        evaluate("(()=>{const data=" + STORE + ";data.theme='dark';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('set','media','dark','reduced-motion')
        command('reload')
        wait("!!document.querySelector('[data-primary-editor=true]')")
        command('fill','[data-primary-editor=true]','生成需求文档，先确认，自由回答')
        command('press','Enter')
        wait("!!document.querySelector('[data-testid=question-card]')")
        assert evaluate("document.querySelectorAll('[data-testid=question-card] .th-question-option').length===0")
        assert evaluate("document.querySelector('[data-testid=question-card] .th-workspace-primary').matches(':disabled,[disabled=true],[disabled=\"\"],[aria-disabled=true]')")
        command('click','[data-testid=question-card] .th-question-supplement > summary')
        command('fill','[data-testid=question-card] textarea','深色模式下的自由回答')
        wait("!document.querySelector('[data-testid=question-card] .th-workspace-primary').matches(':disabled,[disabled=true],[disabled=\"\"],[aria-disabled=true]')")
        assert evaluate("getComputedStyle(document.querySelector('.th-workspace-primary')).backgroundColor!==getComputedStyle(document.querySelector('.th-workspace-primary')).color")
        no_overflow()
        screenshot('manus-workspace-20261025/' + client + '-question-dark.png')
        command('click','[data-testid=question-card] .th-workspace-primary')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        command('fill','[data-primary-editor=true]','生成需求文档，请先确认')
        command('press','Enter')
        wait("!!document.querySelector('[data-testid=question-card]')")
        assert evaluate("document.querySelector('[data-testid=question-card] .th-question-hint').textContent.includes('选择一项')")
        if client == 'mobile':
            command('set','viewport','320','568')
            command('reload')
            wait("document.querySelector('.th-question-heading')?.getBoundingClientRect().top>=50")
            assert evaluate("document.querySelector('.th-question-heading').getBoundingClientRect().bottom<document.querySelector('[data-testid=task-composer-editor]').getBoundingClientRect().top")
            screenshot('manus-refinement-20261025/mobile-question-short.png')
            command('set','viewport','390','844')
        click('停止')
        wait("!document.querySelector('[data-testid=question-card]')")
        assert evaluate(f"{STORE}.tasks[0].status==='cancelled' && !{STORE}.tasks[0].artifactId")
        no_overflow()
        check(client + ' free-text answer and single-choice stop remain usable in dark theme with reduced motion')
        command('set','media','light')

        # The complete-project fixture contains distinct deliverables and fixed versions.
        if client == 'desktop':
            desktop('task/example-project-32')
        else:
            mobile('task','?id=example-project-32')
        click('关联内容')
        if client == 'desktop':
            command('focus', '[role=menuitem]:has([data-related-option="context:files"])')
            command('press','Enter')
        else:
            click('文件')
        wait("!!document.querySelector('[data-file-batch-open]')")
        command('click','[data-file-batch-open]')
        wait("!!document.querySelector('[data-download-archive]')")
        assert evaluate("document.querySelector('[aria-label=全选文件]').type==='checkbox'")
        command('click','[aria-label=全选文件]')
        wait("!document.querySelector('[data-download-archive]').matches(':disabled,[disabled=true],[aria-disabled=true]')")
        with TemporaryDirectory(prefix='th-manus-delivery-') as temporary:
            destination=Path(temporary)/(client+'-delivery.zip')
            command('scrollintoview','[data-download-archive]')
            command('download','[data-download-archive]',str(destination))
            expected=evaluate("document.querySelectorAll('[data-batch-entry]').length")
            with zipfile.ZipFile(destination) as archive:
                assert len(archive.namelist())==expected
                assert archive.testzip() is None
                assert all(archive.read(name).decode('utf8').startswith('# ') for name in archive.namelist())
        screenshot('manus-refinement-20261025/'+client+'-delivery.png')
        no_overflow()
        check(client+' batch selection uses real checkboxes and downloads a valid UTF-8 ZIP with every selected generated artifact')

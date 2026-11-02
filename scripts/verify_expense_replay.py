"""Drive the recorded expense task from the real composer in both clients."""
import json
from verify_helpers import STORE, reset_both, reset_desktop, role_clicker

BUDGET='完善预算占用与政策校验，覆盖超预算、重复报销等情况，并继续预留会计系统接口。'
TRAVEL='请基于目前的本机演示，增加出差行程信息，并用虚构数据演示从选择或拍摄收据、手动核对金额、日期和商户，到提交和两级审批的流程。保留既有预算规则，不连接真实服务、不发布；如设备不支持相机，请明确提示。'

def verify_expense_replay(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    def check_expense_icon(task):
        selector='[data-turn-id='+json.dumps(task)+'] [data-testid=task-result] .th-mobile-project-icon'
        wait('!!document.querySelector('+json.dumps(selector)+')')
        assert evaluate("(()=>{const n=document.querySelector("+json.dumps(selector)+");return n.getAttribute('aria-hidden')==='true' && n.querySelector('svg[data-icon=listChecks]') && getComputedStyle(n).backgroundColor==='rgb(46, 107, 98)'})()"), 'the recorded expense result has its local decorative project mark'
        assert evaluate("(()=>{const n=document.querySelector("+json.dumps(selector)+").closest('[data-testid=task-result]'),s=getComputedStyle(n),probe=document.createElement('i');probe.style.border='1px solid var(--line-strong)';n.appendChild(probe);const expected=getComputedStyle(probe).borderTopColor;probe.remove();return s.borderTopStyle==='solid' && s.borderTopWidth==='1px' && s.borderTopColor===expected})()"), 'the desktop result card uses the defined theme border'
    for client in clients:
        if clients == ('desktop',): reset_desktop(desktop,click,wait)
        else: reset_both(desktop,mobile,click,wait)
        command('set','viewport','390' if client=='mobile' else '1416','844' if client=='mobile' else '827')
        if client=='mobile': mobile()
        else: desktop()
        click('构建')
        command('click','[data-testid=build-type-mobileApp]')
        wait("!!document.querySelector('[data-testid=build-mobile-panel] [data-testid=mobile-idea-expense]')")
        command('click','[data-testid=mobile-idea-expense]')
        assert evaluate("document.querySelector('[data-primary-editor=true]').textContent.includes('政策合规检查')")
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks.some(t=>t.replay?.turn===0 && t.contentStream.items.some(i=>i.type==='question'&&!i.question.response))")
        root=evaluate(f"{STORE}.tasks.find(t=>t.replay?.turn===0).id")
        assert evaluate(f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).title==='构建移动端报销审批与预算管理应用'")
        card='[data-turn-id="'+root+'"] [data-testid=question-card]'
        wait('!!document.querySelector('+json.dumps(card)+')')
        no_overflow();screenshot('expense-replay/'+client+'-waiting.png')
        if client=='desktop':
            plan=card+' [data-testid=question-preview]'
            command('scrollintoview',plan);command('click',plan)
            wait("!!document.querySelector('[data-testid=question-document] [data-testid=project-code-markdown-preview]')")
        option=card+' .th-question-option:first-child'
        command('scrollintoview',option);command('click',option)
        wait(f"{STORE}.tasks.some(t=>t.parentTaskId==={json.dumps(root)} && t.replay?.turn===1)")
        build=evaluate(f"{STORE}.tasks.find(t=>t.parentTaskId==={json.dumps(root)} && t.replay?.turn===1).id")
        wait('!!document.querySelector('+json.dumps('[data-turn-id="'+build+'"]')+')')
        if client=='desktop':
            wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(build)}).contentStream.items.some(i=>i.id==={json.dumps(build+':1:build-intro')} && i.type==='chat')")
            wait('document.querySelector('+json.dumps('[data-turn-id="'+build+'"]')+')?.textContent.includes("好的，我会先完成可体验的移动端核心流程")')
            bubble='[data-turn-id="'+build+'"] [data-testid=user-bubble]'
            wait('(()=>{const b=document.querySelector('+json.dumps(bubble)+'),s=document.querySelector("[data-chat-scroll]");if(!b||!s)return false;const y=b.getBoundingClientRect().top-s.getBoundingClientRect().top;return y>=0&&y<=80})()')
            assert evaluate("document.querySelector('[data-testid=question-document] [data-testid=project-code-markdown-preview]')?.textContent.includes('费阅移动应用：实施方案')"), 'answering preserves the opened plan while the recorded continuation starts'
            screenshot('expense-replay/desktop-answer-with-plan.png')
            command('set','viewport','1024','600')
            wait('(()=>{const n=document.querySelector('+json.dumps('[data-turn-id="'+build+'"]')+'),s=document.querySelector("[data-chat-scroll]");return !!n&&!!s&&Math.abs(parseFloat(getComputedStyle(n).minHeight)-(s.clientHeight-40))<2})()')
            no_overflow()
            command('set','viewport','1416','827')
            check('desktop confirmation keeps the opened plan visible during the recorded continuation')
            evaluate("""(()=>{const snapshot=()=>{const pane=document.querySelector('aside[data-open]'),tabs=[...document.querySelectorAll('[data-testid=resource-tabs] [role=tab]')];return {width:innerWidth,paneOpen:pane?.dataset.open,paneHidden:pane?.getAttribute('aria-hidden'),plan:!!document.querySelector('[data-testid=question-document]'),tabs:tabs.map(t=>({id:t.dataset.resourceTab,selected:t.getAttribute('aria-selected')}))}};window.__closeProbe={before:snapshot(),clicks:[],after:[]};const listener=e=>{const close=e.target.closest?.('.th-resource-tab-close');if(!close)return;window.__closeProbe.clicks.push({trusted:e.isTrusted,active:close.closest('[data-active]')?.dataset.active,tab:close.parentElement?.querySelector('[role=tab]')?.dataset.resourceTab});requestAnimationFrame(()=>{window.__closeProbe.after.push(snapshot());requestAnimationFrame(()=>window.__closeProbe.after.push(snapshot()))})};document.addEventListener('click',listener,{capture:true,once:true})})()""")
            command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
            try:wait("!document.querySelector('[data-testid=question-document]')")
            except AssertionError as error:
                probe=evaluate("({...window.__closeProbe,current:{paneOpen:document.querySelector('aside[data-open]')?.dataset.open,plan:!!document.querySelector('[data-testid=question-document]'),tabs:[...document.querySelectorAll('[data-testid=resource-tabs] [role=tab]')].map(t=>({id:t.dataset.resourceTab,selected:t.getAttribute('aria-selected')}))}})")
                raise AssertionError('Plan close did not finish: '+json.dumps(probe,ensure_ascii=False)) from error
        wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(build)}).contentStream.items.some(i=>i.type==='job'&&i.status==='running')")
        wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(build)}).status==='succeeded'")
        assert evaluate(f"{STORE}.artifacts.some(a=>a.taskId==={json.dumps(build)}&&a.version===1)")
        command('reload');wait('!!document.querySelector('+json.dumps('[data-turn-id="'+build+'"]')+')')
        if client=='desktop':check_expense_icon(build)
        for prompt,turn,status in ((BUDGET,2,'succeeded'),(TRAVEL,3,'failed')):
            command('fill','[data-primary-editor=true]',prompt);command('click','[data-testid=composer-send]')
            wait(f"{STORE}.tasks.some(t=>t.replay?.turn==={turn}&&t.status==={json.dumps(status)})")
            if client=='desktop' and turn==2:check_expense_icon(evaluate(f"{STORE}.tasks.find(t=>t.replay?.turn===2).id"))
        travel=evaluate(f"{STORE}.tasks.find(t=>t.replay?.turn===3).id")
        turn='[data-turn-id="'+travel+'"]'
        retry=turn+' [data-testid=turn-retry]'
        wait('!!document.querySelector('+json.dumps(retry)+')')
        command('scrollintoview',retry);command('click',retry)
        wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(travel)}).attempt===2 && {STORE}.tasks.find(t=>t.id==={json.dumps(travel)}).status==='failed'")
        assert evaluate(f"{STORE}.tasks.find(t=>t.id==={json.dumps(travel)}).attemptHistory?.length===1"), 'retry keeps the first attempt inspectable'
        toggle=turn+' [data-testid=progress-toggle]'
        command('scrollintoview',toggle)
        assert evaluate('document.querySelector('+json.dumps(toggle)+').textContent.includes("9m 58s")'), 'completed duration is the captured source value'
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")!=="true"'):command('click',toggle)
        summary=turn+' [data-step-item-id="'+travel+':2:travel-1"]'
        toggle=summary+' [data-testid=recorded-summary-toggle]'
        command('scrollintoview',toggle);command('click',toggle)
        action=summary+' [data-testid=recorded-action]:is(button,[role=button])'
        command('scrollintoview',action);command('click',action)
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
        no_overflow();screenshot('expense-replay/'+client+'-project-code.png')
        if client=='desktop':
            command('click','[data-testid=tool-detail] .th-project-code-toolbar [aria-label=设置]')
            wait("document.querySelector('[data-testid=project-admin]')?.dataset.pane==='settings' && document.querySelector('[data-resource-tab][aria-selected=true] small')?.textContent==='v2'")
            assert evaluate("document.querySelector('[data-testid=project-admin]').textContent.includes('本地模拟')"), 'the recorded tool opens only the matching version local settings'
            screenshot('expense-replay/desktop-tool-settings-v2.png')
            command('click','[data-testid=development-toolbar] [aria-label=数据库]')
            wait("document.querySelector('[data-testid=project-admin]')?.dataset.pane==='database'")
            assert evaluate("document.querySelector('[data-testid=project-admin]').textContent.includes('未连接数据库')"), 'database remains a local simulation'
            screenshot('expense-replay/desktop-tool-database-v2.png')
            command('click','[data-testid=development-toolbar] button[aria-label=代码]')
            wait("!!document.querySelector('[data-testid=development-workspace] [data-testid=project-code-file]')")
            command('scrollintoview',action);command('click',action)
            wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
            check('desktop recorded project opens its matching local settings and database and returns to the tool')
        command('click','[data-testid=tool-detail] .th-project-code-toolbar button:first-child')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='2'")
        command('click','[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]')")
        command('fill','[data-primary-editor=true]','请继续。');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks.some(t=>t.replay?.turn===4&&t.status==='succeeded')")
        recovery=evaluate(f"{STORE}.tasks.find(t=>t.replay?.turn===4).id")
        assert evaluate(f"{STORE}.artifacts.some(a=>a.taskId==={json.dumps(recovery)}&&a.version===3)")
        assert evaluate(f"{STORE}.tasks.find(t=>t.id==={json.dumps(recovery)}).recoveryOf==={json.dumps(travel)}")
        command('reload');wait('!!document.querySelector('+json.dumps('[data-turn-id="'+recovery+'"]')+')')
        if client=='desktop':
            check_expense_icon(recovery)
            survey='[data-turn-id="'+recovery+'"] [data-testid=response-survey]'
            assert evaluate("(()=>{const n=[...document.querySelectorAll('[data-turn-id=\"'+"+json.dumps(recovery)+"+'\"] [data-testid=turn-followups] button')];return n.length===3 && !!n[0].querySelector('svg[data-icon=activity]') && !!n[1].querySelector('svg[data-icon=activity]') && !!n[2].querySelector('svg[data-icon=briefcase]')})()"), 'the recorded slide suggestion has a distinct desktop icon'
            wait('!!document.querySelector('+json.dumps(survey+' [data-survey-score="4"]')+')')
            assert evaluate(f"(()=>{{const s={STORE}.tasks.find(t=>t.id==={json.dumps(recovery)})?.responseSurvey;return s?.attempt===1&&s.status==='offered'&&s.allowCollectInfo===false}})()"), 'the captured recovery survey is offered locally on the recorded attempt'
            assert evaluate('getComputedStyle(document.querySelector('+json.dumps(survey)+')).justifyContent==="flex-start"'), 'the desktop survey follows the recorded left-aligned layout'
            assert evaluate('(()=>{const n=document.querySelector('+json.dumps(survey)+'),stars=[...n.querySelectorAll("[data-survey-score]")];return n.firstElementChild.textContent==="这个结果怎么样？"&&stars.length===5&&stars.every(b=>Math.abs(b.getBoundingClientRect().width-20)<1&&getComputedStyle(b).fontSize==="17px")})()'), 'the offered survey uses the observed label and compact star spacing'
            command('scrollintoview',survey);screenshot('expense-replay/desktop-recovery-survey.png')
            command('focus',survey+' [data-survey-score="4"]');command('press','Enter')
            wait('!!document.querySelector('+json.dumps(survey+' textarea')+')')
            assert evaluate('document.querySelector('+json.dumps(survey)+').textContent.includes("仅保存在本地演示")'), 'the feedback form identifies its local-only behavior'
            command('find','role','button','click','--name','跳过说明','--exact')
            wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(recovery)})?.responseSurvey?.status==='skipped'")
            command('reload');wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(recovery)})?.responseSurvey?.status==='skipped'")
            assert evaluate('!document.querySelector('+json.dumps(survey)+')'), 'a dismissed local survey remains dismissed after reload'
            check('desktop recovery offers and locally dismisses the attempt-bound survey')
        no_overflow();screenshot('expense-replay/'+client+'-recovered.png')
        if client == 'desktop':
            assert evaluate(f"(()=>{{const d={STORE},t=d.tasks.find(x=>x.id==={json.dumps(travel)}),r=d.tasks.find(x=>x.id==={json.dumps(recovery)}),old=t?.attemptHistory?.[0];return t?.attempt===2&&t.status==='failed'&&old?.attempt===1&&old.status==='failed'&&old.contentStream?.items.some(x=>x.id==={json.dumps(travel+':1:travel-1')})&&r?.recoveryOf===t.id&&[1,2,3].every(v=>d.artifacts.some(a=>a.version===v&&d.tasks.some(task=>task.id===a.taskId&&task.replay?.turn===(v===1?1:v===2?2:4))))}})()"), 'reload preserves both failed attempts, recovery identity and all three result versions'
            versions=evaluate(f"(()=>{{const d={STORE},t=d.tasks.find(x=>x.id==={json.dumps(recovery)}),v3=d.artifacts.find(a=>a.id===t.artifactId),v2=d.artifacts.find(a=>a.id===v3?.previousArtifactId),v1=d.artifacts.find(a=>a.id===v2?.previousArtifactId);return [v1,v2,v3].every((a,i)=>a?.version===i+1&&a.development?.expenseRelease===i+1)?[v1.id,v2.id,v3.id]:null}})()")
            assert versions, 'the three recorded versions belong to the same artifact chain'
            trigger='[data-turn-id="'+recovery+'"] [data-preview-open='+json.dumps(versions[2])+']'
            command('scrollintoview',trigger);command('click',trigger)
            wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
            storage_key='team-harness.expense-demo.v1'
            evaluate("(()=>{const k="+json.dumps(storage_key)+",d=JSON.parse(localStorage.getItem(k)||'{}');d["+json.dumps('version-history:'+versions[0])+"]={schema:1,page:'settings',status:'draft',receipt:false,merchant:'',date:'',amount:'',reviewed:false,confirmedRisk:false,completed:[]};localStorage.setItem(k,JSON.stringify(d))})()")
            saved_preview_data=evaluate('localStorage.getItem('+json.dumps(storage_key)+')')
            for version in (1,2,3):
                history='[data-testid=development-toolbar] [aria-label=版本历史]'
                command('focus',history);command('press','Enter')
                dialog='[role=dialog][aria-label=版本历史]'
                target=dialog+' [data-version-id='+json.dumps(versions[version-1])+']'
                wait('!!document.querySelector('+json.dumps(target)+')')
                command('focus',target);command('press','Enter')
                wait('document.querySelector('+json.dumps(target)+')?.getAttribute("aria-pressed")==="true"')
                thumb=dialog+' [data-testid=version-expense-thumbnail]'
                assert evaluate("(()=>{const t=document.querySelector("+json.dumps(thumb)+"),p=t?.querySelector('[data-expense-release]');return t?.dataset.artifactId==="+json.dumps(versions[version-1])+"&&t.getAttribute('aria-hidden')==='true'&&t.hasAttribute('inert')&&p?.dataset.expenseRelease==="+json.dumps(str(version))+"&&p.textContent.includes('你好，欢迎回来。')&&!!p.querySelector('[data-testid=expense-start]')==="+('true' if version==3 else 'false')+"&&[...p.querySelectorAll('button,input')].every(x=>x.disabled)})()"), 'the inert thumbnail shows the selected version without reading stored preview state'
                assert evaluate('localStorage.getItem('+json.dumps(storage_key)+')')==saved_preview_data, 'viewing version thumbnails does not change expense data'
                if version in (1,3): screenshot('expense-replay/desktop-version-history-'+str(version)+'.png')
                command('click',dialog+' [aria-label=所选版本详情] > button')
                wait("!document.querySelector('[role=dialog][aria-label=版本历史]') && document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==="+json.dumps(str(version)))
                assert evaluate("(()=>{const tab=document.querySelector('[data-resource-tab][aria-selected=true]'),scroll=document.querySelector('[data-testid=development-scroll]');return tab?.querySelector('small')?.textContent==="+json.dumps('v'+str(version))+" && !!scroll?.getAttribute('data-resource-scroll')?.startsWith("+json.dumps(versions[version-1]+':')+")})()"), 'the visible version and selected artifact identity agree'
                screenshot('expense-replay/desktop-version-'+str(version)+'.png')
            command('click','[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close')
            wait("!document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]')")
            check('desktop recorded conversation reopens all three artifact versions with matching identity')
            recovered_turn='[data-turn-id="'+recovery+'"]';progress=recovered_turn+' [data-testid=progress-toggle]'
            command('scrollintoview',progress)
            if evaluate('document.querySelector('+json.dumps(progress)+').getAttribute("aria-expanded")!=="true"'):command('click',progress)
            recorded=recovered_turn+' [data-step-item-id="'+recovery+':1:recovery-1"] [data-testid=recorded-summary-toggle]'
            command('scrollintoview',recorded)
            if evaluate('document.querySelector('+json.dumps(recorded)+').getAttribute("aria-expanded")!=="true"'):command('click',recorded)
            assert evaluate('(()=>{const s=document.querySelector('+json.dumps(recorded)+').parentElement,n=[...s.querySelectorAll("[data-testid=recorded-action]")].find(x=>x.textContent.includes("运行检查"));return !!n&&n.tagName==="DIV"&&!n.hasAttribute("tabindex")&&n.textContent.includes("命令片段")&&n.title.includes("未采集完整工具输出")})()'), 'an incomplete command remains a noninteractive recorded fragment'
            check('desktop recovery shows the observed command fragment without fabricating a terminal result')
            command('scrollintoview',turn+' [data-testid=progress-toggle]')
            toggle=turn+' [data-testid=progress-toggle]'
            if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")!=="true"'):command('click',toggle)
            summary=turn+' [data-step-item-id="'+travel+':2:travel-1"]'
            toggle=summary+' [data-testid=recorded-summary-toggle]'
            command('scrollintoview',toggle);command('click',toggle)
            action=summary+' [data-testid=recorded-action]:is(button,[role=button])'
            command('scrollintoview',action);command('click',action)
            wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
            screenshot('expense-replay/'+client+'-history-after-reload.png')
            check(client+' reload retains attempt and version identities and reopens historical tool content')
        check(client+' expense replay: composer, confirmation, running events, v2 project code, failure, retry, recovery and reload')
        if client=='desktop':
            reset_desktop(desktop,click,wait);desktop()
            click('构建');command('click','[data-testid=build-type-mobileApp]')
            wait("!!document.querySelector('[data-testid=build-mobile-panel] [data-testid=mobile-idea-expense]')")
            command('click','[data-testid=mobile-idea-expense]');command('click','[data-testid=composer-send]')
            wait(f"{STORE}.tasks.some(t=>t.replay?.turn===0 && t.contentStream.items.some(i=>i.type==='question'&&!i.question.response))")
            other=evaluate(f"{STORE}.tasks.find(t=>t.replay?.turn===0).id")
            other_card='[data-turn-id="'+other+'"] [data-testid=question-card]'
            option=other_card+' .th-question-option:nth-child(2)'
            command('scrollintoview',option);command('click',option)
            wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(other)}).contentStream.items.find(i=>i.type==='question').question.response?.selected?.[0]==='provide'")
            assert evaluate(f"(()=>{{const d={STORE},t=d.tasks.find(x=>x.id==={json.dumps(other)}),q=t.contentStream.items.find(x=>x.type==='question').question;return !d.tasks.some(x=>x.parentTaskId===t.id) && !t.artifactId && !q.replyInNextTurn}})()"), 'the unrecorded answer must not create the recorded continuation'
            wait('!!document.querySelector('+json.dumps('[data-turn-id="'+other+'"] [data-testid=question-answered]')+')')
            screenshot('expense-replay/desktop-alternative-choice.png')
            command('fill','[data-primary-editor=true]','按方案继续，先预留会计系统接入');command('click','[data-testid=composer-send]')
            wait(f"{STORE}.tasks.some(t=>t.parentTaskId==={json.dumps(other)})")
            assert evaluate(f"(()=>{{const d={STORE},t=d.tasks.find(x=>x.parentTaskId==={json.dumps(other)});return !!t && !t.replay && !d.artifacts.some(a=>a.taskId===t.id&&a.development?.expenseRelease)}})()"), 'a later matching prompt cannot convert the unrecorded choice into recorded work'
            no_overflow();check('desktop alternate answer remains visible and cannot enter the recorded continuation')

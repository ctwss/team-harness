"""Drive the recorded expense task from the real composer in both clients."""
import json
from verify_helpers import STORE, reset_both, role_clicker

BUDGET='完善预算占用与政策校验，覆盖超预算、重复报销等情况，并继续预留会计系统接口。'
TRAVEL='请基于目前的本机演示，增加出差行程信息，并用虚构数据演示从选择或拍摄收据、手动核对金额、日期和商户，到提交和两级审批的流程。保留既有预算规则，不连接真实服务、不发布；如设备不支持相机，请明确提示。'

def verify_expense_replay(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        reset_both(desktop,mobile,click,wait)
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
        option=card+' .th-question-option:first-child'
        command('scrollintoview',option);command('click',option)
        wait(f"{STORE}.tasks.some(t=>t.parentTaskId==={json.dumps(root)} && t.replay?.turn===1)")
        build=evaluate(f"{STORE}.tasks.find(t=>t.parentTaskId==={json.dumps(root)} && t.replay?.turn===1).id")
        wait('!!document.querySelector('+json.dumps('[data-turn-id="'+build+'"]')+')')
        wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(build)}).contentStream.items.some(i=>i.type==='job'&&i.status==='running')")
        wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(build)}).status==='succeeded'")
        assert evaluate(f"{STORE}.artifacts.some(a=>a.taskId==={json.dumps(build)}&&a.version===1)")
        command('reload');wait('!!document.querySelector('+json.dumps('[data-turn-id="'+build+'"]')+')')
        for prompt,turn,status in ((BUDGET,2,'succeeded'),(TRAVEL,3,'failed')):
            command('fill','[data-primary-editor=true]',prompt);command('click','[data-testid=composer-send]')
            wait(f"{STORE}.tasks.some(t=>t.replay?.turn==={turn}&&t.status==={json.dumps(status)})")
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
        no_overflow();screenshot('expense-replay/'+client+'-recovered.png')
        check(client+' expense replay: composer, confirmation, running events, v2 project code, failure, retry, recovery and reload')

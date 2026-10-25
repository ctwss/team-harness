"""Capability settings, explicit conversation use and recovery through compiled clients."""
from verify_helpers import composer_tool
from verify_helpers import STORE, reset_desktop, role_clicker
from pathlib import Path
import json


def verify_connectors(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    scope='[data-capabilities]'
    for client in clients:
        reset_desktop(desktop,click,wait)
        command('set','viewport',*('1440','900') if client=='desktop' else ('390','844'))
        if client=='desktop':desktop('customize?section=connectors')
        else:mobile('customize','?section=connectors')
        wait("!!document.querySelector('[data-capabilities]')")
        assert evaluate("[...document.querySelectorAll('[data-settings-dialog] nav [aria-current=page], [data-capabilities] [aria-current=page]')].map(n=>n.textContent.trim()).join('|')==='应用与工具'")
        assert evaluate("document.querySelector('[data-capabilities]').textContent.includes('连接你的第一个应用')")
        def close():
            command('click', '[role=dialog][aria-label=设置] button[aria-label=关闭]' if client=='desktop' else '[data-settings-dialog] [aria-label=关闭]')
            wait("!document.querySelector('[data-settings-dialog]')")
        def picker():
            if not evaluate("!!document.querySelector('[role=menu],.ms-sheet[aria-label=选择连接器]')"):
                composer_tool(command,evaluate,wait,'选择连接器')
            wait("!!document.querySelector('[role=menu],.ms-sheet[aria-label=选择连接器]')")
            assert evaluate("!document.querySelector('[role=dialog][aria-label=本轮设置]')"), 'connector selection has its own popover'
        def directory():
            if evaluate("!!document.querySelector('[data-settings-dialog]')"):
                click('应用与工具');return
            if client=='desktop':click('设置');click('应用与工具')
            else:picker();command('find','role','button','click','--name','添加与管理','--exact')
            wait("!!document.querySelector('[data-capabilities]')")
            click('应用与工具')
        def select_app(key):
            command('click',scope+' [data-capability-object="'+key+'"]')
            wait("!!document.querySelector('[data-capabilities] h2,[data-capabilities] [role=heading][aria-level=\"2\"]')")
        def home():
            if evaluate("!!document.querySelector('[data-settings-dialog]')"):close()
            if client=='desktop':click('新对话')
            else:
                click('主导航');wait("document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')");click('新对话')
            wait("!!document.querySelector('[data-testid=task-composer-editor] [data-primary-editor=true]')")
        def simulate_app_failure():
            close()
            if client=='desktop':click('设置');click('演示数据')
            else:
                click('主导航');wait("document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')");command('click','.account-menu');wait("location.hash.includes('/pages/settings/index') && !!document.querySelector('.settings-content') && !document.querySelector('.mask.is-open')");click('演示数据')
            click('GitHub · 模拟连接失败')
            wait(STORE+".appConnections[0].status==='error'")
            if client=='desktop':command('click','[role=dialog][aria-label=设置] button[aria-label=关闭]')
            else:
                close();click('主导航');wait("document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')");click('新对话')
            wait("!!document.querySelector('[data-testid=task-composer-editor] [data-primary-editor=true]')")
        home();command('fill','[data-primary-editor=true]','请使用 GitHub 汇总最近议题')
        wait("!!document.querySelector('[data-capability-suggestion]')")
        click('了解并连接')
        wait("!!document.querySelector('[data-capabilities]') && document.querySelector('[data-capabilities]').textContent.includes('GitHub')")
        assert evaluate(STORE+'.appConnections.length===0')
        click('返回能力列表')
        assert evaluate("!!document.querySelector('[data-connector-initial-empty]') && !document.querySelector('[data-capabilities] input[aria-label=搜索连接器]')"), 'initial empty state has no empty search field'
        click('发现应用')
        search=scope+' input[aria-label=搜索连接器]'
        wait("document.querySelectorAll('[data-capabilities] [data-service]').length===3")
        command('fill',search,'项目议题');wait("document.querySelectorAll('[data-capabilities] [data-service]').length===1")
        command('fill',search,'没有这个服务');wait("document.querySelector('[data-capabilities]').textContent.includes('没有匹配的连接器')")
        click('清空搜索');wait("document.querySelectorAll('[data-capabilities] [data-service]').length===3")
        # Force real overflow so restoration is exercised even when the normal catalog fits.
        command('set','viewport',*('1440','500') if client=='desktop' else ('390','568'))
        if client=='desktop':
            assert evaluate("(()=>{const d=document.querySelector('[role=dialog][aria-label=设置]'),s=d.querySelector('[data-capability-scroll]');let n=document.querySelector('[data-capabilities]'),ports=0;while(n&&n!==d){if(/auto|scroll/.test(getComputedStyle(n).overflowY))ports++;n=n.parentElement}return ports===1&&Math.abs(s.getBoundingClientRect().right-d.getBoundingClientRect().right)<=2&&!d.querySelector('[data-capabilities] nav')})()"), 'one scroll pane at the settings dialog edge'
        scrollport="document.querySelector('[data-capability-scroll]')" if client=='desktop' else "[...document.querySelectorAll('.settings-scroll .uni-scroll-view')].find(n=>getComputedStyle(n).overflowY==='auto')"
        evaluate("(()=>{const n="+scrollport+";n.scrollTop=Math.min(120,n.scrollHeight-n.clientHeight)})()")
        before_top=evaluate(scrollport+'.scrollTop')
        assert before_top>0, 'the short dialog must exercise real scrolling'
        assert evaluate("[...document.querySelectorAll('[data-settings-dialog] nav [aria-current], [data-capabilities] [role=navigation] button')].every(n=>{const r=n.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})"), 'category navigation stays reachable while content scrolls'
        screenshot('settings-single-modal-20261023/'+client+'-short-catalog.png')
        select_app('email');wait(scrollport+'.scrollTop===0')
        click('返回能力列表');wait('Math.abs('+scrollport+'.scrollTop-'+str(before_top)+')<=1')
        wait("document.activeElement?.getAttribute('data-capability-object')==='email'")
        evaluate(scrollport+'.scrollTop=0')
        command('set','viewport',*('1440','900') if client=='desktop' else ('390','844'))
        for _ in range(6):
            command('press','Tab')
            assert evaluate("document.querySelector('[role=dialog]').contains(document.activeElement)")
        violations=command('a11y','--selector',scope).get('violations')
        assert not violations, 'capability catalog accessibility violations: '+str(violations)
        no_overflow();screenshot('settings-single-modal-20261023/'+client+'-catalog.png')
        command('fill',search,'GitHub');select_app('github')
        click('返回能力列表');wait("document.querySelector('[data-capabilities] input[aria-label=搜索连接器]').value==='GitHub'")
        wait("document.activeElement?.getAttribute('data-capability-object')==='github'")
        select_app('github');click('模拟连接');wait(STORE+'.appConnections.length===1')
        connection=evaluate(STORE+'.appConnections[0].id')
        screenshot('settings-single-modal-20261023/'+client+'-connected-detail.png')
        # Connecting leaves the conversation selection untouched.
        home();command('fill','[data-primary-editor=true]','a'*2000)
        directory();select_app('github');click('在对话中试用')
        wait("!!document.querySelector('[data-capability-use-error]')")
        assert not evaluate("document.querySelector('[data-testid=selected-connectors],.selected-connectors')?.textContent.includes('GitHub')")
        click('协作成员');wait("!document.querySelector('[data-capability-use-error]')")
        close();wait("document.querySelector('[data-primary-editor=true]').dataset.editorSource.length===2000")
        command('fill','[data-primary-editor=true]','保留连接器选择与草稿')
        command('upload','input[type=file]',str(Path(__file__).resolve().parents[1]/'tests/fixtures/chat-brief.txt'))
        wait("!!document.querySelector('[aria-label=\"移除附件 chat-brief.txt\"]')")
        picker()
        if client=='desktop':assert evaluate("document.querySelector('[role=menuitemcheckbox]')?.getAttribute('aria-checked')==='false'")
        else:assert evaluate("document.querySelector('.ms-option')?.getAttribute('aria-pressed')==='false'")
        toggle='[role=menuitemcheckbox]' if client=='desktop' else '.ms-sheet .ms-options .ms-option'
        checked='aria-checked' if client=='desktop' else 'aria-pressed'
        command('click',toggle)
        wait("document.querySelector('"+toggle+"')?.getAttribute('"+checked+"')==='true'")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留连接器选择与草稿'"), 'selection does not mutate the draft or close a multi-select menu'
        command('click',toggle)
        wait("document.querySelector('"+toggle+"')?.getAttribute('"+checked+"')==='false'")
        screenshot('composer-manus-20261024/'+client+'-connector-multi-select.png')
        command('press','Escape');wait("!document.querySelector('[role=menu],.ms-sheet[aria-label=选择连接器]')")
        directory();select_app('github');click('返回对话并启用')
        wait("!document.querySelector('[data-capabilities]') && document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留连接器选择与草稿'")
        assert evaluate("!!document.querySelector('[aria-label=\"移除附件 chat-brief.txt\"]')")
        assert evaluate("(document.querySelector('[data-testid=selected-connectors]')??document.querySelector('.selected-connectors'))?.textContent.includes('GitHub')")
        assert evaluate(STORE+".tasks.every(t=>t.prompt!=='保留连接器选择与草稿')")
        # Manage -> error -> return preserves the existing draft and attachments.
        directory();select_app('github');simulate_app_failure()
        wait("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留连接器选择与草稿'")
        submit='[data-testid=task-composer] button[aria-label^=发送]' if client=='desktop' else '.composer-submit'
        assert evaluate('document.querySelector('+json.dumps(submit)+').matches(":disabled,[disabled=true]")')
        command('focus','[data-primary-editor=true]');command('press','Enter')
        assert evaluate(STORE+".tasks.every(t=>t.prompt!=='保留连接器选择与草稿')")
        directory();select_app('github');click('重新连接');wait(STORE+".appConnections[0].status==='connected'")
        click('返回对话并启用');wait('!document.querySelector('+json.dumps(submit)+').matches(":disabled,[disabled=true]")')
        command('focus','[data-primary-editor=true]');command('press','Enter');wait(STORE+".tasks[0].connectors?.length===1")
        task_id=evaluate(STORE+'.tasks[0].id')
        assert evaluate(STORE+'.tasks[0].connectors[0].id')==connection
        assert evaluate(STORE+'.tasks[0].attachments[0].name')=='chat-brief.txt'
        wait(STORE+".tasks[0].status==='succeeded'")
        directory();select_app('github');click('断开演示连接')
        assert evaluate(STORE+'.appConnections.length===1')
        click('取消');assert evaluate(STORE+'.appConnections.length===1')
        click('断开演示连接');click('确认断开');wait(STORE+'.appConnections.length===0')
        assert evaluate(STORE+'.tasks.find(t=>t.id==='+json.dumps(task_id)+').connectors[0].id')==connection
        # Custom addresses use the same detail flow and persist across reload.
        click('自定义 MCP / API')
        command('find','label','连接器名称','fill','知识工具')
        command('find','label','服务地址','fill','https://tools.example/mcp')
        if client=='desktop':command('select',scope+' select','api')
        else:click('连接方式');click('API')
        assert not command('a11y','--selector',scope).get('violations'), 'custom connector form accessibility violations'
        no_overflow();screenshot('settings-single-modal-20261023/'+client+'-custom-form.png')
        click('模拟连接');wait(STORE+".appConnections.some(c=>c.name==='知识工具'&&c.definitionId==='api')")
        before_count=evaluate(STORE+'.tasks.length')
        click('在对话中试用');wait("!document.querySelector('[data-capabilities]') && document.querySelector('[data-primary-editor=true]').dataset.editorSource.includes('知识工具')")
        assert evaluate(STORE+'.tasks.length')==before_count
        directory()
        # Draft editing is reversible and remains separate from the saved model.
        click('协作成员');command('click',scope+' [data-capability-object=developer]')
        original=evaluate(STORE+".bots.find(b=>b.id==='developer').role")
        command('find','label','成员角色','fill','负责交互打磨的工程师')
        click('应用与工具');click('协作成员');command('click',scope+' [data-capability-object=developer]')
        assert evaluate('Array.from(document.querySelectorAll("[data-capabilities] input")).find(n=>n.maxLength===60).value')=='负责交互打磨的工程师'
        assert evaluate(STORE+".bots.find(b=>b.id==='developer').role")==original
        close();directory();click('协作成员');command('click',scope+' [data-capability-object=developer]')
        assert evaluate('Array.from(document.querySelectorAll("[data-capabilities] input")).find(n=>n.maxLength===60).value')=='负责交互打磨的工程师'
        click('取消编辑');assert evaluate('Array.from(document.querySelectorAll("[data-capabilities] input")).find(n=>n.maxLength===60).value')==original
        assert evaluate(STORE+".bots.find(b=>b.id==='developer').role")==original
        command('find','label','成员角色','fill','交互工程师');click('保存成员配置');wait(STORE+".bots.find(b=>b.id==='developer').role==='交互工程师'")
        command('set','viewport',*('1024','768') if client=='desktop' else ('320','568'))
        if client=='desktop':command('click',scope+' details > summary')
        else:click('执行配置')
        wait("document.querySelector('[data-capabilities]').textContent.includes('默认运行环境')")
        if client=='desktop':command('click',scope+' details > summary')
        else:click('执行配置')
        command('set','viewport',*('1440','900') if client=='desktop' else ('390','844'))
        screenshot('settings-single-modal-20261023/'+client+'-member.png')
        click('运行环境');command('click',scope+' [data-capability-object=workstation]')
        wait("document.querySelector('[data-capabilities]').textContent.includes('开发工作站')")
        assert evaluate("document.querySelector('[data-capabilities]').textContent.includes('可用 Agent')")
        screenshot('settings-single-modal-20261023/'+client+'-environment.png')
        click('返回能力列表');click('添加运行环境')
        assert not command('a11y','--selector',scope).get('violations'), 'environment form accessibility violations'
        command('fill','[data-capabilities] input[aria-label=连接名称]','验收工作目录')
        command('fill','[data-capabilities] input[aria-label=主机地址]','worker.example')
        command('fill','[data-capabilities] input[aria-label=项目工作目录]','relative/path')
        before_machines=evaluate(STORE+'.machines.length')
        click('模拟连接');wait("document.querySelector('[data-capabilities] [role=alert]')?.textContent.includes('绝对工作目录')")
        assert evaluate(STORE+'.machines.length')==before_machines
        command('fill','[data-capabilities] input[aria-label=项目工作目录]','/workspaces/acceptance')
        click('模拟连接');wait("document.querySelector('[data-capabilities]').textContent.includes('验收工作目录') && !!document.querySelector('[data-capabilities] [data-runtime]')")
        click('在此运行');wait("!document.querySelector('[data-capabilities]') && !!document.querySelector('[data-testid=assistant-home],.assistant-starts')")
        composer_tool(command,evaluate,wait,'执行位置');wait("document.querySelector('[role=menu],.ms-sheet[aria-label=执行位置]').textContent.includes('验收工作目录')")
        command('press','Escape');wait("!document.querySelector('[role=menu],.ms-sheet[aria-label=执行位置]')")
        directory();click('运行环境');click('工作空间资源');wait("document.querySelector('[data-capabilities]').textContent.includes('工作空间资源')")
        screenshot('settings-single-modal-20261023/'+client+'-resources.png');click('返回能力列表')
        # Tablet portrait, landscape, split screen and short phones keep close and tabs reachable.
        for width,height in ([(834,1194),(1024,768),(600,900),(390,568),(320,568)] if client=='mobile' else [(1024,768),(768,1024)]):
            command('set','viewport',str(width),str(height));no_overflow()
            assert evaluate("(()=>{const d=document.querySelector('[data-capabilities]'),b=(d.querySelector('[aria-label=关闭]')??d.closest('[role=dialog]').querySelector('[aria-label=关闭]')).getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight&&b.right<=innerWidth})()")
            screenshot('settings-single-modal-20261023/'+client+'-'+str(width)+'x'+str(height)+'.png')
        close();command('reload')
        wait(STORE+".bots.find(b=>b.id==='developer').role==='交互工程师' && "+STORE+".appConnections.some(c=>c.name==='知识工具')")
        check(client+' capability manager: filters/focus, mock install, explicit per-conversation use, draft/attachment retention, failed-send blocking/reconnect, disconnect confirmation/history, MCP/API, member edit/cancel/save, environments/resources, responsive fit and persistence')

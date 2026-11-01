"""Sensitive terminal confirmation is a local event, never an actual command or grant."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_terminal_confirmation(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','终端确认组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        def fixture(readonly=False,folder=True):
            options=[{'id':'allow','label':'允许一次'},{'id':'deny','label':'拒绝'},{'id':'always','label':'本任务内始终允许'}]
            if folder:options.append({'id':'folder','label':'挂载文件夹时始终允许'})
            q={'schema':1,'id':'terminal-question','prompt':'确认模拟命令','multiple':False,'selectSends':True,'options':options,'approval':{'kind':'terminal','device':'本地模拟设备','target':'python demo.py','purpose':'核对示例'},'terminalConfirmation':{'toolEventId':'terminal-tool','folder':'示例目录','folderAttached':folder,'readOnly':readonly}}
            items=[{'id':'terminal-tool','type':'tool','tool':'terminal','title':'运行示例','status':'running','output':{'kind':'terminal','command':'python demo.py','output':''}},{'id':'terminal-question','type':'question','question':q}]
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.question;delete task.workTrace;task.contentStream={schema:1,items:"+json.dumps(items,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload')
            wait("!!document.querySelector('[data-testid=terminal-confirmation]')")
        fixture()
        card='[data-testid=terminal-confirmation]'
        assert evaluate("document.querySelector('[data-terminal-action=terminal-tool]').textContent.includes('python demo.py')")
        assert evaluate("!document.querySelector('[data-step-item-id=terminal-tool]')"),'the waiting card replaces the corresponding tool row'
        command('fill','[data-primary-editor=true]','保留原有草稿')
        command('scrollintoview',card+' [data-terminal-explain]');command('click',card+' [data-terminal-explain]')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource.includes('保留原有草稿') && document.querySelector('[data-primary-editor=true]').dataset.editorSource.includes('请解释以下命令： python demo.py')")
        command('scrollintoview',card+' [data-terminal-menu]');command('click',card+' [data-terminal-menu]')
        assert evaluate("document.querySelector('[role=menu]')?.textContent.includes('示例目录')")
        wait("document.activeElement?.getAttribute('role')==='menuitem'");command('press','End')
        assert evaluate("document.activeElement?.textContent.includes('示例目录')"),'menu keyboard navigation reaches the folder scope'
        command('press','Escape');wait("!document.querySelector('[role=menu]') && document.activeElement?.hasAttribute('data-terminal-menu')")
        command('click',card+' [data-terminal-menu]')
        command('find','role','menuitem','click','--name','模拟本任务内始终允许','--exact')
        wait("!!document.querySelector('[role=dialog][aria-label=\"确认本任务内始终允许？\"]')")
        assert evaluate(f"!{STORE}.tasks.find(task=>task.id==={json.dumps(task_id)}).contentStream.items[1].question.response"),'opening the confirmation does not authorize anything'
        command('press','Escape');wait("!document.querySelector('[role=dialog][aria-label=\"确认本任务内始终允许？\"]')")
        command('click',card+' [data-terminal-menu]');command('find','role','menuitem','click','--name','模拟本任务内始终允许','--exact')
        wait("!!document.querySelector('[data-terminal-confirm]')");command('click','[data-terminal-confirm]')
        wait(f"{STORE}.tasks.find(task=>task.id==={json.dumps(task_id)}).contentStream.items[1].question.response?.selected.join(',')==='always,terminal-confirm'")
        wait("!document.querySelector('[data-testid=terminal-confirmation]') && !!document.querySelector('[data-step-item-id=terminal-tool]')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource.includes('保留原有草稿')")
        fixture(readonly=True,folder=False)
        assert evaluate("document.querySelector('[data-testid=terminal-confirmation]').textContent.includes('只读记录') && !document.querySelector('[data-terminal-choice]')")
        fixture(folder=True)
        command('scrollintoview',card+' [data-terminal-menu]');command('click',card+' [data-terminal-menu]');command('find','role','menuitem','click','--name','模拟挂载此文件夹时始终允许：示例目录','--exact')
        wait(f"{STORE}.tasks.find(task=>task.id==={json.dumps(task_id)}).contentStream.items[1].question.response?.selected[0]==='folder'")
        no_overflow();check(client+' linked terminal confirmation, draft-safe explanation, two-step scope and read-only boundary')

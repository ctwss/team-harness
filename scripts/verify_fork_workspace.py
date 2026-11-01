"""Fork workspace options are explicitly recorded, scoped and simulation-only."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker,message_tool, install_long_fixture


def verify_fork_workspace(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command);task='example-project-32';turn='[data-turn-id="'+task+'"]'
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.forkWorkspace={deviceName:'本地设备',state:'ready',simulated:true};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload')
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        wait('!!document.querySelector('+json.dumps(turn)+')')
        message_tool(command,evaluate,wait,'在新任务中继续');dialog='[role=dialog][aria-label="选择工作区"]';wait('!!document.querySelector('+json.dumps(dialog)+')')
        assert evaluate('document.querySelector('+json.dumps(dialog)+').textContent.includes("不访问设备或创建工作树")')
        assert evaluate('!document.querySelector('+json.dumps(dialog+' [data-fork-strategy=reuse]')+').disabled && !document.querySelector('+json.dumps(dialog+' [data-fork-strategy=worktree]')+').disabled')
        command('click',dialog+' [aria-label=关闭]');wait('!document.querySelector('+json.dumps(dialog)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(turn+' [aria-label=更多消息操作]')+')')
        message_tool(command,evaluate,wait,'在新任务中继续');wait('!!document.querySelector('+json.dumps(dialog)+')')
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(turn+' [aria-label=更多消息操作]')+')')
        message_tool(command,evaluate,wait,'在新任务中继续');wait('!!document.querySelector('+json.dumps(dialog)+')')
        command('click',dialog+' [data-fork-strategy=worktree]');wait("!!document.querySelector('[data-testid=branch-context]')")
        assert evaluate("document.querySelector('[data-testid=branch-context]').textContent.includes('已选择新工作树（本地模拟）')")
        command('fill','[data-primary-editor=true]','继续这个本地示例');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].branch?.workspace?.strategy==='worktree'")
        assert evaluate(f"{STORE}.tasks[0].branch.workspace.simulated===true && {STORE}.tasks[0].branch.turns.length===32"),'the selected mock strategy keeps the existing inherited history'
        command('reload');wait("!!document.querySelector('.th-branch-origin')")
        assert evaluate(f"{STORE}.tasks[0].branch.workspace.deviceName==='本地设备'")
        no_overflow();check(client+' '+str(width)+': local workspace choice, branch context and refresh')
    command('set','viewport','1440','900')
    for state,expected,reuse in [('checking','正在检查 Git 工作区',True),('not-git','不是 Git 仓库',True),('unsupported','不支持创建工作树',True),('missing','找不到此任务的工作区',True),('error','无法检查工作区',True),('offline','连接任务设备',False)]:
        reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.forkWorkspace={deviceName:'本地设备',state:"+json.dumps(state)+",simulated:true};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');desktop('task/'+task);wait('!!document.querySelector('+json.dumps(turn)+')')
        message_tool(command,evaluate,wait,'在新任务中继续');wait('!!document.querySelector('+json.dumps(dialog)+')')
        assert evaluate('document.querySelector('+json.dumps(dialog)+').textContent.includes('+json.dumps(expected,ensure_ascii=False)+')')
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-fork-strategy=worktree]')+').disabled')
        assert evaluate('!document.querySelector('+json.dumps(dialog+' [data-fork-strategy=reuse]')+').disabled') is reuse
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
    check('checking, offline, missing, non-Git, unsupported and error disable the appropriate strategies')


def verify_fork_website(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command);task='example-project-32';turn='[data-turn-id="'+task+'"]'
    for client,width,height in [('desktop',1440,900),('mobile',390,844)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
        evaluate("""(()=>{const data=STORE;for(const artifact of data.artifacts){if(artifact.taskId.startsWith('example-project-')&&artifact.development?.stage==='build')artifact.development.projectPlatform='web'}data.tasks.find(item=>item.id==='example-project-32').forkWorkspace={deviceName:'本地设备',state:'ready',simulated:true};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
        command('reload')
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        wait('!!document.querySelector('+json.dumps(turn)+')');count=evaluate(STORE+'.tasks.length')
        command('fill','[data-primary-editor=true]','保留当前会话草稿')
        message_tool(command,evaluate,wait,'在新任务中继续');dialog='[role=dialog][aria-label="复制此网站"]';wait('!!document.querySelector('+json.dumps(dialog)+')')
        assert evaluate('!document.querySelector(\'[role=dialog][aria-label="选择工作区"]\')'),'a recorded website takes precedence over device workspace selection'
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(turn+' [aria-label=更多消息操作]')+')')
        message_tool(command,evaluate,wait,'在新任务中继续');wait('!!document.querySelector('+json.dumps(dialog)+')')
        command('click',dialog+' [data-fork-website-settings]');wait('!document.querySelector('+json.dumps(dialog)+')')
        wait("(()=>{const node=document.querySelector('[data-testid=project-admin][data-pane=settings]');return !!node&&node.getBoundingClientRect().width>0})()")
        assert evaluate("""(()=>{const panel=[...document.querySelectorAll('[data-testid=project-admin][data-pane=settings]')].find(node=>node.getBoundingClientRect().width>0),button=panel?.querySelector('[data-website-copy]');return !!button&&panel.textContent.includes('本地模拟未保留完整网站文件')&&(button.matches(':disabled')||button.hasAttribute('disabled')||button.getAttribute('aria-disabled')==='true')})()"""),'the settings page does not claim to copy unavailable files'
        assert evaluate(STORE+'.tasks.length')==count,'opening settings does not create a new task'
        assert evaluate("document.querySelector('[data-primary-editor=true]')?.textContent.includes('保留当前会话草稿')"),'opening settings preserves the existing conversation draft'
        no_overflow();check(client+' website fork shows its source-specific dialog and opens local settings without creating a copy')

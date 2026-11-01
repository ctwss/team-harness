"""Project instruction history is scoped, versioned and accessible on both clients."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def verify_project_instructions(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    command('set','viewport','1440','900');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task_id='example-project-32'
    versions=[{'id':'v2','createdAt':2000,'author':'成员','instruction':'新指令内容'},{'id':'v1','createdAt':1000,'author':'成员','instruction':'旧指令内容'}]
    history={'projectId':'local-project','status':'ready','canView':True,'canEdit':True,'simulated':True,'versions':versions}
    def inject(value):
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");if(!task)throw Error('missing task');let root=task,seen=new Set();while(!root.conversationId&&root.parentTaskId&&!seen.has(root.id)){seen.add(root.id);const parent=data.tasks.find(item=>item.id===root.parentTaskId);if(!parent)break;root=parent}const scope=root.conversationId||root.id;let c=data.conversations.find(item=>item.id===scope);if(!c){c={id:scope,title:root.title,coordinatorId:root.botId};data.conversations.push(c)}c.projectId='local-project';task.recordedPromptAt=1500;data.projectInstructions=["+json.dumps(value,ensure_ascii=False)+"];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload')
        if evaluate("location.pathname.includes('/desktop/')"):wait('window.__TEAM_APP__?.ready === true')
        else:wait("!!document.querySelector('[data-primary-editor=true]')")
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height));inject(history)
        if client=='desktop':desktop('task/'+task_id)
        else:mobile('task','?id='+task_id)
        trigger='[data-turn-id="'+task_id+'"] [data-project-instruction-open]'
        dialog='[role=dialog][aria-label="项目指令历史"]'
        confirm='[role=dialog][aria-label="恢复此版本？"]'
        wait('!!document.querySelector('+json.dumps(trigger)+')')
        command('scrollintoview',trigger);command('focus',trigger);command('press','Enter')
        wait('!!document.querySelector('+json.dumps(dialog)+')')
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-version-id=v1]')+').textContent.includes("此处生效")')
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-version-id=v2]')+').textContent.includes("当前版本")')
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-testid=instruction-history-content]')+').textContent.includes("旧指令内容")')
        assert evaluate('document.querySelector('+json.dumps(dialog)+').textContent.includes("本地模拟，不修改真实项目")')
        command('click',dialog+' [data-version-id=v2] button:first-child')
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-testid=instruction-history-content]')+').textContent.includes("新指令内容")')
        command('click',dialog+' [data-instruction-restore=v1]');wait('!!document.querySelector('+json.dumps(confirm)+')')
        command('press','Escape');wait('!document.querySelector('+json.dumps(confirm)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(dialog+' [data-instruction-restore=v1]')+')')
        command('click',dialog+' [data-instruction-restore=v1]');wait('!!document.querySelector('+json.dumps(confirm)+')')
        command('click',confirm+' [data-instruction-confirm]');wait('!document.querySelector('+json.dumps(confirm)+')')
        assert evaluate('(()=>{const h='+STORE+'.projectInstructions[0];return h.versions.length===3&&h.versions[0].id!=="v1"&&h.versions[0].instruction==="旧指令内容"&&h.versions[1].id==="v2"&&h.versions[2].id==="v1"})()'),'restore creates a new version without rewriting history'
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-version-id=v1]')+').textContent.includes("此处生效")'),'the historical message still refers to the earlier version'
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(trigger)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(trigger)+')')
        assert evaluate(STORE+'.projectInstructions[0].versions.length===3'),'restored version survives refresh'
        no_overflow();check(client+' '+str(width)+': historical version, preview, confirmation, scoped restore, focus and reload')
    for status,expected in [('loading','正在加载指令历史'),('error','加载指令历史失败'),('ready','尚无历史记录')]:
        inject({**history,'status':status,'versions':[]})
        mobile('task','?id='+task_id);wait('!!document.querySelector('+json.dumps(trigger)+')')
        command('scrollintoview',trigger);command('focus',trigger);command('press','Enter')
        wait('document.querySelector('+json.dumps(dialog)+')?.textContent.includes('+json.dumps(expected,ensure_ascii=False)+')')
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
    inject({**history,'canEdit':False});mobile('task','?id='+task_id);wait('!!document.querySelector('+json.dumps(trigger)+')')
    command('scrollintoview',trigger);command('focus',trigger);command('press','Enter');wait('!!document.querySelector('+json.dumps(dialog)+')')
    assert evaluate('!document.querySelector('+json.dumps(dialog+' [data-instruction-restore]')+')'),'read-only history offers no restore action'
    command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
    inject({**history,'canView':False,'canEdit':False});mobile('task','?id='+task_id)
    wait('!!document.querySelector('+json.dumps('[data-turn-id="'+task_id+'"]')+')')
    assert evaluate('!document.querySelector('+json.dumps(trigger)+')'),'history without view permission has no trigger'
    check('loading, error, empty, read-only and no-view states')

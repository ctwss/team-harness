"""A recorded target request is inspectable without accessing a device."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def verify_execution_target(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    command('set','viewport','1440','900');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task='example-project-32'
    fixture={'kind':'device','deviceId':'local-device','deviceName':'示例设备','folderPath':'/demo/project','simulated':True}
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.executionTargetRequest="+json.dumps(fixture,ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait('window.__TEAM_APP__?.ready === true')
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        root='[data-turn-id="'+task+'"] [data-target-request]'
        summary=root+' summary';panel=root+' [data-target-request-detail]'
        wait('!!document.querySelector('+json.dumps(root)+')')
        command('scrollintoview',summary)
        assert evaluate('document.querySelector('+json.dumps(root)+').nextElementSibling.matches(".th-message-viewport")'),'the request is above the text, not inside a reply card'
        assert evaluate('document.querySelector('+json.dumps(summary)+').textContent.includes("文件夹访问请求")')
        if client=='desktop':
            command('hover',summary);wait("document.querySelector('[data-testid=reference-hover]')?.textContent.includes('示例设备')")
            assert evaluate("document.querySelector('[data-testid=reference-hover]').textContent.includes('/demo/project')"),'pointer hover shows the recorded path'
        command('focus',summary);command('press','Enter');wait('document.querySelector('+json.dumps(root)+').open')
        wait("!document.querySelector('[data-testid=reference-hover]')")
        assert evaluate('(()=>{const text=document.querySelector('+json.dumps(panel)+').textContent;return ["示例设备","local-device","/demo/project","本地模拟"].every(x=>text.includes(x))})()'),'detail shows the recorded device, path and simulation boundary'
        no_overflow();command('press','Escape');wait('!document.querySelector('+json.dumps(root)+').open')
        wait('document.activeElement===document.querySelector('+json.dumps(summary)+')')
        command('click',summary);wait('document.querySelector('+json.dumps(root)+').open')
        command('click',summary);wait('!document.querySelector('+json.dumps(root)+').open')
        command('reload');wait('!!document.querySelector('+json.dumps(root)+')')
        check(client+' '+str(width)+': local folder request, keyboard, dismissal, pointer and reload')
    for target in [{'kind':'device','deviceId':'local-device','simulated':True},{'kind':'sandbox','simulated':True}]:
        desktop('task/'+task)
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.executionTargetRequest="+json.dumps(target)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');wait('!!document.querySelector('+json.dumps('[data-turn-id="'+task+'"] [data-target-request]')+')')
        root='[data-turn-id="'+task+'"] [data-target-request]'
        assert evaluate('document.querySelector('+json.dumps(root+' summary')+').textContent.includes("切换到其他设备")')
        command('scrollintoview',root+' summary');command('click',root+' summary')
        expected='云端 · 临时' if target['kind']=='sandbox' else 'local-device'
        assert evaluate('document.querySelector('+json.dumps(root+' [data-target-request-detail]')+').textContent.includes('+json.dumps(expected,ensure_ascii=False)+')')
    check('device without name and temporary cloud requests preserve distinct fallback details')

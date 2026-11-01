"""Video-specific badges appear only for explicitly recorded settings."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def verify_video_settings(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    command('set','viewport','1440','900');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task='example-project-32'
    classic={'generation':'classic','mode':'quality','aspectRatio':'landscape','duration':65,'music':False,'simulated':True}
    auto={'generation':'auto','mode':'fast','aspectRatio':'portrait','duration':30,'music':True,'explicit':{'aspectRatio':True},'simulated':True}
    root='[data-turn-id="'+task+'"] [data-video-settings]'
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.videoSettings="+json.dumps(classic)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');wait('!!document.querySelector('+json.dumps(root)+')')
        assert evaluate('Array.from(document.querySelector('+json.dumps(root)+').querySelectorAll("[data-video-setting]")).map(e=>[e.dataset.videoSetting,e.textContent.trim()])')==[['duration','约 1 分 5 秒'],['aspectRatio','16:9'],['mode','高质量'],['music','无背景音乐']]
        assert evaluate('document.querySelector('+json.dumps(root)+').getAttribute("aria-label").includes("本地模拟")')
        no_overflow()
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.videoSettings="+json.dumps(auto)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');wait('!!document.querySelector('+json.dumps(root)+')')
        assert evaluate('Array.from(document.querySelector('+json.dumps(root)+').querySelectorAll("[data-video-setting]")).map(e=>e.textContent.trim())')==['9:16'],'auto mode only displays explicitly requested ratio'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");delete task.videoSettings;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');wait('!!document.querySelector('+json.dumps('[data-turn-id="'+task+'"] [data-message-content]')+')')
        assert evaluate('!document.querySelector('+json.dumps(root)+')'),'legacy messages do not invent video settings'
        check(client+' '+str(width)+': classic settings, auto explicit settings and legacy absence')

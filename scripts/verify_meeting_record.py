"""Meeting widgets show recorded mock states without accessing a microphone."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_meeting_record(command,evaluate,wait,desktop,mobile,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    for client in clients:
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地会议组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        meeting={'id':'meeting','type':'meeting-record','sessionId':'local-meeting','status':'idle','durationSeconds':125,'maxDurationSeconds':3600,'soundDetected':False}
        events=[meeting,{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer.text='本地演示完成。';task.answer.deliveryKind='result';delete task.answer.contents;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';card=turn+' [data-meeting-id=meeting]';wait('!!document.querySelector('+json.dumps(card)+')')
        assert evaluate('document.querySelectorAll('+json.dumps(card)+').length===1 && !!document.querySelector('+json.dumps(turn+' [data-user-message] [data-meeting-id=meeting]')+')'),'meeting appears in the user message once'
        wave=card+' [data-meeting-waveform]';wait('document.querySelector('+json.dumps(wave)+')?.width>0')
        assert evaluate('document.querySelector('+json.dumps(wave)+').dataset.samples==="0" && document.querySelector('+json.dumps(wave)+').getAttribute("aria-label")==="没有音量记录"'),'an empty waveform does not fabricate sound'
        evaluate('(()=>{const c=document.querySelector('+json.dumps(wave)+'),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;window.__meetingBaseline=[...d].filter((_,i)=>i%4===3&&d[i]>0).length;return true})()')
        start=card+' [data-meeting-action=start]';command('scrollintoview',start);command('click',start);wait('document.querySelector('+json.dumps(card)+').dataset.meetingStatus==="recording"')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("没有检测到录音") && document.querySelector('+json.dumps(card)+').textContent.includes("2:05")')
        evaluate("""(()=>{const data=STORE,record=data.tasks.find(item=>item.id===TASK).contentStream.items.find(item=>item.id==='meeting');record.visualizerHeights=[6,12,18,23,14,20];record.soundDetected=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}));return true})()""".replace('STORE',STORE).replace('TASK',json.dumps(task_id)))
        wait('document.querySelector('+json.dumps(wave)+')?.dataset.samples==="6"')
        wait('(()=>{const c=document.querySelector('+json.dumps(wave)+'),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;return [...d].filter((_,i)=>i%4===3&&d[i]>0).length>window.__meetingBaseline})()')
        assert evaluate('document.querySelectorAll('+json.dumps(card+' .th-meeting-dots i')+').length===3'),'recognition state renders its three decorative activity dots'
        command('set','media','light','reduced-motion')
        wait('getComputedStyle(document.querySelector('+json.dumps(card+' .th-meeting-dots i')+')).animationName==="none"')
        command('set','media','light')
        command('click',card+' [data-meeting-action=finish]');wait('document.querySelector('+json.dumps(card)+').dataset.meetingStatus==="minutes"');wait('document.activeElement===document.querySelector('+json.dumps(card)+')')
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.meetingStatus==="minutes"')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("会议记录") && document.querySelector('+json.dumps(card)+').textContent.includes("2:05")')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),record=task.contentStream.items.find(item=>item.id==='meeting');record.status='paused';record.transcript='已记录的模拟转写';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.meetingStatus==="paused"')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("已记录的模拟转写")')
        command('scrollintoview',card+' [data-meeting-action=resume]');command('click',card+' [data-meeting-action=resume]');wait('document.querySelector('+json.dumps(card)+').dataset.meetingStatus==="recording"')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),record=task.contentStream.items.find(item=>item.id==='meeting');record.status='idle';record.desktopRequired=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.meetingStatus==="idle"')
        assert evaluate('document.querySelector('+json.dumps(card+' [data-meeting-action=start]')+').disabled && document.querySelector('+json.dumps(card)+').textContent.includes("需要桌面应用")')
        if client=='desktop':
            assert evaluate('document.querySelector('+json.dumps(card+' [data-meeting-app-banner]')+').textContent.includes("下载移动应用")'),'desktop meeting banner offers the mobile app'
            command('click',card+' [data-meeting-download]')
            wait('document.querySelector('+json.dumps(card+' [data-meeting-app-banner]')+').textContent.includes("已开始模拟下载")')
        command('scrollintoview',card+' [data-meeting-action=discard]');command('click',card+' [data-meeting-action=discard]');wait('!document.querySelector('+json.dumps(card)+')')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[0].status==='deleted'")
        no_overflow();check(client+' local meeting user message, recording states, duration and discard')

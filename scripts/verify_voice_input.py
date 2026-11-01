"""The conversation voice control is a local simulation and preserves the draft."""
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_voice_input(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        evaluate("""(()=>{window.__voiceMicrophoneCalls=0;Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:()=>{window.__voiceMicrophoneCalls++;return Promise.reject(new Error('unexpected microphone request'))}}});return true})()""")
        editor='[data-testid=task-composer-editor] [data-primary-editor=true]'
        command('fill',editor,'需要保留的本地草稿')
        task_count=evaluate(STORE+'.tasks.length')
        def assert_unchanged():
            assert evaluate('document.querySelector('+repr(editor)+').textContent.includes("需要保留的本地草稿")'),'the original draft must survive voice actions'
            assert evaluate(STORE+'.tasks.length')==task_count,'voice simulation must not create or queue a task'
            assert evaluate('window.__voiceMicrophoneCalls')==0,'the local simulation must not request microphone access'
        command('click','[data-testid=voice-start]')
        wait("document.querySelector('[data-testid=voice-capture]')?.dataset.voiceState==='recording'")
        assert evaluate("document.querySelector('[data-voice-waveform]')?.getAttribute('aria-hidden')==='true' && document.querySelector('[data-testid=voice-capture]').textContent.includes('模拟录音')"),'the waveform and simulation label are present'
        assert evaluate("getComputedStyle(document.querySelector('.th-voice-editor')).display==='none'"),'the editor is kept mounted while voice mode is open'
        no_overflow();command('press','Escape');wait("!document.querySelector('[data-testid=voice-capture]')")
        wait('document.activeElement===document.querySelector('+repr(editor)+')');assert_unchanged()
        for action in ('fill','send'):
            command('click','[data-testid=voice-start]');wait("!!document.querySelector('[data-testid=voice-capture]')")
            command('click','[data-voice-'+action+']');wait("!document.querySelector('[data-testid=voice-capture]')")
            wait("document.body.textContent.includes('本地模拟：未访问麦克风，未转写或发送消息')")
            wait('document.activeElement===document.querySelector('+repr(editor)+')');assert_unchanged()
        command('click','[data-testid=voice-start]');wait("!!document.querySelector('[data-testid=voice-capture]')")
        assert evaluate('window.__voiceMicrophoneCalls')==0
        command('reload');wait('!!document.querySelector('+repr(editor)+')')
        assert evaluate("!document.querySelector('[data-testid=voice-capture]')"),'a real reload closes the simulated recording'
        assert evaluate('document.querySelector('+repr(editor)+').textContent.includes("需要保留的本地草稿")'),'the original draft survives a reload during voice mode'
        assert evaluate(STORE+'.tasks.length')==task_count,'reload must not create or queue a task'
        command('click','[data-testid=composer-send]');wait(STORE+'.tasks[0]?.status==="succeeded"')
        task=evaluate(STORE+'.tasks[0].id');wait('!!document.querySelector('+repr(editor)+')')
        command('fill',editor,'会话切换前的草稿');command('click','[data-testid=voice-start]');wait("!!document.querySelector('[data-testid=voice-capture]')")
        if client=='desktop':click('新任务')
        else:
            click('主导航');target='.mask.is-open:not([inert]) .new-conversation-button'
            wait('(()=>{const e=document.querySelector('+repr(target)+');if(!e)return false;const r=e.getBoundingClientRect(),hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return r.width>0&&r.left>=0&&r.right<=innerWidth&&!!hit&&e.contains(hit)&&e.getAnimations({subtree:true}).every(a=>a.playState!=="running")})()')
            command('click',target)
        wait("!!document.querySelector('[data-testid=assistant-home]') && !document.querySelector('[data-testid=voice-capture]')")
        assert evaluate(STORE+'.tasks.length')==task_count+1,'switching scopes does not submit a voice action'
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        wait('document.querySelector('+repr(editor)+')?.textContent.includes("会话切换前的草稿")')
        assert evaluate("!document.querySelector('[data-testid=voice-capture]')"),'recording state does not leak into a reopened conversation'
        no_overflow()
        check(client+' '+str(width)+' voice controls preserve the draft and never access microphone or send')

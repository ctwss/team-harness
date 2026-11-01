"""Inline audio and its reader share only the actual local File and playback state."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_inline_audio(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','检查音频附件')
        evaluate("""(()=>{const tracker=window.__inlineUrls={created:[],revoked:[]},create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);URL.createObjectURL=value=>{const url=create(value);tracker.created.push(url);return url};URL.revokeObjectURL=value=>{tracker.revoked.push(value);revoke(value)};
        const bytes=new ArrayBuffer(80044),view=new DataView(bytes),write=(at,text)=>[...text].forEach((c,i)=>view.setUint8(at+i,c.charCodeAt(0)));write(0,'RIFF');view.setUint32(4,80036,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,8000,true);view.setUint32(28,8000,true);view.setUint16(32,1,true);view.setUint16(34,8,true);write(36,'data');view.setUint32(40,80000,true);new Uint8Array(bytes,44).fill(128);
        const data=new DataTransfer();data.items.add(new File([bytes],'录音甲.wav',{type:'audio/wav',lastModified:1}));data.items.add(new File([bytes],'录音乙.wav',{type:'audio/wav',lastModified:2}));data.items.add(new File(['bad'],'损坏录音.wav',{type:'audio/wav',lastModified:3}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));return true})()""")
        wait("!!document.querySelector('[aria-label=\"移除附件 录音乙.wav\"]')");command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        gallery='[data-turn-id='+json.dumps(task)+'] [data-testid=message-attachments]'
        def card(name):return gallery+' [data-inline-audio]:has([data-inline-audio-preview][title='+json.dumps(name,ensure_ascii=False)+'])'
        first,second,broken=card('录音甲.wav'),card('录音乙.wav'),card('损坏录音.wav')
        wait('!!document.querySelector('+json.dumps(first)+') && !!document.querySelector('+json.dumps(second)+')')
        command('scrollintoview',first+' [data-inline-audio-toggle]');command('click',first+' [data-inline-audio-toggle]')
        wait('document.querySelector('+json.dumps(first)+' )?.dataset.audioPlaying==="true"')
        command('scrollintoview',second+' [data-inline-audio-toggle]');command('click',second+' [data-inline-audio-toggle]')
        wait('!document.querySelector('+json.dumps(first)+')?.dataset.audioPlaying && document.querySelector('+json.dumps(second)+')?.dataset.audioPlaying==="true"')
        preview=second+' [data-inline-audio-preview]';command('click',preview)
        wait("document.querySelector('[data-testid=media-player]')?.readyState>=1 && document.querySelector('[data-testid=media-toggle]')?.getAttribute('aria-label')==='暂停'")
        assert evaluate("!document.querySelector('[data-testid=media-player]').paused"),'opening the reader keeps the same playing audio'
        command('click','[data-testid=media-toggle]');wait("document.querySelector('[data-testid=media-player]').paused")
        command('press','Escape');wait("!document.querySelector('[data-testid=media-preview]')")
        wait('document.activeElement===document.querySelector('+json.dumps(preview)+')')
        assert evaluate('!document.querySelector('+json.dumps(second)+')?.dataset.audioPlaying'),'reader pause updates the inline card'
        with TemporaryDirectory(prefix='team-harness-inline-audio-') as directory:
            destination=Path(directory)/'audio.wav';command('download',second+' [data-inline-audio-download]',str(destination))
            assert destination.read_bytes()[:12]==b'RIFF\xa48\x01\x00WAVE' and destination.stat().st_size==80044
        command('scrollintoview',broken+' [data-inline-audio-toggle]');command('click',broken+' [data-inline-audio-toggle]')
        wait('document.querySelector('+json.dumps(broken+' [role=alert]')+')?.textContent.includes("无法开始播放")')
        no_overflow()
        if client=='desktop':desktop()
        else:
            command('click','.menu-button');wait("!!document.querySelector('.mask.is-modal')");click('新任务');wait("location.hash.startsWith('#/pages/index/index')")
        wait('window.__inlineUrls.created.length>=3 && window.__inlineUrls.created.every(url=>window.__inlineUrls.revoked.includes(url))')
        if client=='desktop':desktop('task/'+task);command('reload');wait("window.__TEAM_APP__?.ready===true")
        else:mobile('task','?id='+task)
        wait('!!document.querySelector('+json.dumps(first)+')')
        assert evaluate('document.querySelector('+json.dumps(first+' [data-inline-audio-toggle]')+').disabled && document.querySelector('+json.dumps(first)+').textContent.includes("原文件不可用")'),'reload does not invent original media'
        assert evaluate('!document.querySelector('+json.dumps(first+' [data-inline-audio-download]')+')'),'missing originals cannot be downloaded'
        no_overflow();check(client+' shared inline audio, exclusive playback, reader state, local download, failures and URL cleanup')

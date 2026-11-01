"""Explicit voice messages use a compact local player, separate from audio files."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_voice_message(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','测试语音和音频附件')
        evaluate("""(()=>{const bytes=new ArrayBuffer(80044),view=new DataView(bytes),write=(at,text)=>[...text].forEach((c,i)=>view.setUint8(at+i,c.charCodeAt(0)));write(0,'RIFF');view.setUint32(4,80036,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,8000,true);view.setUint32(28,8000,true);view.setUint16(32,1,true);view.setUint16(34,8,true);write(36,'data');view.setUint32(40,80000,true);new Uint8Array(bytes,44).fill(128);const data=new DataTransfer();data.items.add(new File([bytes],'语音甲.wav',{type:'audio/wav',lastModified:1}));data.items.add(new File([bytes],'语音乙.wav',{type:'audio/wav',lastModified:2}));data.items.add(new File([bytes],'普通音频.wav',{type:'audio/wav',lastModified:3}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));return true})()""")
        wait("!!document.querySelector('[aria-label=\"移除附件 普通音频.wav\"]')");command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        evaluate("""(()=>{const data=STORE;data.tasks[0].attachments.filter(file=>file.name.startsWith('语音')).forEach(file=>file.voice=true);localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}));return true})()""".replace('STORE',STORE))
        gallery='[data-turn-id='+json.dumps(task)+'] [data-testid=message-attachments]'
        voice=gallery+' [data-voice-message]';first=voice+':nth-child(1)';second=voice+':nth-child(2)'
        wait('document.querySelectorAll('+json.dumps(voice)+').length===2 && !document.querySelector('+json.dumps(first+' [data-voice-progress]')+').disabled')
        assert evaluate('document.querySelectorAll('+json.dumps(gallery+' [data-inline-audio]')+').length===1'),'unmarked audio remains a separate file card'
        command('scrollintoview',first+' [data-voice-toggle]');command('click',first+' [data-voice-toggle]')
        wait('document.querySelector('+json.dumps(first)+').dataset.playing==="true"')
        command('click',second+' [data-voice-toggle]');wait('!document.querySelector('+json.dumps(first)+').dataset.playing && document.querySelector('+json.dumps(second)+').dataset.playing==="true"')
        command('click',second+' [data-voice-toggle]');wait('!document.querySelector('+json.dumps(second)+').dataset.playing')
        command('focus',second+' [data-voice-progress]');command('press','End')
        wait('Number(document.querySelector('+json.dumps(second+' [data-voice-progress]')+').value)>=9')
        assert evaluate('document.querySelector('+json.dumps(second+' [data-voice-time]')+').textContent!=="0:00"'),'seeking updates elapsed playback time'
        no_overflow();command('reload');wait('!!document.querySelector('+json.dumps(first)+')')
        assert evaluate('document.querySelector('+json.dumps(first+' [data-voice-toggle]')+').disabled && document.querySelector('+json.dumps(first)+').textContent.includes("原文件不可用")'),'refresh preserves voice identity without inventing original bytes'
        assert evaluate('document.querySelector('+json.dumps(first+' [data-voice-progress]')+').disabled'),'unavailable voice cannot seek'
        no_overflow();check(client+' explicit voice grouping, exclusive playback, seek and refresh fallback')

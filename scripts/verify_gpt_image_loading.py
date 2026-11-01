"""The GPT image loading indicator follows recorded model, theme and motion preference."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_gpt_image_loading(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','图片生成状态组件');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        events=[{'id':'gpt-images','type':'image-generation','model':'gpt-image','images':[{'id':'running','status':'running'},{'id':'done','status':'succeeded'}]},{'id':'other-images','type':'image-generation','model':'other','images':[{'id':'other','status':'running'}]},{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks[0];task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};task.answer='本地模拟完成';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');turn='[data-turn-id='+json.dumps(task)+']';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('scrollintoview',toggle);command('click',toggle)
        loader=turn+' [data-step-item-id=gpt-images] [data-image-id=running] [data-testid=image-generation-animation]'
        wait('!!document.querySelector('+json.dumps(loader+' svg')+')')
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-step-item-id=other-images] [data-testid=image-generation-animation]')+')'),'a different model does not invent a GPT-specific indicator'
        command('scrollintoview',loader);wait('document.querySelector('+json.dumps(loader)+')?.dataset.playback==="playing"')
        command('set','media','light','reduced-motion');wait('document.querySelector('+json.dumps(loader)+')?.dataset.playback==="reduced"')
        command('set','media','light');wait('document.querySelector('+json.dumps(loader)+')?.dataset.playback==="playing"')
        evaluate("(()=>{document.documentElement.dataset.theme='dark';return true})()")
        wait('document.querySelector('+json.dumps(loader)+')?.dataset.animationTheme==="dark" && !!document.querySelector('+json.dumps(loader+' svg')+')')
        evaluate("(()=>{document.documentElement.dataset.theme='light';return true})()")
        wait('document.querySelector('+json.dumps(loader)+')?.dataset.animationTheme==="light"')
        evaluate('(()=>{window.__oldImageAnimationHost=document.querySelector('+json.dumps(loader)+');return true})()')
        evaluate("(()=>{const data="+STORE+",event=data.tasks[0].contentStream.items.find(item=>item.id==='gpt-images');event.images[0].status='stopped';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}));return true})()")
        wait('!document.querySelector('+json.dumps(loader)+')')
        wait('!window.lottie.getRegisteredAnimations().some(animation=>animation.wrapper===window.__oldImageAnimationHost)')
        no_overflow();check(client+' '+str(width)+': model selection, local SVG, theme, reduced motion and player cleanup')

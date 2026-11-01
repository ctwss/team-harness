"""Video reference tooltips use local records and work across keyboard, mouse and touch."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def verify_video_reference(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command);command('set','viewport','1440','900');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task='example-project-32';image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='
    model={'kind':'video-reference','id':'model','title':'视频模型','referenceKind':'video-model','thumbnail':image,'simulated':True}
    motion={'kind':'video-reference','id':'motion','title':'动态图形','referenceKind':'motion-graphics','simulated':True}
    template={'kind':'video-reference','id':'template','title':'片头模板','referenceKind':'template','thumbnail':'data:image/png;base64,AAAA','simulated':True}
    parts=[{'kind':'text','text':'参考 '},model,{'kind':'text','text':'、'},motion,{'kind':'text','text':'、'},template,{'kind':'text','text':'，以及 [链接中的 '},model,{'kind':'text','text':'](https://example.invalid)。'}]
    plain='参考 视频模型、动态图形、片头模板，以及 [链接中的 视频模型](https://example.invalid)。'
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.prompt="+json.dumps(plain,ensure_ascii=False)+";task.inlineContents="+json.dumps({'schema':1,'parts':parts},ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait('window.__TEAM_APP__?.ready === true')
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        root='[data-turn-id="'+task+'"] [data-message-content]';trigger=root+' [data-video-reference-id=model] button';tooltip='[data-testid=video-reference-preview]'
        wait('document.querySelectorAll('+json.dumps(root+' [data-inline-kind=video-reference]')+').length===4')
        assert evaluate('!!document.querySelector('+json.dumps(root+' a [data-inline-kind=video-reference]')+') && !document.querySelector('+json.dumps(root+' a [data-inline-kind=video-reference] button')+')'),'inline references remain noninteractive inside links'
        command('scrollintoview',trigger);command('focus',trigger);wait('document.querySelector('+json.dumps(tooltip)+')?.textContent.includes("AI 生成视频")')
        assert evaluate('document.querySelector('+json.dumps(tooltip)+').textContent.includes("不会发起远程播放") && !!document.querySelector('+json.dumps(tooltip+' img')+') && !document.querySelector('+json.dumps(tooltip+' video')+')')
        wait('(()=>{const n=document.querySelector('+json.dumps(tooltip)+'),r=n.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()')
        assert evaluate('document.querySelector('+json.dumps(trigger)+').getAttribute("aria-describedby")===document.querySelector('+json.dumps(tooltip)+').id')
        command('press','Escape');wait('!document.querySelector('+json.dumps(tooltip)+')')
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(trigger)+') && !document.querySelector('+json.dumps(trigger)+').hasAttribute("aria-describedby")')
        command('click',trigger);wait('!!document.querySelector('+json.dumps(tooltip)+')')
        command('click','[data-primary-editor=true]');wait('!document.querySelector('+json.dumps(tooltip)+')')
        if client=='desktop':
            command('hover',trigger);wait('!!document.querySelector('+json.dumps(tooltip)+')')
            command('hover','[data-primary-editor=true]');wait('!document.querySelector('+json.dumps(tooltip)+')')
        motion_trigger=root+' [data-video-reference-id=motion] button';command('scrollintoview',motion_trigger);command('focus',motion_trigger)
        wait('document.querySelector('+json.dumps(tooltip)+')?.textContent.includes("动态图形")')
        assert evaluate('document.querySelector('+json.dumps(tooltip)+').dataset.media==="unrecorded" && !document.querySelector('+json.dumps(tooltip+' img')+')')
        command('press','Escape');wait('!document.querySelector('+json.dumps(tooltip)+')')
        broken=root+' [data-video-reference-id=template] button';command('focus',broken);wait('document.querySelector('+json.dumps(tooltip)+')?.dataset.media==="unavailable"')
        command('press','Escape');wait('!document.querySelector('+json.dumps(tooltip)+')');no_overflow()
        command('reload');wait('!!document.querySelector('+json.dumps(trigger)+')')
        check(client+' '+str(width)+': video tags, local media fallback, tooltip bounds, keyboard, outside close and reload')

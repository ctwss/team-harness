"""Social draft cards navigate recorded media and publish only simulated state."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_social_post(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地社交帖子测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        media=[{'id':'image-one','name':'示例图片.png','type':'image/png','size':10},{'id':'video-two','name':'示例视频.webm','type':'video/webm','size':10}]
        def post(ident,**extra):return {'id':ident,'type':'social-post','actionId':'action-'+ident,'postType':'post','username':'示例用户','caption':'本地说明'*50,'media':media,'status':'draft','owner':True,**extra}
        events=[{'id':'intro','type':'chat','text':'准备本地帖子'},post('draft'),post('readonly',readOnly=True,postType='story'),post('empty',media=[]),post('published',status='published',permalink='https://example.test/post'),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        card=turn+' [data-social-post-id=draft]';wait('!!document.querySelector('+json.dumps(card)+')')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("原媒体文件不可用") && !document.querySelector('+json.dumps(turn+' [data-social-post-id=readonly] [data-social-post-publish]')+') && document.querySelector('+json.dumps(turn+' [data-social-post-id=empty] [data-social-post-publish]')+').disabled')
        command('scrollintoview',card+' [data-social-post-next]')
        command('click',card+' [data-social-post-next]')
        wait('document.querySelector('+json.dumps(card+' [data-social-post-next]')+').disabled && !document.querySelector('+json.dumps(card+' [data-social-post-prev]')+').disabled')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.replace(/\\s/g,"").includes("2/2")')
        command('scrollintoview',card+' [data-social-post-caption]');command('click',card+' [data-social-post-caption]');wait('document.querySelector('+json.dumps(card+' [data-social-post-caption]')+').getAttribute("aria-expanded")==="true"')
        command('scrollintoview',card+' [data-social-post-publish]');command('click',card+' [data-social-post-publish]');wait('document.querySelector('+json.dumps(card)+').dataset.socialPostStatus==="simulated-published"')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("未连接平台") && !document.querySelector('+json.dumps(card+' [data-social-post-copy]')+')')
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelector('+json.dumps(card)+')?.dataset.socialPostStatus==="simulated-published"')
        saved=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='draft')")
        assert saved['status']=='simulated-published' and 'permalink' not in saved
        no_overflow();check(client+' social draft carousel, caption, simulated publish and refresh')

"""Social search snapshots expand locally; contact only fills the composer draft."""
import json
from verify_helpers import STORE, open_composer_context, replace_chat_editor, reset_desktop, role_clicker


def verify_social_search(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        evaluate("(()=>{const files=new DataTransfer(),bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));files.items.add(new File([bytes],'模拟图片.png',{type:'image/png'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:files}));return true})()")
        wait("document.querySelector('[data-testid=composer-context-details]')?.textContent.includes('模拟图片.png')")
        open_composer_context(command,evaluate)
        wait("!!document.querySelector('[aria-label=\"移除附件 模拟图片.png\"]')")
        command('fill','[data-primary-editor=true]','本地社交搜索测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id');image_file=evaluate(f'{STORE}.tasks[0].attachments[0]')
        def search(ident,source,status='succeeded',results=None,**extra):return {'id':ident,'type':'social-search','source':source,'query':'旅行','status':status,'results':results or [],**extra}
        events=[{'id':'intro','type':'chat','text':'查询本地模拟记录'},search('instagram','instagram-hashtag',results=[{'id':'media-one','name':'示例照片','description':'旅行记录','media':image_file}],total=1),search('creators','creator-search',results=[{'id':'creator-one','name':'示例创作者','metrics':'1000 人关注','contact':'creator@example.test'}],total=1),search('empty','creator-search'),search('failed','instagram-hashtag',status='failed',error='模拟搜索失败'),search('stopped','creator-search',status='running'),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        insta=turn+' [data-social-id=instagram]';creators=turn+' [data-social-id=creators]';wait('!!document.querySelector('+json.dumps(insta)+')')
        for ident,status in (('empty','empty'),('failed','failed'),('stopped','stopped')):
            assert evaluate('document.querySelector('+json.dumps(turn+' [data-social-id='+ident+']')+').dataset.socialState==='+json.dumps(status))
        command('scrollintoview',insta+' .th-social-heading');command('click',insta+' .th-social-heading');wait('!!document.querySelector('+json.dumps(insta+' [data-social-media=media-one]')+')')
        command('click',insta+' [data-social-media=media-one]');wait('!!document.querySelector("[data-testid=image-preview]")')
        assert evaluate('document.querySelector("[data-testid=image-preview]").textContent.includes("原文件")'),'after reload the original image is not falsely shown as persisted'
        command('press','Escape');wait('!document.querySelector("[data-testid=image-preview]")')
        command('scrollintoview',creators+' .th-social-heading');command('click',creators+' .th-social-heading');wait('!!document.querySelector('+json.dumps(creators+' [data-social-contact=creator-one]')+')')
        replace_chat_editor(command,'[data-primary-editor=true]','保留本地草稿');command('scrollintoview',creators+' [data-social-contact=creator-one]');command('click',creators+' [data-social-contact=creator-one]')
        wait('document.querySelector("[data-primary-editor=true]").textContent.includes("creator@example.test")')
        assert evaluate('document.querySelector("[data-primary-editor=true]").textContent.includes("保留本地草稿")'),'contact action preserves the existing draft'
        command('scrollintoview',creators+' [data-social-contact=creator-one]');command('click',creators+' [data-social-contact=creator-one]')
        assert evaluate('document.querySelector("[data-primary-editor=true]").textContent.split("creator@example.test").length===2'),'repeated clicks select the existing inserted suggestion'
        no_overflow();check(client+' social search statuses, media availability and preserved contact draft')

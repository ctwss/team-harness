"""Recorded deployment thumbnails never imply a live website or fetch remote images."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_answer_link_preview(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','部署预览状态测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        def link(name,preview=None):
            return {'kind':'deploy','title':name,'url':'https://example.com/'+name,'status':'unpublished','visibility':'invisible','simulated':True,**({'preview':preview} if preview else {})}
        values=[link('缺失'),link('加载',{'status':'loading'}),link('失败',{'status':'error'}),link('截图',{'status':'ready','image':image}),link('损坏',{'status':'ready','image':'data:image/png;base64,AAAA'})]
        blocks=[{'id':'link-'+str(i),'type':'link','link':value} for i,value in enumerate(values)]
        evaluate("(()=>{const data="+STORE+",task=data.tasks[0];task.contentStream={schema:1,items:[{id:'answer-event',type:'answer'}]};task.answer.contents={schema:1,blocks:"+json.dumps(blocks,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');turn='[data-turn-id='+json.dumps(task)+']';cards=turn+' [data-answer-link=deploy]';wait('document.querySelectorAll('+json.dumps(cards)+').length===5')
        for idx,state in [(0,'missing'),(1,'loading'),(2,'error'),(3,'ready'),(4,'broken')]:
            card=turn+' [data-answer-block-id="link-'+str(idx)+'"]'
            wait('document.querySelector('+json.dumps(card+' [data-answer-link]')+')?.dataset.previewState==='+json.dumps(state))
        ready=turn+' [data-answer-block-id="link-3"] .th-answer-link-preview'
        assert evaluate('document.querySelector('+json.dumps(turn+' [data-answer-block-id="link-4"]')+').textContent.includes("预览图加载失败")'), 'a corrupt recorded image is distinguished from a missing one'
        assert evaluate('!!document.querySelector('+json.dumps(ready+' img')+') && document.querySelector('+json.dumps(ready+' img')+').naturalWidth===1'), 'only a recorded local image is shown'
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-answer-block-id="link-2"] .th-answer-link-preview')+')'), 'a failed screenshot hides the thumbnail, preserving the card title'
        command('scrollintoview',ready);command('focus',ready);command('press','Enter')
        workspace='[data-testid=workspace-answer-link]';wait('!!document.querySelector('+json.dumps(workspace+' img')+')')
        assert evaluate('document.querySelector('+json.dumps(workspace)+').textContent.includes("截图") && !document.querySelector('+json.dumps(workspace+' iframe')+')'), 'the workspace explicitly presents a screenshot rather than a live website'
        command('press','Escape');wait('!document.querySelector('+json.dumps(workspace)+')');wait('document.activeElement===document.querySelector('+json.dumps(ready)+')')
        command('reload');wait('document.querySelector('+json.dumps(turn+' [data-answer-block-id="link-3"] [data-answer-link]')+')?.dataset.previewState==="ready"')
        no_overflow();check(client+' '+str(width)+': recorded screenshot, loading, failure, broken-image fallback, workspace, focus and reload')

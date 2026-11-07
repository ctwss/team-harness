"""Video offers and approvals are saved mock decisions, not generation requests."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_video_approval(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地视频许可组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        events=[
            {'id':'video-offer','type':'video-offer','generationId':'offer-gen','description':'选择本地模拟视频方案','offers':[{'choice':'standard','label':'标准方案'},{'choice':'fast','label':'快速方案'}]},
            {'id':'video-readonly','type':'video-offer','generationId':'readonly-gen','description':'只读方案','offers':[{'choice':'one','label':'方案一'}],'readOnly':True},
            {'id':'video-approval','type':'video-approval','generationId':'approval-gen','description':'确认模拟视频生成','confirmLabel':'开始模拟'},
            {'id':'video-reject','type':'video-approval','generationId':'reject-gen','description':'另一个模拟视频请求'},
            {'id':'video-expired','type':'video-offer','generationId':'expired-gen','description':'已有生成记录','offers':[{'choice':'one','label':'方案一'}]},
            {'id':'video-existing','type':'media-generation','generationId':'expired-gen','mediaType':'video','status':'succeeded'},
            {'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer.text='本地演示完成。';task.answer.deliveryKind='result';delete task.answer.contents;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';offer=turn+' [data-video-id=video-offer]';approval=turn+' [data-video-id=video-approval]';reject=turn+' [data-video-id=video-reject]';readonly=turn+' [data-video-id=video-readonly]'
        wait('!!document.querySelector('+json.dumps(offer)+') && !!document.querySelector('+json.dumps(approval)+')')
        # Read-only history may still open the local video workspace; what it must not offer
        # is a decision control, so the assertion targets the decision buttons themselves.
        assert evaluate('!document.querySelector("[data-video-id=video-expired]") && !document.querySelector('+json.dumps(readonly+' [data-video-choice], '+readonly+' [data-video-reject], '+readonly+' [data-video-accept]')+')'),'obsolete offers disappear and read-only offers cannot be decided'
        command('scrollintoview',offer+' [data-video-choice=fast]');command('click',offer+' [data-video-choice=fast]');wait('!document.querySelector('+json.dumps(offer)+')')
        command('scrollintoview',reject+' [data-video-reject]');command('click',reject+' [data-video-reject]');wait('!document.querySelector('+json.dumps(reject)+')')
        command('scrollintoview',approval+' [data-video-more]');command('click',approval+' [data-video-more]');command('click',approval+' [data-video-auto]');wait('!document.querySelector('+json.dumps(approval)+')')
        saved=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items")
        assert next(item for item in saved if item['id']=='video-offer')['decision']=='fast'
        assert next(item for item in saved if item['id']=='video-reject')['decision']=='reject'
        accepted=next(item for item in saved if item['id']=='video-approval');assert accepted['decision']=='accept' and accepted['autoApprove'] is True
        command('reload');wait('!!document.querySelector('+json.dumps(readonly)+')');assert evaluate('!document.querySelector('+json.dumps(offer)+') && !document.querySelector('+json.dumps(approval)+')')
        no_overflow();check(client+' mock video offers, approval, stale generation and refresh')

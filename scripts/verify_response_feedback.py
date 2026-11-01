"""Response feedback is saved locally against the visible attempt, never sent externally."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_response_feedback(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','解释一个简单概念');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        turn='[data-turn-id="'+task_id+'"]'
        down=turn+' [aria-label="没有帮助"]'
        wait('!!document.querySelector('+json.dumps(down)+')')
        command('fill','[data-primary-editor=true]','保留这段草稿')
        command('scrollintoview',down);command('click',down)
        panel=turn+' [data-testid=response-feedback]'
        wait('!!document.querySelector('+json.dumps(panel)+')')
        assert evaluate('document.querySelector('+json.dumps(panel+' .th-feedback-submit')+').disabled'),'a reason is required'
        command('click',panel+' [aria-pressed=false]:nth-child(3)')
        wait('!!document.querySelector('+json.dumps(panel+' textarea')+')')
        command('fill',panel+' textarea','说明需要更完整')
        command('uncheck',panel+' input[type=checkbox]')
        command('click',panel+' .th-feedback-submit')
        wait('!document.querySelector('+json.dumps(panel)+')')
        task=f"{STORE}.tasks.find(task=>task.id==={json.dumps(task_id)})"
        assert evaluate(task+".responseFeedback?.attempt===1 && "+task+".responseFeedback?.reaction==='down' && "+task+".responseFeedback?.issue==='instructions' && "+task+".responseFeedback?.comment==='说明需要更完整' && "+task+".responseFeedback?.allowCollectInfo===false")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留这段草稿'")
        command('reload');wait('!!document.querySelector('+json.dumps(down)+')');command('scrollintoview',down);command('click',down)
        wait('!!document.querySelector('+json.dumps(panel)+')')
        assert evaluate('document.querySelector('+json.dumps(panel+' textarea')+').value')=='说明需要更完整','saved feedback is restored locally'
        assert not evaluate('document.querySelector('+json.dumps(panel+' input[type=checkbox]')+').checked')
        up=turn+' [aria-label="有帮助"]';command('scrollintoview',up)
        hit=evaluate('(()=>{const node=document.querySelector('+json.dumps(up)+'),r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);return {rect:{x:r.x,y:r.y,width:r.width,height:r.height},hit:hit?.outerHTML.slice(0,400),target:!!hit&&(hit===node||node.contains(hit))}})()')
        assert hit['target'],'the feedback button must be reachable after scrolling: '+str(hit)
        command('click',up)
        wait(task+".reaction==='up' && !"+task+".responseFeedback")
        wait('document.querySelector('+json.dumps(panel)+').textContent.includes("质量很好")')
        command('find','role','button','click','--name','跳过','--exact')
        wait('!document.querySelector('+json.dumps(panel)+')')
        no_overflow();check(client+' response feedback options, local persistence, reaction change, skip and draft preservation')

"""Simulated local approval cards, draft preservation and recorded results."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_approval(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        draft_text='请求结束后保留的草稿'+('草'*1050)
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地模拟确认卡测试')
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        for choice,kind,target in [('allow','folder','/demo/project'),('deny','terminal','python demo.py'),('allow','manus-api','创建示例任务'),('deny','manus-api','管理示例项目'),('allow','media','媒体确认仅为本地演示'),('deny','media','媒体确认仅为本地演示')]:
            event_id='approval-'+kind+'-'+choice
            approval={'kind':'manus-api','actions':['创建示例任务','管理示例项目'],'description':'本地模拟，不会访问任何外部服务。'} if kind=='manus-api' else {'kind':'media','description':target} if kind=='media' else {'kind':kind,'device':'本地模拟电脑','target':target,'purpose':'核对示例'}
            fixture={'schema':1,'id':event_id,'prompt':'是否允许此模拟操作？','multiple':False,'selectSends':True,'options':[{'id':'allow','label':'允许'},{'id':'deny','label':'拒绝'}],'approval':approval}
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.question;delete task.workTrace;task.contentStream={schema:1,items:[{id:"+json.dumps(event_id)+",type:'question',question:"+json.dumps(fixture,ensure_ascii=False)+"}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
            command('reload')
            card='[data-testid=approval-card][data-approval-id="'+event_id+'"]'
            wait('document.querySelector('+json.dumps(card)+')?.dataset.status==="pending"')
            assert evaluate('document.querySelector('+json.dumps(card)+').dataset.questionId==='+json.dumps(event_id)),'only a pending request anchors the current question'
            assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("本地模拟 · 不授予真实权限")')
            command('fill','[data-primary-editor=true]',draft_text)
            wait("document.querySelector('[data-testid=composer-send]')?.matches(':disabled,[disabled=true],[aria-disabled=true]')")
            command('focus','[data-primary-editor=true]');command('press','Enter')
            assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==="+json.dumps(draft_text,ensure_ascii=False))
            assert evaluate(f"!{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[0].question.response"),'the ordinary draft cannot answer an approval request'
            if kind=='media':
                allow=card+' [data-approval-choice=allow]'
                assert evaluate('document.querySelector('+json.dumps(allow)+').disabled'),'media approval starts disabled'
                if choice=='allow':
                    first=card+' .th-approval-checks label:first-child input';second=card+' .th-approval-checks label:last-child input'
                    command('scrollintoview',first);command('click',first)
                    assert evaluate('document.querySelector('+json.dumps(allow)+').disabled'),'one acknowledgement must not enable acceptance'
                    command('scrollintoview',second);command('click',second)
                    wait('!document.querySelector('+json.dumps(allow)+').disabled')
            assert evaluate('Array.from(document.querySelectorAll('+json.dumps(card+' [data-approval-choice]')+')).map(node=>node.dataset.approvalChoice).join(",")==="deny,allow"'),'negative and positive choices follow the recorded source order'
            assert evaluate('(()=>{const root=document.querySelector('+json.dumps(card)+'),allow=getComputedStyle(root.querySelector("[data-approval-choice=allow]")),deny=getComputedStyle(root.querySelector("[data-approval-choice=deny]"));return allow.backgroundColor===deny.color&&allow.color===deny.backgroundColor})()'),'the positive action retains the primary button style after reordering'
            button=card+' [data-approval-choice='+choice+']'
            if choice=='allow' and kind in ('manus-api','media'):
                evaluate("(()=>{const original=Storage.prototype.setItem;let fail=true;window.__restoreApprovalStorage=()=>{Storage.prototype.setItem=original};Storage.prototype.setItem=function(key,value){if(fail&&key==='team-harness.demo.v1'){fail=false;throw new Error('模拟本地保存失败')}return original.call(this,key,value)};return true})()")
                command('scrollintoview',button);command('click',button)
                wait('document.querySelector('+json.dumps(card+' [role=alert]')+')?.textContent.includes("未保存，请重试")')
                assert evaluate('document.querySelector('+json.dumps(card)+').dataset.status==="pending" && !document.querySelector('+json.dumps(button)+').disabled'),'failed submission remains pending and retryable'
                assert evaluate(f"!{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[0].question.response"),'failed save must not record a decision'
                if kind=='media':
                    assert evaluate('Array.from(document.querySelectorAll('+json.dumps(card+' .th-approval-checks input')+')).every(input=>input.checked)'),'both confirmations survive a failed submission'
                evaluate('window.__restoreApprovalStorage();true')
            command('scrollintoview',button);command('focus',button);command('press','Enter')
            wait('document.querySelector('+json.dumps(card)+')?.dataset.status==='+json.dumps(choice))
            assert evaluate('!document.querySelector('+json.dumps(card)+').hasAttribute("data-question-id")'),'answered requests no longer pin the reading position as an active question'
            wait('document.activeElement===document.querySelector('+json.dumps(card)+')')
            assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==="+json.dumps(draft_text,ensure_ascii=False)),'the chat draft survives the approval'
            assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[0].question.response.selected[0]==={json.dumps(choice)}")
            if kind=='media' and choice=='allow':
                assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[0].question.response.selected.join(',')==='allow,media-rights,media-terms'"),'both simulated acknowledgements are recorded with the acceptance'
            command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.status==='+json.dumps(choice))
            summary=card+' summary';command('focus',summary);command('press','Enter')
            wait('document.querySelector('+json.dumps(card+' details')+').open===true')
            assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes('+json.dumps(target)+')'),'the recorded target remains available after reload'
            if kind=='media' and choice=='allow':
                assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("素材使用权") && document.querySelector('+json.dumps(card)+').textContent.includes("使用条款")'),'both simulated acknowledgements remain readable after reload'
            no_overflow()
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='cancelled';delete task.contentStream.items[0].question.response;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.status==="ended"')
        assert evaluate('!document.querySelector('+json.dumps(card+' .th-approval-actions')+') && !document.querySelector('+json.dumps(card)+').hasAttribute("data-question-id")'),'a stopped request is no longer actionable or pinned as active'
        check(client+' local folder, command, API and media approvals preserve draft, choice, focus and recorded details')
